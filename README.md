# Weather AI Dashboard

React + GraphQL weather app. The page theme follows the live weather, chosen by built-in rules or, if you add a key, by Gemini or OpenAI.

Live: https://graphql-weather-ai-dashboard.vercel.app

## Features

- Current conditions, next 24 hours and 7-day forecast with a temperature line graph
- Air quality, UV index, rain chance, sunrise and sunset, practical tips
- City autocomplete, current location, saved cities, shareable links
- °C / °F, installable on phones, keyboard friendly, respects reduced motion

## Run locally

Needs Node 20 or newer.

```bash
npm install
npm run dev     # app and API at http://localhost:5173
npm test
npm run build
```

AI theming is optional: copy `.env.example` to `.env` and add a key. Keys are read only by the server.

## API

`POST /api/graphql` with `Content-Type: application/json`, one top-level field per request.

```graphql
{ weather(city: "Pune") { current { temperature conditionName } tips } }
{ searchCities(query: "Del") { name country latitude longitude } }
```

## Layout

- `api/graphql.js` – Vercel function
- `server/` – GraphQL schema, Open-Meteo client, theme rules, AI, limits
- `src/` – React app

## Deploy

Import the repository in Vercel (or run `vercel deploy --prod`). Add `GEMINI_API_KEY` in project settings for AI theming.

## Production notes

- Same-origin API, 4 KB body limit, upstream timeouts, validated AI output, security headers.
- Rate limit (60 requests per minute per IP) and caches are in memory, so they apply per server instance. For heavy traffic, add a Vercel Firewall rate limit.
- Open-Meteo's free API is for non-commercial use. See their [terms](https://open-meteo.com/en/terms).

## License

MIT
