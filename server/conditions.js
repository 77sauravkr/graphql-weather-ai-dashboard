// WMO weather codes: https://open-meteo.com/en/docs
const conditionMap = {
  0: ["Sunny", "Clear sky", "Clear sky with bright, dry weather."],
  1: ["Sunny", "Mainly clear", "Mostly sunny with a little cloud cover."],
  2: ["Cloudy", "Partly cloudy", "Partly cloudy with changing light."],
  3: ["Cloudy", "Overcast", "Overcast skies."],
  45: ["Foggy", "Fog", "Fog is reducing visibility."],
  48: ["Foggy", "Rime fog", "Depositing rime fog is possible."],
  51: ["Rainy", "Light drizzle", "Light drizzle in the area."],
  53: ["Rainy", "Moderate drizzle", "Moderate drizzle in the area."],
  55: ["Rainy", "Dense drizzle", "Dense drizzle in the area."],
  56: ["Rainy", "Freezing drizzle", "Light freezing drizzle."],
  57: ["Rainy", "Dense freezing drizzle", "Dense freezing drizzle."],
  61: ["Rainy", "Light rain", "Light rain is falling."],
  63: ["Rainy", "Moderate rain", "Steady moderate rain is falling."],
  65: ["Rainy", "Heavy rain", "Heavy rain is falling."],
  66: ["Rainy", "Freezing rain", "Light freezing rain."],
  67: ["Rainy", "Heavy freezing rain", "Heavy freezing rain."],
  71: ["Winter", "Light snow", "Light snowfall."],
  73: ["Winter", "Moderate snow", "Moderate snowfall."],
  75: ["Winter", "Heavy snow", "Heavy snowfall."],
  77: ["Winter", "Snow grains", "Snow grains are falling."],
  80: ["Rainy", "Light showers", "Light rain showers."],
  81: ["Rainy", "Moderate showers", "Moderate rain showers."],
  82: ["Rainy", "Violent showers", "Violent rain showers."],
  85: ["Winter", "Light snow showers", "Light snow showers."],
  86: ["Winter", "Heavy snow showers", "Heavy snow showers."],
  95: ["Stormy", "Thunderstorm", "Thunderstorm nearby."],
  96: ["Stormy", "Thunderstorm with hail", "Thunderstorm with light hail."],
  99: ["Stormy", "Severe thunderstorm", "Thunderstorm with heavy hail."]
};

export function getCondition(code) {
  const [condition, conditionName, summary] =
    conditionMap[code] || ["Cloudy", "Changing weather", "Weather conditions are changing."];
  return { condition, conditionName, summary };
}
