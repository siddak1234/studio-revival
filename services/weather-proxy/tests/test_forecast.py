"""GET /forecast against a fake NWS: what the service answers, what it asks NWS, and when. Every
answer is checked against openapi.yaml by get_forecast."""

from collections.abc import Callable
from typing import Any

import httpx2
import pytest
from fastapi.testclient import TestClient
from support import (
    FORECAST_CACHE,
    FORECAST_URL,
    OUTSIDE_URL,
    POINTS_CACHE,
    POINTS_URL,
    Clock,
    FakeNWS,
    get_forecast,
    media_type,
    recorded,
)

EXAMPLE = "latitude=39.7456&longitude=-97.0892"
# openapi.yaml's ForecastPeriod, in its order.
FIELDS = [
    "number",
    "name",
    "startTime",
    "endTime",
    "isDaytime",
    "temperature",
    "temperatureUnit",
    "shortForecast",
]


def test_answers_the_nws_forecast_cut_to_the_contract(client: TestClient) -> None:
    response = get_forecast(client, EXAMPLE)
    assert response.status_code == 200
    assert media_type(response) == "application/json"
    nws = recorded("nws-forecast.json")["properties"]
    body = response.json()
    assert body == {
        "updateTime": nws["updateTime"],
        "periods": [{field: period[field] for field in FIELDS} for period in nws["periods"]],
    }
    # Values pass through as NWS wrote them: integers stay integers.
    assert [type(p["temperature"]) for p in body["periods"]] == [int] * len(nws["periods"])


def test_asks_nws_for_the_point_then_the_forecast_it_names(
    client: TestClient, nws: FakeNWS
) -> None:
    get_forecast(client, EXAMPLE)
    assert nws.urls() == [POINTS_URL, FORECAST_URL]
    for request in nws.requests:
        assert request.method == "GET"
        assert request.headers["user-agent"] == "studio-revival-weather-proxy"
        assert request.headers["accept"] == "application/geo+json"


@pytest.mark.parametrize(
    ("query", "point"),
    [
        ("latitude=39.74564&longitude=-97.08916", "39.7456,-97.0892"),
        ("latitude=40&longitude=-97", "40.0000,-97.0000"),
        ("latitude=-0.00001&longitude=-0.00004", "0.0000,0.0000"),
        ("latitude=1e1&longitude=-1.5E2", "10.0000,-150.0000"),
        ("latitude=90&longitude=180", "90.0000,180.0000"),
        ("latitude=-90&longitude=-180", "-90.0000,-180.0000"),
    ],
)
def test_asks_for_the_point_rounded_to_four_decimal_places(
    client: TestClient, nws: FakeNWS, query: str, point: str
) -> None:
    url = f"https://api.weather.gov/points/{point}"
    nws.answer(url, 404, body=recorded("nws-points-outside.json"))
    assert get_forecast(client, query).status_code == 404
    assert nws.urls() == [url]


@pytest.mark.parametrize(
    "query",
    [
        "",
        "latitude=39.7456",
        "longitude=-97.0892",
        "latitude=&longitude=-97.0892",
        "latitude=north&longitude=-97.0892",
        "latitude=90.0001&longitude=0",
        "latitude=-91&longitude=0",
        "latitude=0&longitude=180.5",
        "latitude=0&longitude=-181",
        "latitude=nan&longitude=0",
        "latitude=0&longitude=inf",
    ],
)
def test_answers_400_for_a_missing_or_out_of_range_coordinate(
    client: TestClient, nws: FakeNWS, query: str
) -> None:
    response = get_forecast(client, query)
    assert response.status_code == 400
    assert media_type(response) == "application/problem+json"
    assert response.json()["title"] == "Bad Request"
    assert nws.requests == []


def test_the_400_names_the_coordinate(client: TestClient) -> None:
    detail = get_forecast(client, "latitude=91&longitude=0").json()["detail"]
    assert detail == "latitude: Input should be less than or equal to 90"


def test_the_400_names_each_coordinate_that_fails(client: TestClient) -> None:
    detail = get_forecast(client, "longitude=east").json()["detail"]
    assert detail == (
        "latitude: Field required; longitude: Input should be a valid number, unable to parse"
        " string as a number"
    )


def test_answers_404_outside_nws_coverage(client: TestClient, nws: FakeNWS) -> None:
    response = get_forecast(client, "latitude=51.5074&longitude=-0.1278")
    assert response.status_code == 404
    assert media_type(response) == "application/problem+json"
    assert response.json() == {
        "title": "Not Found",
        "status": 404,
        "detail": "NWS has no forecast for 51.5074,-0.1278",
    }
    assert nws.urls() == [OUTSIDE_URL]


