"""The proxy's cache: each NWS answer is kept for as long as its own Cache-Control lets a shared cache
keep it (RFC 9111). NWS sets those headers on the information's life cycle (docs/research BAK-06);
the plan names no policy of its own. README.md lists this as a choice.
"""

from collections.abc import Callable

import httpx2

_NOT_STORED = frozenset({"no-store", "no-cache", "private"})
# RFC 9111 section 1.2.2: a delta-seconds too large to represent counts as 2**31 seconds (about 68
# years). Capping every value there keeps it within int()'s digit limit and the clock's floats.
_MAX_SECONDS = 2**31


def freshness(headers: httpx2.Headers) -> int | None:
    """Seconds a shared cache may reuse a response, or None when it must not store it.

    The lifetime is s-maxage, else max-age (RFC 9111 section 4.2.1), less the Age header (4.2.3).
    A response marked no-store, no-cache or private is not stored, and neither is one without
    s-maxage or max-age: Expires and heuristic lifetimes are not read. A directive given twice
    counts once, the first time (4.2.1). An invalid number means the response is not stored, and
    a number over 2**31 counts as 2**31 (1.2.2).
    """
    directives: dict[str, str | None] = {}
    for item in ",".join(headers.get_list("cache-control")).split(","):
        name, equals, value = item.partition("=")
        name = name.strip().lower()
        if name and name not in directives:
            directives[name] = value.strip().strip('"') if equals else None
    if directives.keys() & _NOT_STORED:
        return None
    lifetime = _seconds(directives.get("s-maxage", directives.get("max-age")))
    if lifetime is None:
        return None
    if "age" in headers:
        age = _seconds(headers["age"])
        if age is None:
            return None
        lifetime -= age
    return lifetime if lifetime > 0 else None


def _seconds(text: str | None) -> int | None:
    """RFC 9111's delta-seconds, one or more ASCII digits, capped at 2**31."""
    if text is None or not (text.isascii() and text.isdigit()):
        return None
    digits = text.lstrip("0") or "0"
    # More significant digits than 2**31 has means a larger number, without converting it.
    if len(digits) > len(str(_MAX_SECONDS)):
        return _MAX_SECONDS
    return min(int(digits), _MAX_SECONDS)


class FreshnessCache[V]:
    """Values by URL, each until its response's freshness runs out, at most max_entries at once.

    When full, expired entries are dropped first, then the oldest, so points chosen by clients
    cannot grow memory without limit. Entries live in this process only.
    """

    def __init__(self, max_entries: int, clock: Callable[[], float]) -> None:
        if max_entries < 1:
            raise ValueError("max_entries must be at least 1")
        self._max_entries = max_entries
        self._clock = clock
        self._entries: dict[str, tuple[float, V]] = {}

    def get(self, key: str) -> V | None:
        entry = self._entries.get(key)
        if entry is None:
            return None
        expires, value = entry
        if self._clock() < expires:
            return value
        del self._entries[key]
        return None

    def put(self, key: str, value: V, headers: httpx2.Headers) -> None:
        lifetime = freshness(headers)
        if lifetime is None:
            return
        now = self._clock()
        self._entries.pop(key, None)
        if len(self._entries) >= self._max_entries:
            self._entries = {k: e for k, e in self._entries.items() if e[0] > now}
        while len(self._entries) >= self._max_entries:
            del self._entries[next(iter(self._entries))]
        self._entries[key] = (now + lifetime, value)
