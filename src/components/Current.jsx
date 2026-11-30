import React from "react";
import WeatherGlyph from "./WeatherGlyph.jsx";
import { aqiLabel, clock, temp, wind } from "../lib/format.js";

export default function Current({ weather, unit, saved, onToggleSaved, onShare, shareLabel }) {
  const { location, current, daily, airQuality, ai, tips } = weather;
  const today = daily[0];
  const metrics = [
    ["Feels like", temp(current.apparentTemperature, unit)],
    ["Humidity", `${current.humidity}%`],
    ["Wind", wind(current.windSpeed, unit)],
    ["Rain chance", today.rainChance == null ? "–" : `${today.rainChance}%`],
    ["UV index", today.uvIndex == null ? "–" : Math.round(today.uvIndex)],
    ["Air quality", airQuality ? `${airQuality.usAqi} ${aqiLabel(airQuality.usAqi)}` : "–"],
    ["Sunrise", clock(today.sunrise) || "–"],
    ["Sunset", clock(today.sunset) || "–"]
  ];

  return (
    <section className="card hero">
      <div className="hero-top">
        <div>
          <h2>{[location.name, location.country].filter(Boolean).join(", ")}</h2>
          <p className="muted">Local time {clock(current.time)} · {location.timezone}</p>
        </div>
        <div className="actions">
          <button type="button" onClick={onToggleSaved} aria-pressed={saved}>
            {saved ? "★ Saved" : "☆ Save"}
          </button>
          <button type="button" onClick={onShare}>{shareLabel}</button>
        </div>
      </div>

      <div className="hero-main">
        <WeatherGlyph condition={current.conditionName} large intensity={ai.intensity} />
        <strong className="big-temp">{temp(current.temperature, unit)}{unit}</strong>
        <div>
          <h3>{current.conditionName}</h3>
          <p>{current.summary}</p>
        </div>
      </div>

      <div className="theme-note">
        <span className="badge">{ai.mood} · {ai.source}</span>
        <strong>{ai.headline}</strong>
        <p>{ai.insight}</p>
      </div>

      <ul className="tips">
        {tips.map((tip) => <li key={tip}>{tip}</li>)}
      </ul>

      <dl className="metrics">
        {metrics.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
