import React, { useEffect, useState } from "react";
import { searchCities } from "../lib/api.js";

export default function SearchBar({ onSelect, onLocate }) {
  const [text, setText] = useState("");
  const [matches, setMatches] = useState([]);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const query = text.trim();
    setActive(-1);
    if (query.length < 2) return setMatches([]);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchCities(query, controller.signal).then(setMatches).catch(() => setMatches([]));
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text]);

  function choose(place) {
    setText("");
    setMatches([]);
    onSelect(place);
  }

  function submit(event) {
    event.preventDefault();
    const match = matches[active];
    if (match) choose(match);
    else if (text.trim().length >= 2) choose({ city: text.trim() });
  }

  function keyDown(event) {
    if (event.key === "Escape") setMatches([]);
    if (!matches.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    setActive((i) => (i < 0 && step < 0 ? matches.length - 1 : (i + step + matches.length) % matches.length));
  }

  return (
    <form className="search" onSubmit={submit} role="search">
      <div className="search-box">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={keyDown}
          onBlur={() => setMatches([])}
          placeholder="Search any city"
          aria-label="Search any city"
          autoComplete="off"
          maxLength={80}
        />
        {matches.length > 0 && (
          <ul className="suggestions">
            {matches.map((place, i) => (
              <li key={`${place.latitude},${place.longitude}`}>
                {/* preventDefault keeps focus, so blur does not hide the list first. */}
                <button
                  type="button"
                  className={i === active ? "active" : ""}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(place)}
                >
                  <strong>{place.name}</strong>
                  <small>{[place.region, place.country].filter(Boolean).join(", ")}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button type="submit" className="primary">Search</button>
      <button type="button" onClick={onLocate}>📍 My location</button>
    </form>
  );
}
