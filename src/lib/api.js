const WEATHER = `query ($city: String, $latitude: Float, $longitude: Float, $name: String, $country: String) {
  weather(city: $city, latitude: $latitude, longitude: $longitude, name: $name, country: $country) {
    location { name country latitude longitude timezone }
    current { temperature apparentTemperature humidity windSpeed time conditionName summary }
    daily { date minTemperature maxTemperature rainChance uvIndex sunrise sunset conditionName }
    hourly { time temperature rainChance conditionName }
    airQuality { usAqi pm25 }
    ai { mood headline insight source backgroundStart backgroundEnd accent intensity motion }
    factors { averageHigh dominantCondition temperatureStatus humidityStatus windStatus }
    tips
  }
}`;

const SEARCH = `query ($query: String!) {
  searchCities(query: $query) { name region country latitude longitude }
}`;

async function graphql(query, variables, signal) {
  const response = await fetch("/api/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
    signal
  });
  const result = await response.json().catch(() => null);
  if (!result) throw new Error("The server is unavailable. Please try again.");
  if (result.errors?.length) throw new Error(result.errors[0].message);
  return result.data;
}

export const fetchWeather = (place, signal) => graphql(WEATHER, place, signal).then((d) => d.weather);
export const searchCities = (query, signal) => graphql(SEARCH, { query }, signal).then((d) => d.searchCities);
