/**
 * WeatherGlyph Component
 * Renders dynamic weather icons that change in appearance based on current conditions
 * Temperature, humidity, and wind affect the visual intensity
 */

import React from "react";

/**
 * WeatherGlyph - Displays weather condition as an animated SVG-like symbol
 * Supports: sunny, cloudy, rainy, snowy, stormy, and foggy conditions
 * @param {string} condition - Weather condition name (e.g., "Clear sky", "Light rain")
 * @param {boolean} large - If true, displays larger glyph for hero sections
 * @param {number} intensity - Visual intensity (0-100) affecting glyph appearance
 * @returns {JSX.Element} Weather glyph icon
 */
export function WeatherGlyph({ condition, large = false, intensity = 50 }) {
  const normalized = condition.toLowerCase();
  const sizeClass = large ? "glyph-large" : "";
  
  // Calculate glyph styling based on intensity
  const style = {
    "--glyph-power": `${intensity}%`,
    "--glyph-scale": 0.78 + intensity / 220,
    "--glyph-opacity": 0.48 + intensity / 190,
    "--glyph-glow": `${12 + intensity / 1.8}px`,
    "--glyph-ring": `${3 + intensity / 16}px`
  };

  // Storm icon
  if (normalized.includes("thunder") || normalized.includes("storm")) {
    return <span className={`glyph ${sizeClass} glyph-storm`} style={style} aria-hidden="true" />;
  }

  // Snow/Winter icon
  if (normalized.includes("snow") || normalized.includes("freezing") || normalized.includes("ice")) {
    return <span className={`glyph ${sizeClass} glyph-winter`} style={style} aria-hidden="true" />;
  }

  // Rain icon
  if (normalized.includes("rain") || normalized.includes("drizzle") || normalized.includes("shower")) {
    return <span className={`glyph ${sizeClass} glyph-rain`} style={style} aria-hidden="true" />;
  }

  // Fog icon
  if (normalized.includes("fog") || normalized.includes("rime")) {
    return <span className={`glyph ${sizeClass} glyph-fog`} style={style} aria-hidden="true" />;
  }

  // Cloud icon
  if (normalized.includes("cloud") || normalized.includes("overcast")) {
    return <span className={`glyph ${sizeClass} glyph-cloud`} style={style} aria-hidden="true" />;
  }

  // Default: Sunny icon
  return <span className={`glyph ${sizeClass} glyph-sun`} style={style} aria-hidden="true" />;
}

export default WeatherGlyph;
