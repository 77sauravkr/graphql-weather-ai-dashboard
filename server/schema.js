import { buildSchema } from "graphql";
import { getForecast, resolveLocation, searchPlaces } from "./openMeteo.js";
import { buildTheme } from "./ai.js";
import { buildFactors, buildTips } from "./theme.js";

export const schema = buildSchema(`
  type Place { name: String!, region: String!, country: String!, latitude: Float!, longitude: Float! }
  type Location { name: String!, country: String!, latitude: Float!, longitude: Float!, timezone: String! }
  type CurrentWeather {
    temperature: Float!, apparentTemperature: Float!, humidity: Int!, windSpeed: Float!
    weatherCode: Int!, isDay: Boolean!, time: String!
    condition: String!, conditionName: String!, summary: String!
  }
  type ForecastDay {
    date: String!, minTemperature: Float!, maxTemperature: Float!, rainChance: Int, uvIndex: Float
    sunrise: String!, sunset: String!, weatherCode: Int!, condition: String!, conditionName: String!
  }
  type ForecastHour { time: String!, temperature: Float!, rainChance: Int, conditionName: String! }
  type AirQuality { usAqi: Int!, pm25: Float }
  type Theme {
    mood: String!, headline: String!, insight: String!, source: String!
    backgroundStart: String!, backgroundEnd: String!, accent: String!
    intensity: Int!, motion: String!
  }
  type Factors {
    averageHigh: Float!, dominantCondition: String!
    temperatureStatus: String!, humidityStatus: String!, windStatus: String!
  }
  type WeatherResult {
    location: Location!, current: CurrentWeather!, daily: [ForecastDay!]!, hourly: [ForecastHour!]!
    airQuality: AirQuality, ai: Theme!, factors: Factors!, tips: [String!]!
  }
  type Query {
    searchCities(query: String!): [Place!]!
    weather(city: String, latitude: Float, longitude: Float, name: String, country: String): WeatherResult!
  }
`);

export const rootValue = {
  searchCities: ({ query }) => searchPlaces(query),
  async weather(args) {
    const place = await resolveLocation(args);
    const forecast = await getForecast(place.latitude, place.longitude);
    return {
      ...forecast,
      location: { ...place, timezone: forecast.timezone },
      factors: buildFactors(forecast.current, forecast.daily),
      tips: buildTips(forecast),
      // Resolved only when the client asks for it.
      ai: () => buildTheme(forecast.current)
    };
  }
};
