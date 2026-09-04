"""Small process-local cache for safe, short-lived public API responses."""
from collections import OrderedDict
from threading import RLock
from time import monotonic


class TTLCache:
    """Bounded TTL cache suitable for public, read-heavy endpoints."""

    def __init__(self, max_entries=256):
        self.max_entries = max_entries
        self._entries = OrderedDict()
        self._lock = RLock()

    def get(self, key):
        now = monotonic()
        with self._lock:
            entry = self._entries.get(key)
            if not entry:
                return None
            expires_at, value = entry
            if expires_at <= now:
                self._entries.pop(key, None)
                return None
            self._entries.move_to_end(key)
            return value

    def set(self, key, value, ttl_seconds):
        with self._lock:
            self._entries[key] = (monotonic() + ttl_seconds, value)
            self._entries.move_to_end(key)
            while len(self._entries) > self.max_entries:
                self._entries.popitem(last=False)

    def invalidate_prefix(self, prefix):
        with self._lock:
            for key in list(self._entries):
                if key.startswith(prefix):
                    self._entries.pop(key, None)


public_cache = TTLCache()


def cached_public_response(cache_key, builder, ttl_seconds=60):
    """Return cached response data or build and cache it."""
    cached = public_cache.get(cache_key)
    if cached is not None:
        return cached
    value = builder()
    public_cache.set(cache_key, value, ttl_seconds)
    return value
