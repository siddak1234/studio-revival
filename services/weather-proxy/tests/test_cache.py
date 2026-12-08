"""The cache policy in cache.py: how long a response's headers let it be kept, and the bound."""

import httpx2
import pytest
from support import FORECAST_CACHE, OUTSIDE_CACHE, POINTS_CACHE, Clock

from weather_proxy.cache import FreshnessCache, freshness

EXPIRES = "Wed, 09 Dec 2026 06:40:59 GMT"
# RFC 9111 section 1.2.2: what a delta-seconds too large to represent counts as.
MAX_SECONDS = 2**31
# More digits than int() converts by default (4300); 400 nines is already too large for a float.
MANY_DIGITS = 5000


@pytest.mark.parametrize(
    ("headers", "seconds"),
    [
        ([("cache-control", POINTS_CACHE)], 86400),
        ([("cache-control", FORECAST_CACHE)], 3600),
        ([("cache-control", OUTSIDE_CACHE)], None),
        ([("cache-control", "max-age=60")], 60),
        ([("cache-control", "Max-Age=60")], 60),
        ([("cache-control", 'max-age="60"')], 60),
        ([("cache-control", "max-age=60, max-age=10")], 60),
        ([("cache-control", "public"), ("cache-control", "max-age=60")], 60),
        ([("cache-control", "max-age=3600"), ("age", "3000")], 600),
        ([("cache-control", "max-age=3600"), ("age", "3600")], None),
        ([("cache-control", "max-age=3600"), ("age", "an hour")], None),
        ([("cache-control", "no-store, max-age=60")], None),
        ([("cache-control", "no-cache, max-age=60")], None),
        ([("cache-control", "private, max-age=60")], None),
        ([("cache-control", "public")], None),
        ([("cache-control", "max-age=0")], None),
        ([("cache-control", "max-age=-1")], None),
        ([("cache-control", "max-age=1.5")], None),
        ([("cache-control", "max-age=")], None),
        ([("cache-control", "s-maxage=soon, max-age=60")], None),
        ([("cache-control", "max-age=60"), ("expires", EXPIRES)], 60),
        ([("expires", EXPIRES)], None),
        ([], None),
        # Digits outside ASCII, as UTF-8 bytes like a server's: not delta-seconds.
        ([(b"cache-control", "max-age=١٢".encode())], None),
        ([(b"cache-control", "max-age=６０".encode())], None),
        ([(b"cache-control", "max-age=²".encode())], None),
        # Over 2**31 counts as 2**31 (RFC 9111 section 1.2.2), however many digits.
        ([("cache-control", "max-age=2147483647")], MAX_SECONDS - 1),
        ([("cache-control", "max-age=2147483648")], MAX_SECONDS),
        ([("cache-control", "max-age=2147483649")], MAX_SECONDS),
        ([("cache-control", f"s-maxage={'9' * 400}")], MAX_SECONDS),
        ([("cache-control", f"max-age={'9' * MANY_DIGITS}")], MAX_SECONDS),
        ([("cache-control", f"max-age={'0' * MANY_DIGITS}60")], 60),
        ([("cache-control", "max-age=3600"), ("age", "9" * MANY_DIGITS)], None),
    ],
)
def test_freshness(
    headers: list[tuple[str, str]] | list[tuple[bytes, bytes]], seconds: int | None
) -> None:
    assert freshness(httpx2.Headers(headers)) == seconds


def lasting(seconds: int) -> httpx2.Headers:
    return httpx2.Headers({"cache-control": f"max-age={seconds}"})


def test_a_value_is_kept_until_its_lifetime_runs_out() -> None:
    clock = Clock()
    cache = FreshnessCache[str](4, clock)
    cache.put("a", "A", lasting(10))
    clock.now = 9.9
    assert cache.get("a") == "A"
    clock.now = 10
    assert cache.get("a") is None


def test_a_lifetime_too_large_to_represent_is_kept_for_2_to_the_31_seconds() -> None:
    clock = Clock()
    cache = FreshnessCache[str](4, clock)
    cache.put("a", "A", httpx2.Headers({"cache-control": f"max-age={'9' * 400}"}))
    clock.now = MAX_SECONDS - 1
    assert cache.get("a") == "A"
    clock.now = MAX_SECONDS
    assert cache.get("a") is None


def test_a_value_its_headers_do_not_let_be_kept_is_not_stored() -> None:
    cache = FreshnessCache[str](4, Clock())
    cache.put("a", "A", httpx2.Headers({"cache-control": "no-store"}))
    assert cache.get("a") is None


def test_when_full_the_oldest_value_goes() -> None:
    cache = FreshnessCache[str](2, Clock())
    for key in "abc":
        cache.put(key, key.upper(), lasting(100))
    assert [cache.get(key) for key in "abc"] == [None, "B", "C"]


def test_when_full_expired_values_go_before_the_oldest() -> None:
    clock = Clock()
    cache = FreshnessCache[str](2, clock)
    cache.put("a", "A", lasting(100))
    cache.put("b", "B", lasting(10))
    clock.now = 50
    cache.put("c", "C", lasting(100))
    assert [cache.get(key) for key in "abc"] == ["A", None, "C"]


def test_storing_a_key_again_replaces_it() -> None:
    cache = FreshnessCache[str](2, Clock())
    cache.put("a", "A", lasting(100))
    cache.put("b", "B", lasting(100))
    cache.put("a", "A2", lasting(100))
    assert [cache.get("a"), cache.get("b")] == ["A2", "B"]


def test_the_bound_is_at_least_one() -> None:
    with pytest.raises(ValueError):
        FreshnessCache[str](0, Clock())
