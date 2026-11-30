# Production plan

Complex task (security, API design), implemented directly.

## Fix
- API: same-origin only, POST only, body/query limits, one root field per request, rate limit, timeouts, cache, safe error messages.
- AI: key in header, no raw output logging, model returns theme text/colors only and every field is validated.
- Rule fallback actually changes theme with the weather.
- UI: no fake placeholder data, no stale-response races, correct weekdays in all time zones, readable decision factors on small screens, accessibility.

## Add
City autocomplete, current location, saved cities, share link, °C/°F, 24 h forecast, air quality, UV, rain chance, sunrise/sunset, advice tips, installable manifest.

## Ship
Tests, CI, security headers, README, license.
