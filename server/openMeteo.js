import { createCache } from "./cache.js";
import { PublicError } from "./errors.js";
import { getCondition } from "./conditions.js";

const forecastCache = createCache(10 * 60_000);
const searchCache = createCache(60 * 60_000);

async function fetchJson(base, params) {
  const url = new URL(base);
  url.search = new URLSearchParams(params);
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`status ${response.status}`);
    return await response.json();
  } catch (error) {
    console.warn(`Open-Meteo request failed (${url.hostname}): ${error.message}`);
    throw new PublicError("The weather service is not responding. Please try again.");
  }
}

export function cleanCity(city) {
  const value = String(city ?? "").trim().replace(/\s+/g, " ");
  if (value.length < 2 || value.length > 80) {
    throw new PublicError("Enter a city name between 2 and 80 characters.");
  }
  return value;
}

export async function searchPlaces(query) {
  const name = cleanCity(query);
  return searchCache.get(name.toLowerCase(), async () => {
    const data = await fetchJson("https://geocoding-api.open-meteo.com/v1/search", {
      name, count: "5", language: "en", format: "json"
    });
    return (data.results || []).map((place) => ({
      name: place.name,
      region: place.admin1 || "",
      country: place.country || "",
      latitude: place.latitude,
      longitude: place.longitude
    }));
  });
}

export async function resolveLocation({ city, latitude, longitude, name, country }) {
  if (latitude != null || longitude != null) {
    if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) {
      throw new PublicError("Those coordinates are not valid.");
    }
    return {
      name: String(name || "Your location").slice(0, 80),
      country: String(country || "").slice(0, 80),
      latitude,
      longitude
    };
  }
  const [place] = await searchPlaces(city);
  if (!place) throw new PublicError(`No location found for "${cleanCity(city)}".`);
  return place;
}

export function shapeForecast(data, air) {
  const now = data.current;
  const current = {
    temperature: now.temperature_2m,
    apparentTemperature: now.apparent_temperature,
    humidity: Math.round(now.relative_humidity_2m),
    windSpeed: now.wind_speed_10m,
    weatherCode: now.weather_code,
    isDay: now.is_day === 1,
    time: now.time,
    ...getCondition(now.weather_code)
  };

  const daily = data.daily.time.map((date, i) => ({
    date,
    minTemperature: data.daily.temperature_2m_min[i],
    maxTemperature: data.daily.temperature_2m_max[i],
    rainChance: data.daily.precipitation_probability_max?.[i] ?? null,
    uvIndex: data.daily.uv_index_max?.[i] ?? null,
    sunrise: data.daily.sunrise?.[i] ?? "",
    sunset: data.daily.sunset?.[i] ?? "",
    weatherCode: data.daily.weather_code[i],
    ...getCondition(data.daily.weather_code[i])
  }));

  // Next 24 hours, starting with the current local hour.
  const hour = now.time.slice(0, 13);
  const start = Math.max(0, data.hourly.time.findIndex((time) => time.startsWith(hour)));
  const hourly = data.hourly.time.slice(start, start + 24).map((time, i) => ({
    time,
    temperature: data.hourly.temperature_2m[start + i],
    rainChance: data.hourly.precipitation_probability?.[start + i] ?? null,
    conditionName: getCondition(data.hourly.weather_code[start + i]).conditionName
  }));

  const airQuality = air?.current?.us_aqi != null
    ? { usAqi: Math.round(air.current.us_aqi), pm25: air.current.pm2_5 ?? null }
    : null;

  return { timezone: data.timezone || "UTC", current, daily, hourly, airQuality };
}

export async function getForecast(latitude, longitude) {
  const at = { latitude: latitude.toFixed(2), longitude: longitude.toFixed(2) };
  return forecastCache.get(`${at.latitude},${at.longitude}`, async () => {
    const [data, air] = await Promise.all([
      fetchJson("https://api.open-meteo.com/v1/forecast", {
        ...at,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day",
        hourly: "temperature_2m,precipitation_probability,weather_code",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset",
        forecast_days: "7",
        timezone: "auto"
      }),
      // Air quality is a nice extra; the forecast still works without it.
      fetchJson("https://air-quality-api.open-meteo.com/v1/air-quality", {
        ...at, current: "us_aqi,pm2_5"
      }).catch(() => null)
    ]);
    return shapeForecast(data, air);
  });
}
