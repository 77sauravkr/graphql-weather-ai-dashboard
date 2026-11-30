import React from "react";
import { temp, wind } from "../lib/format.js";

// Shows which inputs shaped the page theme.
export default function DecisionPath({ weather, unit }) {
  const { current, factors, ai } = weather;
  const inputs = [
    ["Temperature", temp(current.temperature, unit) + unit, `${factors.temperatureStatus} · week average high ${temp(factors.averageHigh, unit)}`],
    ["Humidity", `${current.humidity}%`, factors.humidityStatus],
    ["Wind", wind(current.windSpeed, unit), factors.windStatus],
    ["Forecast", factors.dominantCondition, "most common this week"]
  ];

  return (
    <section className="card">
      <h2>How this theme was chosen</h2>
      <div className="path">
        <ul>
          {inputs.map(([label, value, note]) => (
            <li key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
              <small>{note}</small>
            </li>
          ))}
        </ul>
        <span className="arrow" aria-hidden="true">→</span>
        <div className="result">
          <span>UI theme</span>
          <strong>{ai.mood}</strong>
          <small>{ai.source}</small>
          <meter min="0" max="100" value={ai.intensity} aria-label="Theme intensity" />
        </div>
      </div>
    </section>
  );
}
