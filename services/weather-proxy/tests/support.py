"""For the tests: a fake api.weather.gov (httpx2's MockTransport), a clock the tests move, and a
GET /forecast that checks every answer against openapi.yaml.

fixtures/ holds NWS answers recorded on 2026-12-08 with this service's User-Agent: /points for
NWS's documented example point 39.7456,-97.0892, the forecast that answer names, and /points for
51.5074,-0.1278, outside NWS coverage (a 404). The *_CACHE values are the Cache-Control NWS sent
with them. Biome re-indented the files; their content is as NWS sent it.
"""

import json
from collections.abc import Callable
from pathlib import Path
from typing import Any

import httpx2
from fastapi.testclient import TestClient
from openapi_contract import check_response, load

HERE = Path(__file__).parent
CONTRACT = load(HERE.parent / "openapi.yaml")

POINTS_URL = "https://api.weather.gov/points/39.7456,-97.0892"
FORECAST_URL = "https://api.weather.gov/gridpoints/TOP/32,81/forecast"
OUTSIDE_URL = "https://api.weather.gov/points/51.5074,-0.1278"
POINTS_CACHE = "public, max-age=29559, s-maxage=86400"
FORECAST_CACHE = "public, max-age=3600, s-maxage=3600"
OUTSIDE_CACHE = "private, max-age=86400"


def recorded(name: str) -> Any:
    return json.loads((HERE / "fixtures" / name).read_text(encoding="utf-8"))


class FakeNWS:
    """Answers by URL and records each request. A request to any other URL fails the test."""

    def __init__(self) -> None:
        self.answers: dict[str, Callable[[], httpx2.Response]] = {}
        self.requests: list[httpx2.Request] = []

    def answer(
        self,
        url: str,
        status: int = 200,
        body: Any = None,
        *,
        content: bytes | None = None,
        cache: str | None = None,
        headers: dict[str, str] | None = None,
    ) -> None:
        sent = {
            "content-type": "application/geo+json" if status < 400 else "application/problem+json"
        }
        if cache is not None:
            sent["cache-control"] = cache
        sent |= headers or {}
        data = json.dumps(body).encode() if content is None else content
        self.answers[url] = lambda: httpx2.Response(status, content=data, headers=sent)

    def fail(self, url: str, error: Exception) -> None:
        def raise_error() -> httpx2.Response:
            raise error

        self.answers[url] = raise_error

    def handle(self, request: httpx2.Request) -> httpx2.Response:
        self.requests.append(request)
        answer = self.answers.get(str(request.url))
        if answer is None:
            raise AssertionError(f"unexpected request to {request.url}")
        return answer()

    def urls(self) -> list[str]:
        return [str(request.url) for request in self.requests]


class Clock:
    def __init__(self) -> None:
        self.now = 0.0

    def __call__(self) -> float:
        return self.now


def media_type(response: httpx2.Response) -> str:
    return response.headers["content-type"].split(";")[0].strip()


def get_forecast(client: TestClient, query: str) -> httpx2.Response:
    """GET /forecast?{query}, failing unless the answer is one openapi.yaml allows."""
    response = client.get(f"/forecast?{query}")
    check_response(
        CONTRACT, "/forecast", "get", response.status_code, media_type(response), response.json()
    )
    return response
