import React, { useState } from "react";
import WeatherGlyph from "./WeatherGlyph.jsx";
import { temp, weekday } from "../lib/format.js";

const W = 640;
const H = 240;
const PAD = 34;

function Chart({ days, unit }) {
  const values = days.flatMap((d) => [d.minTemperature, d.maxTemperature]);
  const min = Math.min(...values) - 3;
  const range = Math.max(1, Math.max(...values) + 3 - min);
  const x = (i) => PAD + (i * (W - PAD * 2)) / Math.max(1, days.length - 1);
  const y = (v) => H - PAD - ((v - min) / range) * (H - PAD * 2);
  const path = (key) => days.map((d, i) => `${i ? "L" : "M"} ${x(i)} ${y(d[key])}`).join(" ");

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Daily high and low temperature line graph">
      <path className="high" d={path("maxTemperature")} />
      <path className="low" d={path("minTemperature")} />
      {days.map((d, i) => (
        <g key={d.date}>
          <circle cx={x(i)} cy={y(d.maxTemperature)} r="5" />
          <circle cx={x(i)} cy={y(d.minTemperature)} r="4" />
          <text x={x(i)} y={y(d.maxTemperature) - 11}>{temp(d.maxTemperature, unit)}</text>
          <text x={x(i)} y={y(d.minTemperature) + 20}>{temp(d.minTemperature, unit)}</text>
          <text x={x(i)} y={H - 4}>{weekday(d.date)}</text>
        </g>
      ))}
    </svg>
  );
}

export default function Forecast({ daily, unit }) {
  const [count, setCount] = useState(7);
  const days = daily.slice(0, count);

  return (
    <section className="card">
      <div className="card-head">
        <h2>Forecast</h2>
        <div className="segmented" role="group" aria-label="Days shown">
          {[3, 5, 7].map((n) => (
            <button key={n} type="button" aria-pressed={n === count} onClick={() => setCount(n)}>
              {n} days
            </button>
          ))}
        </div>
      </div>
      <p className="muted">Solid line: high. Dashed line: low.</p>
      <Chart days={days} unit={unit} />
      <table>
        <thead>
          <tr><th>Day</th><th>Weather</th><th>Low / High</th><th>Rain</th></tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date}>
              <th scope="row">{weekday(day.date)}</th>
              <td><span className="condition"><WeatherGlyph condition={day.conditionName} />{day.conditionName}</span></td>
              <td>{temp(day.minTemperature, unit)} / {temp(day.maxTemperature, unit)}</td>
              <td>{day.rainChance == null ? "–" : `${day.rainChance}%`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
