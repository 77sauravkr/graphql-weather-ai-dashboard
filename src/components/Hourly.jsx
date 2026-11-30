import React from "react";
import WeatherGlyph from "./WeatherGlyph.jsx";
import { clock, temp } from "../lib/format.js";

export default function Hourly({ hours, unit }) {
  return (
    <section className="card">
      <h2>Next 24 hours</h2>
      <ol className="hours" tabIndex={0} aria-label="Hourly forecast">
        {hours.map((hour, i) => (
          <li key={hour.time}>
            <span>{i === 0 ? "Now" : clock(hour.time)}</span>
            <WeatherGlyph condition={hour.conditionName} />
            <strong>{temp(hour.temperature, unit)}</strong>
            <small>{hour.rainChance == null ? "" : `${hour.rainChance}% rain`}</small>
          </li>
        ))}
      </ol>
    </section>
  );
}
