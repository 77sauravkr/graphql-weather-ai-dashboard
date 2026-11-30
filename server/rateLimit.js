// Fixed-window limiter. In memory, so it is per instance: a first line of
// defence, not a global quota.
export function createRateLimiter({ limit, windowMs, now = Date.now }) {
  const clients = new Map();
  return (key) => {
    const time = now();
    let entry = clients.get(key);
    if (!entry || time >= entry.reset) {
      if (clients.size > 5000) clients.clear();
      entry = { count: 0, reset: time + windowMs };
      clients.set(key, entry);
    }
    return ++entry.count <= limit;
  };
}