@pytest.mark.parametrize("forecast", ["null", "absent"])
def test_answers_404_when_nws_names_no_forecast(
    client: TestClient, nws: FakeNWS, forecast: str
) -> None:
    points = recorded("nws-points.json")
    if forecast == "null":
        points["properties"]["forecast"] = None
    else:
        del points["properties"]["forecast"]
    nws.answer(POINTS_URL, body=points, cache=POINTS_CACHE)
    assert get_forecast(client, EXAMPLE).status_code == 404
    assert nws.urls() == [POINTS_URL]


def points_naming(url: Any) -> Callable[[FakeNWS], None]:
    def change(nws: FakeNWS) -> None:
        points = recorded("nws-points.json")
        points["properties"]["forecast"] = url
        nws.answer(POINTS_URL, body=points, cache=POINTS_CACHE)

    return change


def forecast_where(change: Callable[[dict[str, Any]], object]) -> Callable[[FakeNWS], None]:
    """The recorded forecast with one change to its properties."""

    def answer(nws: FakeNWS) -> None:
        forecast = recorded("nws-forecast.json")
        change(forecast["properties"])
        nws.answer(FORECAST_URL, body=forecast, cache=FORECAST_CACHE)

    return answer


def first_period(change: Callable[[dict[str, Any]], object]) -> Callable[[FakeNWS], None]:
    return forecast_where(lambda properties: change(properties["periods"][0]))


PROBLEM = {"title": "Unexpected Problem", "status": 500}
FAILURES: dict[str, Callable[[FakeNWS], None]] = {
    "points 500": lambda nws: nws.answer(POINTS_URL, 500, PROBLEM),
    "points 503": lambda nws: nws.answer(POINTS_URL, 503, PROBLEM),
    "points 301": lambda nws: nws.answer(POINTS_URL, 301, headers={"location": POINTS_URL}),
    "points 400": lambda nws: nws.answer(POINTS_URL, 400, PROBLEM),
    "points not JSON": lambda nws: nws.answer(POINTS_URL, content=b"<html></html>"),
    "points without properties": lambda nws: nws.answer(POINTS_URL, body={"type": "Feature"}),
    "points as a list": lambda nws: nws.answer(POINTS_URL, body=[]),
    "points connection refused": lambda nws: nws.fail(POINTS_URL, httpx2.ConnectError("refused")),
    "points timeout": lambda nws: nws.fail(POINTS_URL, httpx2.ConnectTimeout("timed out")),
    "forecast URL on another host": points_naming("https://example.org/gridpoints/TOP/32,81"),
    "forecast URL on a lookalike host": points_naming("https://api.weather.gov.example.org/f"),
    "forecast URL over http": points_naming("http://api.weather.gov/gridpoints/TOP/32,81"),
    "forecast URL not a string": points_naming(42),
    # httpx2 refuses these URLs (InvalidURL) before sending anything.
    "forecast URL with a control character": points_naming(
        "https://api.weather.gov/gridpoints/TOP/32,81/fore\x01cast"
    ),
    "forecast URL too long to send": points_naming(f"https://api.weather.gov/{'a' * 70000}"),
    "forecast 500": lambda nws: nws.answer(FORECAST_URL, 500, PROBLEM),
    "forecast 404": lambda nws: nws.answer(FORECAST_URL, 404, PROBLEM),
    "forecast not JSON": lambda nws: nws.answer(FORECAST_URL, content=b"{"),
    "forecast read timeout": lambda nws: nws.fail(FORECAST_URL, httpx2.ReadTimeout("slow")),
    "forecast without updateTime": forecast_where(lambda p: p.pop("updateTime")),
    "forecast updateTime not a date-time": forecast_where(lambda p: p.update(updateTime="today")),
    "forecast without periods": forecast_where(lambda p: p.pop("periods")),
    "forecast periods not a list": forecast_where(lambda p: p.update(periods={})),
    "period not an object": forecast_where(lambda p: p["periods"].append("Tonight")),
    "period without a name": first_period(lambda period: period.pop("name")),
    "period number 0": first_period(lambda period: period.update(number=0)),
    "period number 1.5": first_period(lambda period: period.update(number=1.5)),
    "period startTime without offset": first_period(
        lambda period: period.update(startTime="2026-12-08T00:00:00")
    ),
    "period endTime month 13": first_period(
        lambda period: period.update(endTime="2026-13-08T06:00:00-06:00")
    ),
    "period isDaytime a string": first_period(lambda period: period.update(isDaytime="false")),
    "period temperature a quantity": first_period(
        lambda period: period.update(temperature={"unitCode": "wmoUnit:degF", "value": 23})
    ),
    "period temperature NaN": first_period(lambda period: period.update(temperature=float("nan"))),
    "period temperature true": first_period(lambda period: period.update(temperature=True)),
    "period temperatureUnit K": first_period(lambda period: period.update(temperatureUnit="K")),
    "period shortForecast null": first_period(lambda period: period.update(shortForecast=None)),
}


