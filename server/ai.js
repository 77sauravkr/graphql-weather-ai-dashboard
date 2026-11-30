// Optional AI theming. The model only writes theme text and colours, and every
// field is validated before use. Any failure falls back to the rule theme.
import { createCache } from "./cache.js";
import { buildRuleTheme } from "./theme.js";

const cache = createCache(30 * 60_000);
const MOTIONS = ["calm", "slow", "active"];
const PROMPT =
  "You theme a weather dashboard. Given weather data, reply with JSON only. " +
  "backgroundStart and backgroundEnd are light pastel #rrggbb colours; accent is a dark, saturated #rrggbb colour. " +
  "mood is one or two words, headline at most 8 words, insight one sentence. Do not quote exact numbers.";

const KEYS = ["mood", "headline", "insight", "backgroundStart", "backgroundEnd", "accent", "intensity", "motion"];
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: KEYS,
  properties: {
    mood: { type: "string" },
    headline: { type: "string" },
    insight: { type: "string" },
    backgroundStart: { type: "string" },
    backgroundEnd: { type: "string" },
    accent: { type: "string" },
    intensity: { type: "integer" },
    motion: { type: "string", enum: MOTIONS }
  }
};

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function sanitizeTheme(raw, fallback, source) {
  const text = (value, max, other) =>
    typeof value === "string" && value.trim() ? value.trim().slice(0, max) : other;
  // Light backgrounds and a dark accent keep the page readable.
  const color = (value, ok, other) =>
    /^#[0-9a-f]{6}$/i.test(value) && ok(luminance(value)) ? value : other;
  const light = (l) => l >= 0.4;
  const dark = (l) => l <= 0.18;
  return {
    mood: text(raw?.mood, 24, fallback.mood),
    headline: text(raw?.headline, 80, fallback.headline),
    insight: text(raw?.insight, 220, fallback.insight),
    backgroundStart: color(raw?.backgroundStart, light, fallback.backgroundStart),
    backgroundEnd: color(raw?.backgroundEnd, light, fallback.backgroundEnd),
    accent: color(raw?.accent, dark, fallback.accent),
    intensity: Number.isFinite(raw?.intensity)
      ? Math.min(100, Math.max(0, Math.round(raw.intensity)))
      : fallback.intensity,
    motion: MOTIONS.includes(raw?.motion) ? raw.motion : fallback.motion,
    source
  };
}

async function post(url, headers, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(7000)
  });
  if (!response.ok) throw new Error(`status ${response.status}`);
  return response.json();
}

async function askGemini(input) {
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const data = await post(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    { "x-goog-api-key": process.env.GEMINI_API_KEY },
    {
      systemInstruction: { parts: [{ text: PROMPT }] },
      contents: [{ role: "user", parts: [{ text: input }] }],
      generationConfig: { responseMimeType: "application/json", responseJsonSchema: SCHEMA }
    }
  );
  return JSON.parse(data.candidates[0].content.parts.map((part) => part.text || "").join(""));
}

async function askOpenAI(input) {
  const data = await post(
    "https://api.openai.com/v1/responses",
    { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    {
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      input: [{ role: "system", content: PROMPT }, { role: "user", content: input }],
      text: { format: { type: "json_schema", name: "weather_theme", strict: true, schema: SCHEMA } }
    }
  );
  return JSON.parse(data.output.flatMap((item) => item.content || []).map((c) => c.text || "").join(""));
}

export async function buildTheme(current) {
  const fallback = buildRuleTheme(current);
  const providers = [
    process.env.GEMINI_API_KEY && ["Gemini", askGemini],
    process.env.OPENAI_API_KEY && ["OpenAI", askOpenAI]
  ].filter(Boolean);
  if (!providers.length) return fallback;

  // Similar weather shares one AI answer, which keeps cost low.
  const summary = {
    condition: current.conditionName,
    isDay: current.isDay,
    temperatureC: Math.round(current.temperature / 3) * 3,
    humidity: Math.round(current.humidity / 10) * 10,
    windKmh: Math.round(current.windSpeed / 5) * 5
  };
  const input = JSON.stringify(summary);

  try {
    return await cache.get(input, async () => {
      for (const [source, ask] of providers) {
        try {
          return sanitizeTheme(await ask(input), fallback, source);
        } catch (error) {
          console.warn(`${source} theme failed: ${error.message}`);
        }
      }
      throw new Error("no provider succeeded");
    });
  } catch {
    return fallback;
  }
}
