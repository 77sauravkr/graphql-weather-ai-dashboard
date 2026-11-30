// Deterministic theme, decision factors and tips. Works with no AI key.
const PALETTES = {
  hot:   { mood: "Hot",   backgroundStart: "#fff0d6", backgroundEnd: "#ffc9a3", accent: "#b4470f", headline: "Heat is the story today", motion: "slow" },
  storm: { mood: "Alert", backgroundStart: "#dfe0f2", backgroundEnd: "#b3b8da", accent: "#473d8b", headline: "Storms around, stay alert", motion: "active" },
  wet:   { mood: "Wet",   backgroundStart: "#e1f0fa", backgroundEnd: "#acd0ea", accent: "#14618f", headline: "A wet spell", motion: "slow" },
  cold:  { mood: "Cold",  backgroundStart: "#eef7ff", backgroundEnd: "#c4ddf2", accent: "#27608f", headline: "Wrap up warm", motion: "calm" },
  windy: { mood: "Windy", backgroundStart: "#e6f4f1", backgroundEnd: "#b4dcd6", accent: "#11685f", headline: "Breezy conditions", motion: "active" },
  foggy: { mood: "Hazy",  backgroundStart: "#eef0f2", backgroundEnd: "#cdd3d9", accent: "#4a5866", headline: "Low visibility", motion: "calm" },
  clear: { mood: "Calm",  backgroundStart: "#eef8ea", backgroundEnd: "#b9e0e6", accent: "#176f7b", headline: "Comfortable conditions", motion: "calm" }
};

export function pickPalette(current) {
  if (current.condition === "Stormy") return "storm";
  if (current.condition === "Winter" || current.temperature <= 12) return "cold";
  if (current.condition === "Rainy") return "wet";
  if (current.condition === "Foggy") return "foggy";
  if (current.temperature >= 32) return "hot";
  if (current.windSpeed >= 25) return "windy";
  return "clear";
}

export function buildRuleTheme(current) {
  const kind = pickPalette(current);
  const intensity = Math.min(100, Math.round(
    20 +
    Math.abs(current.temperature - 22) * 2 +
    Math.max(0, current.humidity - 55) * 0.6 +
    Math.max(0, current.windSpeed - 10) * 1.2 +
    (kind === "storm" ? 25 : 0)
  ));
  return {
    ...PALETTES[kind],
    insight: `${current.conditionName} with ${current.humidity}% humidity sets today's colours.`,
    intensity,
    source: "Built-in rules"
  };
}

export function buildFactors(current, daily) {
  const averageHigh = daily.reduce((sum, d) => sum + d.maxTemperature, 0) / daily.length;
  const counts = {};
  for (const day of daily) counts[day.condition] = (counts[day.condition] || 0) + 1;
  const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  return {
    averageHigh,
    dominantCondition: dominant,
    temperatureStatus: current.temperature >= 32 ? "hot" : current.temperature <= 12 ? "cold" : "normal",
    humidityStatus: current.humidity >= 70 ? "high" : "normal",
    windStatus: current.windSpeed >= 25 ? "high" : "normal"
  };
}

export function buildTips({ current, daily, airQuality }) {
  const today = daily[0];
  const tips = [];
  if (current.condition === "Stormy") tips.push("Thunderstorms possible: avoid open ground and tall trees.");
  if ((today.rainChance ?? 0) >= 50) tips.push("Carry an umbrella.");
  if (today.maxTemperature >= 35) tips.push("Very hot: drink water often and avoid the midday sun.");
  if (current.apparentTemperature <= 10) tips.push("Feels cold: wear a warm layer.");
  if ((today.uvIndex ?? 0) >= 6) tips.push("High UV: use sunscreen.");
  if (current.windSpeed >= 35) tips.push("Strong wind: secure loose items.");
  if ((airQuality?.usAqi ?? 0) > 150) tips.push("Air quality is unhealthy: limit time outdoors.");
  else if ((airQuality?.usAqi ?? 0) > 100) tips.push("Sensitive groups should limit long outdoor activity.");
  if (!tips.length) tips.push("No special precautions needed today.");
  return tips;
}
