import threading
import time
from typing import Any, Dict, Optional, Tuple


class SimpleTTLCache:
    """
    In-memory Time-To-Live (TTL) Cache with auto-expiration and LRU-like eviction.
    Designed for caching Recommendation feature vectors, similar listing scores,
    and heavy search computations. Thread-safe via threading.Lock.
    """

    def __init__(self, default_ttl_seconds: int = 120, max_size: int = 1000):
        self._store: Dict[str, Tuple[float, Any]] = {}
        self._default_ttl = default_ttl_seconds
        self._max_size = max_size
        self._lock = threading.Lock()

    def get(self, key: str) -> Optional[Any]:
        with self._lock:
            if key not in self._store:
                return None
            expires_at, value = self._store[key]
            if time.time() > expires_at:
                del self._store[key]
                return None
            return value

    def set(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        now = time.time()
        with self._lock:
            if len(self._store) >= self._max_size:
                # Evict expired keys first
                expired = [k for k, (exp, _) in self._store.items() if now > exp]
                for k in expired:
                    del self._store[k]
                # If still over capacity, drop oldest 20%
                if len(self._store) >= self._max_size:
                    to_remove = max(1, self._max_size // 5)
                    for k in list(self._store.keys())[:to_remove]:
                        del self._store[k]

            exp_time = now + (ttl if ttl is not None else self._default_ttl)
            self._store[key] = (exp_time, value)

    def invalidate(self, prefix: Optional[str] = None) -> None:
        with self._lock:
            if not prefix:
                self._store.clear()
            else:
                to_delete = [k for k in self._store if k.startswith(prefix)]
                for k in to_delete:
                    del self._store[k]

    def stats(self) -> Dict[str, Any]:
        now = time.time()
        with self._lock:
            active_entries = sum(1 for _, (exp, _) in self._store.items() if exp > now)
            total_keys = len(self._store)
        return {
            "total_keys": total_keys,
            "active_keys": active_entries,
            "max_size": self._max_size,
            "default_ttl_seconds": self._default_ttl,
        }


# Global cache instance for recommendation engine & search
recommendation_cache = SimpleTTLCache(default_ttl_seconds=120, max_size=1000)