@pytest.mark.parametrize("failure", FAILURES.values(), ids=FAILURES.keys())
def test_answers_502_when_nws_fails(
    client: TestClient, nws: FakeNWS, failure: Callable[[FakeNWS], None]
) -> None:
    failure(nws)
    response = get_forecast(client, EXAMPLE)
    assert response.status_code == 502
    assert media_type(response) == "application/problem+json"
    assert response.json()["title"] == "Bad Gateway"
    assert set(nws.urls()) <= {POINTS_URL, FORECAST_URL}


def test_a_repeat_request_is_answered_from_the_cache(client: TestClient, nws: FakeNWS) -> None:
    first = get_forecast(client, EXAMPLE)
    second = get_forecast(client, EXAMPLE)
    assert second.json() == first.json()
    assert nws.urls() == [POINTS_URL, FORECAST_URL]


def test_each_nws_answer_is_kept_for_its_own_lifetime(
    client: TestClient, nws: FakeNWS, clock: Clock
) -> None:
    # /points: s-maxage=86400 (max-age=29559 is for private caches); the forecast: 3600.
    expected = [POINTS_URL, FORECAST_URL]
    for now, asked in [
        (0, []),
        (3599, []),
        (3600, [FORECAST_URL]),
        (30000, [FORECAST_URL]),
        (86399, [FORECAST_URL]),
        (86400, [POINTS_URL]),
    ]:
        clock.now = now
        expected += asked
        assert get_forecast(client, EXAMPLE).status_code == 200
        assert nws.urls() == expected, now


def test_the_age_nws_reports_counts_against_the_lifetime(
    client: TestClient, nws: FakeNWS, clock: Clock
) -> None:
    forecast = recorded("nws-forecast.json")
    nws.answer(FORECAST_URL, body=forecast, cache=FORECAST_CACHE, headers={"age": "3000"})
    get_forecast(client, EXAMPLE)
    clock.now = 599
    get_forecast(client, EXAMPLE)
    clock.now = 600
    get_forecast(client, EXAMPLE)
    assert nws.urls() == [POINTS_URL, FORECAST_URL, FORECAST_URL]


def test_a_lifetime_too_large_to_represent_counts_as_2_to_the_31_seconds(
    client: TestClient, nws: FakeNWS, clock: Clock
) -> None:
    # RFC 9111 section 1.2.2. Uncapped, this lifetime overflows the cache's float clock: a 500.
    forever = f"max-age={'9' * 400}"
    nws.answer(POINTS_URL, body=recorded("nws-points.json"), cache=forever)
    nws.answer(FORECAST_URL, body=recorded("nws-forecast.json"), cache=forever)
    for now in [0, 2**31 - 1, 2**31]:
        clock.now = now
        assert get_forecast(client, EXAMPLE).status_code == 200
    assert nws.urls() == [POINTS_URL, FORECAST_URL, POINTS_URL, FORECAST_URL]


def test_an_answer_nws_marks_no_store_is_asked_for_again(client: TestClient, nws: FakeNWS) -> None:
    nws.answer(FORECAST_URL, body=recorded("nws-forecast.json"), cache="no-store")
    get_forecast(client, EXAMPLE)
    get_forecast(client, EXAMPLE)
    assert nws.urls() == [POINTS_URL, FORECAST_URL, FORECAST_URL]


def test_failures_are_not_cached(client: TestClient, nws: FakeNWS) -> None:
    nws.answer(FORECAST_URL, 503, PROBLEM, cache="public, max-age=3600")
    assert get_forecast(client, EXAMPLE).status_code == 502
    nws.answer(FORECAST_URL, body=recorded("nws-forecast.json"), cache=FORECAST_CACHE)
    assert get_forecast(client, EXAMPLE).status_code == 200
    assert nws.urls() == [POINTS_URL, FORECAST_URL, FORECAST_URL]


def test_a_point_without_a_forecast_is_asked_for_again(client: TestClient, nws: FakeNWS) -> None:
    for _ in range(2):
        assert get_forecast(client, "latitude=51.5074&longitude=-0.1278").status_code == 404
    assert nws.urls() == [OUTSIDE_URL, OUTSIDE_URL]
