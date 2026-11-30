import React, { useCallback, useEffect, useRef, useState } from "react";
import SearchBar from "./components/SearchBar.jsx";
import Current from "./components/Current.jsx";
import Hourly from "./components/Hourly.jsx";
import Forecast from "./components/Forecast.jsx";
import DecisionPath from "./components/DecisionPath.jsx";
import { fetchWeather } from "./lib/api.js";
import { placeFromQuery, placeKey } from "./lib/format.js";
import { useStored } from "./lib/useStored.js";

const SUGGESTED = ["New Delhi", "Bengaluru", "London", "New York", "Tokyo"];

export default function App() {
  const [unit, setUnit] = useStored("unit", "C");
  const [saved, setSaved] = useStored("saved", []);
  const [last, setLast] = useStored("last", null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [shareLabel, setShareLabel] = useState("Share");
  const request = useRef(null);
  const place = useRef(null);

  const load = useCallback(async (next) => {
    // Only the newest request may update the screen.
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    place.current = next;
    setLoading(true);
    setError("");
    setShareLabel("Share");
    // Send only the fields the query declares.
    const { city, latitude, longitude, name, country } = next;
    const variables = latitude == null ? { city } : { latitude, longitude, name, country };
    try {
      const data = await fetchWeather(variables, controller.signal);
      setWeather(data);
      const { location } = data;
      const resolved = {
        name: location.name, country: location.country,
        latitude: location.latitude, longitude: location.longitude
      };
      setLast(resolved);
      const params = new URLSearchParams({
        lat: resolved.latitude.toFixed(2), lon: resolved.longitude.toFixed(2),
        name: resolved.name, country: resolved.country
      });
      history.replaceState(null, "", `?${params}`);
      document.title = `${resolved.name} weather · Weather AI Dashboard`;
    } catch (problem) {
      if (problem.name !== "AbortError") setError(problem.message || "Unable to fetch weather.");
    } finally {
      if (request.current === controller) setLoading(false);
    }
  }, [setLast]);

  // First visit: a shared link, then the last viewed city, then a default.
  useEffect(() => {
    load(placeFromQuery(location.search) || last || { city: SUGGESTED[0] });
    return () => request.current?.abort();
  }, [load]);

  function locate() {
    if (!navigator.geolocation) return setError("This browser cannot share a location.");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => load({
        // About 1 km precision is enough for weather and protects privacy.
        latitude: Number(coords.latitude.toFixed(2)),
        longitude: Number(coords.longitude.toFixed(2)),
        name: "Your location",
        country: ""
      }),
      () => setError("Location access was not allowed. Search for a city instead."),
      { timeout: 10000 }
    );
  }

  async function share() {
    try {
      await navigator.clipboard.writeText(location.href);
      setShareLabel("Link copied");
    } catch {
      setShareLabel("Copy the address bar");
    }
  }

  const key = weather && placeKey(weather.location);
  const isSaved = saved.some((item) => placeKey(item) === key);

  function toggleSaved() {
    const { name, country, latitude, longitude } = weather.location;
    setSaved(isSaved
      ? saved.filter((item) => placeKey(item) !== key)
      : [{ name, country, latitude, longitude }, ...saved].slice(0, 8));
  }

  const ai = weather?.ai;
  const theme = ai && { "--bg-start": ai.backgroundStart, "--bg-end": ai.backgroundEnd, "--accent": ai.accent };

  return (
    <div className={`page motion-${ai?.motion || "calm"}`} style={theme}>
      <main className="app">
        <header>
          <div className="title-row">
            <h1>Weather AI Dashboard</h1>
            <div className="segmented" role="group" aria-label="Temperature unit">
              {["C", "F"].map((u) => (
                <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)}>°{u}</button>
              ))}
            </div>
          </div>
          <SearchBar onSelect={load} onLocate={locate} />
          <nav className="chips" aria-label={saved.length ? "Saved cities" : "Popular cities"}>
            {saved.length
              ? saved.map((item) => (
                  <button key={placeKey(item)} type="button" onClick={() => load(item)}>★ {item.name}</button>
                ))
              : SUGGESTED.map((city) => (
                  <button key={city} type="button" onClick={() => load({ city })}>{city}</button>
                ))}
          </nav>
        </header>

        {error && (
          <p className="error" role="alert">
            {error}{" "}
            {place.current && <button type="button" onClick={() => load(place.current)}>Retry</button>}
          </p>
        )}
        <p className="status" role="status">{loading ? "Loading weather…" : ""}</p>

        {weather && (
          <div className={loading ? "results stale" : "results"}>
            <Current
              weather={weather} unit={unit} saved={isSaved}
              onToggleSaved={toggleSaved} onShare={share} shareLabel={shareLabel}
            />
            <Hourly hours={weather.hourly} unit={unit} />
            <Forecast daily={weather.daily} unit={unit} />
            <DecisionPath weather={weather} unit={unit} />
          </div>
        )}

        <footer>
          Weather and air quality data by <a href="https://open-meteo.com/" rel="noreferrer" target="_blank">Open-Meteo</a> (CC BY 4.0).
          Saved cities stay in your browser. Your location is used only to fetch the forecast.
          Not for safety-critical decisions.
        </footer>
      </main>
    </div>
  );
}
