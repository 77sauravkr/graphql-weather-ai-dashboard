import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import handler from "../server/handler.js";
import { createRateLimiter } from "../server/rateLimit.js";
import { sanitizeTheme } from "../server/ai.js";
import { shapeForecast } from "../server/openMeteo.js";
import { buildRuleTheme, buildTips } from "../server/theme.js";
import { placeFromQuery, temp, weekday } from "../src/lib/format.js";

async function call(body, { method = "POST", type = "application/json", ip = "t" } = {}) {
  const req = Readable.from([Buffer.from(body)]);
  Object.assign(req, { method, headers: { "content-type": type, "x-real-ip": ip } });
  let out;
  const res = { statusCode: 200, setHeader() {}, end: (text) => (out = JSON.parse(text)) };
  await handler(req, res);
  return { status: res.statusCode, ...out };
}

const query = (text, variables) => JSON.stringify({ query: text, variables });

test("rejects bad requests", async () => {
  assert.equal((await call("", { method: "GET" })).status, 405);
  assert.equal((await call("{}", { type: "text/plain" })).status, 415);
  assert.equal((await call("nope")).status, 400);
  assert.equal((await call("x".repeat(5000))).status, 413);
});

test("allows only one root field", async () => {
  const result = await call(query('{ a: weather(city: "x") { tips } b: weather(city: "y") { tips } }'));
  assert.equal(result.status, 400);
  assert.match(result.errors[0].message, /single top-level field/);
});

test("validates input before calling upstream", async () => {
  const short = await call(query('{ weather(city: "a") { tips } }'));
  assert.match(short.errors[0].message, /between 2 and 80/);
  const far = await call(query("{ weather(latitude: 200, longitude: 0) { tips } }"));
  assert.match(far.errors[0].message, /not valid/);
});

test("rate limiter blocks and then resets", () => {
  let time = 0;
  const allow = createRateLimiter({ limit: 2, windowMs: 100, now: () => time });
  assert.deepEqual([allow("a"), allow("a"), allow("a"), allow("b")], [true, true, false, true]);
  time = 100;
  assert.equal(allow("a"), true);
});

const current = { condition: "Sunny", conditionName: "Clear sky", temperature: 38, apparentTemperature: 41, humidity: 30, windSpeed: 8 };

test("rule theme follows the weather", () => {
  assert.equal(buildRuleTheme(current).mood, "Hot");
  assert.equal(buildRuleTheme({ ...current, condition: "Stormy" }).mood, "Alert");
  assert.equal(buildRuleTheme({ ...current, temperature: 3 }).mood, "Cold");
});

test("unsafe AI output falls back", () => {
  const fallback = buildRuleTheme(current);
  const theme = sanitizeTheme(
    { backgroundStart: "url(x)", backgroundEnd: "#000000", accent: "#ffffff", intensity: 999, motion: "spin", mood: 5 },
    fallback, "Gemini"
  );
  for (const key of ["backgroundStart", "backgroundEnd", "accent", "motion", "mood"]) {
    assert.equal(theme[key], fallback[key]);
  }
  assert.equal(theme.intensity, 100);
});

test("tips cover rain, heat and bad air", () => {
  const tips = buildTips({ current, daily: [{ rainChance: 80, maxTemperature: 40, uvIndex: 9 }], airQuality: { usAqi: 180 } });
  assert.equal(tips.length, 4);
});

test("hourly forecast starts at the current hour", () => {
  const time = Array.from({ length: 48 }, (_, i) => `2026-01-0${1 + Math.floor(i / 24)}T${String(i % 24).padStart(2, "0")}:00`);
  const zeros = time.map(() => 0);
  const result = shapeForecast({
    current: { time: "2026-01-01T05:45", weather_code: 0, relative_humidity_2m: 50 },
    daily: { time: [], weather_code: [] },
    hourly: { time, temperature_2m: zeros, weather_code: zeros }
  }, null);
  assert.equal(result.hourly.length, 24);
  assert.equal(result.hourly[0].time, "2026-01-01T05:00");
  assert.equal(result.airQuality, null);
});

test("display helpers", () => {
  assert.equal(temp(100, "F"), "212°");
  assert.equal(weekday("2026-12-01"), "Tue");
  assert.deepEqual(placeFromQuery("?city=Pune"), { city: "Pune" });
  assert.equal(placeFromQuery("?lat=abc"), null);
});
