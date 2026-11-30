import { useEffect, useState } from "react";

// State kept in this browser only. Storage can be blocked, so it is optional.
export function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      return saved ?? initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private mode or full storage: keep working in memory.
    }
  }, [key, value]);
  return [value, setValue];
}
