"""Fixtures: the fake NWS with the recorded answers, the clock, and the service wired to both."""

from collections.abc import Iterator

import httpx2
import pytest
from fastapi.testclient import TestClient
from support import (
    FORECAST_CACHE,
    FORECAST_URL,
    OUTSIDE_CACHE,
    OUTSIDE_URL,
    POINTS_CACHE,
    POINTS_URL,
    Clock,
    FakeNWS,
    recorded,
)

from weather_proxy.app import create_app


@pytest.fixture
def nws() -> FakeNWS:
    fake = FakeNWS()
    fake.answer(POINTS_URL, body=recorded("nws-points.json"), cache=POINTS_CACHE)
    fake.answer(FORECAST_URL, body=recorded("nws-forecast.json"), cache=FORECAST_CACHE)
    fake.answer(OUTSIDE_URL, 404, body=recorded("nws-points-outside.json"), cache=OUTSIDE_CACHE)
    return fake


@pytest.fixture
def clock() -> Clock:
    return Clock()


@pytest.fixture
def client(nws: FakeNWS, clock: Clock) -> Iterator[TestClient]:
    with TestClient(create_app(transport=httpx2.MockTransport(nws.handle), clock=clock)) as test:
        yield test
