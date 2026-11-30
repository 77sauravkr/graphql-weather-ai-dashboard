// Framework-free GraphQL handler used by both Vercel and the Vite dev server.
import { execute, GraphQLError, parse, validate } from "graphql";
import { rootValue, schema } from "./schema.js";
import { PublicError } from "./errors.js";
import { createRateLimiter } from "./rateLimit.js";

const MAX_BYTES = 4096;
const allow = createRateLimiter({ limit: 60, windowMs: 60_000 });

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(JSON.stringify(body));
}

const fail = (res, status, message) => send(res, status, { errors: [{ message }] });

async function readBody(req) {
  // Vercel parses JSON bodies before the function runs.
  if (req.body !== undefined) {
    const text = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
    if (Buffer.byteLength(text) > MAX_BYTES) throw new RangeError("too large");
    return JSON.parse(text);
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new RangeError("too large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

// One root field per request stops aliases from multiplying upstream and AI calls.
export function checkDocument(document) {
  const operations = document.definitions.filter((d) => d.kind === "OperationDefinition");
  const [operation] = operations;
  const fields = operation?.selectionSet.selections;
  if (operations.length !== 1 || fields.length !== 1 || fields[0].kind !== "Field") {
    throw new PublicError("Send one query with a single top-level field.");
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return fail(res, 405, "Use POST.");
  }
  // A JSON content type forces a CORS preflight, which other origins fail.
  if (!String(req.headers["content-type"]).startsWith("application/json")) {
    return fail(res, 415, "Send application/json.");
  }
  const ip = req.headers["x-real-ip"] || req.socket?.remoteAddress || "unknown";
  if (!allow(String(ip))) {
    res.setHeader("Retry-After", "60");
    return fail(res, 429, "Too many requests. Please wait a minute.");
  }

  let body;
  try {
    body = await readBody(req);
  } catch (error) {
    return error instanceof RangeError
      ? fail(res, 413, "Request is too large.")
      : fail(res, 400, "Invalid JSON.");
  }
  if (typeof body?.query !== "string") return fail(res, 400, "Missing query.");

  try {
    const document = parse(body.query, { maxTokens: 400 });
    const invalid = validate(schema, document);
    if (invalid.length) return send(res, 400, { errors: invalid.slice(0, 3) });
    checkDocument(document);

    const result = await execute({ schema, document, rootValue, variableValues: body.variables });
    const errors = result.errors?.map((error) => {
      // Variable errors have no original error; resolver errors must be filtered.
      const original = error.originalError;
      if (!original || original instanceof PublicError) return { message: error.message };
      console.error(original);
      return { message: "Something went wrong. Please try again." };
    });
    return send(res, errors && !result.data ? 400 : 200, { data: result.data, errors });
  } catch (error) {
    if (error instanceof PublicError || error instanceof GraphQLError) {
      return fail(res, 400, error.message);
    }
    console.error(error);
    return fail(res, 500, "Something went wrong. Please try again.");
  }
}
