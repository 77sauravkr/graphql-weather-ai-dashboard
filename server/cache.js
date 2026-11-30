// Small in-memory TTL cache. Lives per server instance.
export function createCache(ttlMs, max = 500) {
  const entries = new Map();
  return {
    async get(key, load) {
      const hit = entries.get(key);
      if (hit && hit.expires > Date.now()) return hit.value;
      const value = load();
      entries.delete(key);
      entries.set(key, { value, expires: Date.now() + ttlMs });
      if (entries.size > max) entries.delete(entries.keys().next().value);
      // Never keep failures.
      value.catch(() => entries.delete(key));
      return value;
    }
  };
}
