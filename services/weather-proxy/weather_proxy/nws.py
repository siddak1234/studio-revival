"""The calls to the US National Weather Service: GET /points/{latitude},{longitude}, then the
forecast URL that answer names (docs/research BAK-08), each answer cached by cache.py.
"""

from collections.abc import Callable
from typing import Any

import httpx2
from pydantic import ValidationError

from weather_proxy.cache import FreshnessCache
from weather_proxy.models import Forecast, ForecastPeriod

BASE_URL = "https://api.weather.gov"
# NWS requires a User-Agent that identifies the application (BAK-03). This one names the project.
HEADERS = {"User-Agent": "studio-revival-weather-proxy", "Accept": "application/geo+json"}


class NoForecast(Exception):
    """NWS has no forecast for the point: openapi.yaml's 404."""


class NWSFailed(Exception):
    """NWS did not answer, answered with an error, or answered with something that is not a
    forecast: openapi.yaml's 502."""


def point(latitude: float, longitude: float) -> str:
    """The point as /points takes it. NWS keeps 4 decimal places and answers a point with more
    with a 301 redirect to the rounded one, so the point is rounded here."""
    return f"{_four_places(latitude)},{_four_places(longitude)}"


def _four_places(value: float) -> str:
    text = f"{value:.4f}"
    return "0.0000" if text == "-0.0000" else text


class NWS:
    def __init__(
        self, client: httpx2.AsyncClient, clock: Callable[[], float], max_entries: int
    ) -> None:
        self._client = client
        self._forecast_urls = FreshnessCache[str](max_entries, clock)
        self._forecasts = FreshnessCache[Forecast](max_entries, clock)

    async def forecast(self, latitude: float, longitude: float) -> Forecast:
        where = point(latitude, longitude)
        url = await self._forecast_url(where)
        return await self._forecast(url)

    async def _forecast_url(self, where: str) -> str:
        points_url = f"{BASE_URL}/points/{where}"
        cached = self._forecast_urls.get(points_url)
        if cached is not None:
            return cached
        response = await self._get(points_url)
        if response.status_code == 404:
            raise NoForecast(f"NWS has no forecast for {where}")
        url = _properties(response).get("forecast")
        if url is None:
            raise NoForecast(f"NWS has no forecast for {where}")
        if not isinstance(url, str) or not url.startswith(f"{BASE_URL}/"):
            raise NWSFailed("NWS named a forecast URL outside api.weather.gov")
        self._forecast_urls.put(points_url, url, response.headers)
        return url

    async def _forecast(self, url: str) -> Forecast:
        cached = self._forecasts.get(url)
        if cached is not None:
            return cached
        response = await self._get(url)
        properties = _properties(response)
        periods = properties.get("periods")
        try:
            forecast = Forecast.model_validate(
                {
                    "updateTime": properties.get("updateTime"),
                    "periods": [_pick(p) for p in periods] if isinstance(periods, list) else None,
                }
            )
        except ValidationError as error:
            raise NWSFailed(
                "NWS answered with a forecast that does not fit openapi.yaml's Forecast"
            ) from error
        self._forecasts.put(url, forecast, response.headers)
        return forecast

    async def _get(self, url: str) -> httpx2.Response:
        try:
            return await self._client.get(url, headers=HEADERS)
        except (httpx2.HTTPError, httpx2.InvalidURL) as error:
            raise NWSFailed(f"NWS did not answer ({type(error).__name__})") from error


def _properties(response: httpx2.Response) -> dict[str, Any]:
    """The properties object of a 200 GeoJSON answer."""
    if response.status_code != 200:
        raise NWSFailed(f"NWS answered HTTP {response.status_code}")
    try:
        body = response.json()
    except ValueError as error:
        raise NWSFailed("NWS answered with a body that is not JSON") from error
    properties = body.get("properties") if isinstance(body, dict) else None
    if not isinstance(properties, dict):
        raise NWSFailed("NWS answered without a properties object")
    return properties


def _pick(period: Any) -> Any:
    """One NWS period cut to openapi.yaml's fields; anything else is left for validation to reject."""
    if not isinstance(period, dict):
        return period
    return {name: period[name] for name in ForecastPeriod.model_fields if name in period}
