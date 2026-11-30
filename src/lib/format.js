// Pure display helpers. API values are always °C and km/h.
export const temp = (celsius, unit) => `${Math.round(unit === "F" ? celsius * 9 / 5 + 32 : celsius)}°`;

export const wind = (kmh, unit) =>
  unit === "F" ? `${Math.round(kmh / 1.609344)} mph` : `${Math.round(kmh)} km/h`;

// "2026-12-01" is a calendar date, so format it in UTC to avoid shifting a day.
export const weekday = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en", { weekday: "short", timeZone: "UTC" });

// Times arrive already in the city's local time.
export const clock = (dateTime) => dateTime.slice(11, 16);

export function aqiLabel(aqi) {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for some";
  if (aqi <= 200) return "Unhealthy";
  return "Very unhealthy";
}

export const placeKey = (p) => `${p.latitude.toFixed(2)},${p.longitude.toFixed(2)}`;

export function placeFromQuery(search) {
  const params = new URLSearchParams(search);
  const latitude = Number.parseFloat(params.get("lat"));
  const longitude = Number.parseFloat(params.get("lon"));
  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    return { latitude, longitude, name: params.get("name") || "", country: params.get("country") || "" };
  }
  const city = params.get("city");
  return city ? { city } : null;
}
