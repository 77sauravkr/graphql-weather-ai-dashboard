# Weather AI Dashboard

A React and GraphQL weather app whose page theme follows the live weather. Built-in rules choose the theme; with an API key, Gemini or OpenAI can choose it instead.

**Live:** https://graphql-weather-ai-dashboard.vercel.app

## Demo

![Dashboard for New Delhi](docs/dashboard.jpg)

<img src="docs/mobile.jpg" width="300" alt="The dashboard on a phone">

## Contents

- [Features](#features)
- [How it works](#how-it-works)
- [Architecture](#architecture)
- [API](#api)
- [Run locally](#run-locally)
- [Testing](#testing)
- [Deploy](#deploy)
- [Security and privacy](#security-and-privacy)
- [Troubleshooting](#troubleshooting)
- [Limitations](#limitations)
- [License](#license)

## Features

| Feature | What it does | Needs an AI key? |
|---|---|---|
| Current weather | Temperature, feels like, humidity, wind, condition | No |
| Forecast | Next 24 hours and 7 days with a temperature line graph | No |
| Air and sun | Air quality, UV index, rain chance, sunrise and sunset | No |
| Tips | Practical advice from the day's numbers | No |
| Places | City autocomplete, current location, saved cities, shareable links | No |
| Theme | Colours, mood and headline that match the weather | No (AI optional) |
| Comfort | °C or °F, installable, keyboard friendly, respects reduced motion | No |

## How it works

### One search

```mermaid
sequenceDiagram
    actor U as You
    participant R as React app
    participant H as GraphQL handler
    participant O as Open-Meteo
    participant AI as Gemini or OpenAI
    U->>R: Pick a city
    R->>H: POST /api/graphql
    H->>H: Rate limit, size and query checks
    H->>O: Forecast and air quality (cached 10 minutes)
    O-->>H: Data
    opt A key is set
        H->>AI: Rounded weather summary
        AI-->>H: Theme as JSON
        H->>H: Validate every field
    end
    H-->>R: Weather, theme, factors, tips
    R-->>U: Page in matching colours
```

### Choosing the theme

```mermaid
flowchart LR
    W["Current<br/>weather"] --> K{AI key set?}
    K -->|No| R[Built-in rules]
    K -->|Yes| C{"Similar<br/>weather<br/>cached?"}
    C -->|Yes| U["Use cached<br/>theme"]
    C -->|No| A["Ask Gemini,<br/>then OpenAI"]
    A -->|Valid| U
    A -->|Failed or invalid| R
    R --> P[Page theme]
    U --> P
```

AI output is never trusted: colours must be valid and readable (light backgrounds, dark accent), text is length-limited, and anything wrong falls back to the rule theme.

## Architecture

```mermaid
flowchart TB
    B["Browser: React<br/>app"] -->|"same origin"| F["api/graphql.js<br/>(Vercel<br/>function)"]
    F --> H["server/<br/>handler.js:<br/>limits and<br/>query checks"]
    H --> S["server/<br/>schema.js:<br/>GraphQL<br/>resolvers"]
    S --> O["server/<br/>openMeteo.js<br/>with cache"]
    S --> T["server/<br/>theme.js<br/>and<br/>server/ai.js"]
    O --> OM[("Open-Meteo")]
    T -->|optional| AI[("Gemini /<br/>OpenAI")]
```

| Path | Role |
|---|---|
| `api/graphql.js` | Vercel function |
| `server/handler.js` | Framework-free handler, also used by the Vite dev server |
| `server/schema.js` | GraphQL schema and resolvers |
| `server/openMeteo.js` | Geocoding, forecast and air quality, with caching |
| `server/theme.js` | Rule themes, decision factors, tips |
| `server/ai.js` | Optional AI theme with validation |
| `server/cache.js`, `server/rateLimit.js` | In-memory cache and limiter |
| `src/` | React app (`components/`, `lib/`) |
| `test/` | Tests |

## API

`POST /api/graphql` with `Content-Type: application/json`, one top-level field per request.

```graphql
{ weather(city: "Pune") { current { temperature conditionName } tips } }
{ searchCities(query: "Del") { name country latitude longitude } }
```

| Query | Arguments | Returns |
|---|---|---|
| `searchCities` | `query` | Up to 5 matching places |
| `weather` | `city`, or `latitude` and `longitude` | Location, current, daily, hourly, air quality, theme, factors, tips |

## Run locally

Needs Node 20 or newer.

```bash
npm install
npm run dev     # app and API at http://localhost:5173
```

AI theming is optional: copy `.env.example` to `.env` and add a key. Keys are read only by the server.

## Testing

```bash
npm test
npm run build
```

GitHub Actions runs both and a dependency audit on every push.

## Deploy

Import the repository in Vercel (or run `vercel deploy --prod`). Add `GEMINI_API_KEY` or `OPENAI_API_KEY` in the project settings for AI theming.

## Security and privacy

- Same-origin API, 4 KB body limit, 60 requests per minute per IP, upstream timeouts.
- One query field per request, so aliases cannot multiply upstream or AI calls.
- Strict security headers, including a Content-Security-Policy.
- Saved cities stay in your browser. Location is rounded to about 1 km and used only for the forecast.
- Internal errors are logged on the server and not shown to visitors.

## Troubleshooting

| Problem | What to try |
|---|---|
| "The weather service is not responding" | Open-Meteo is unreachable; retry shortly |
| Theme says "Built-in rules" although a key is set | Check the key and model name; the server logs why the AI call failed |
| "Too many requests" | Wait a minute |
| Location button fails | Allow location in the browser, or search for a city |

## Limitations

- Rate limit and caches are in memory, so they apply per server instance. For heavy traffic, add a Vercel Firewall rate limit.
- Open-Meteo's free API is for non-commercial use. See their [terms](https://open-meteo.com/en/terms).
- Not for safety-critical decisions.

## License

MIT
