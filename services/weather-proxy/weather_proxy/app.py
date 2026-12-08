"""GET /forecast, as openapi.yaml specifies. Run it with `uvicorn weather_proxy.app:app`."""

import time
from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager
from http import HTTPStatus
from typing import Annotated, Any

import httpx2
from fastapi import FastAPI, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response

from weather_proxy.models import PROBLEM_SCHEMA, Forecast, Problem
from weather_proxy.nws import NWS, NoForecast, NWSFailed

# openapi.yaml's info.title and info.version.
TITLE = "weather-proxy"
VERSION = "1.0.0"
# Entries per cache. A mirror needs one point and one forecast; README.md lists the cap as a choice.
MAX_ENTRIES = 128


class _App(FastAPI):
    """FastAPI without the 422 response, and its two schemas, that it documents for an operation
    with parameters. This service answers a validation error with openapi.yaml's 400 instead (see
    create_app), and FastAPI 0.165.2 has no setting that stops it documenting the 422."""

    def openapi(self) -> dict[str, Any]:
        # FastAPI keeps the document it generates and returns it again, so this also runs on a
        # document it has already cleaned: pop with a default leaves that one as it is.
        document = super().openapi()
        for item in document["paths"].values():
            for operation in item.values():
                operation["responses"].pop("422", None)
        for name in ("HTTPValidationError", "ValidationError"):
            document["components"]["schemas"].pop(name, None)
        return document


def problem(status: int, detail: str) -> JSONResponse:
    """An RFC 9457 problem document. It has no type, so its title is the status's phrase (4.2.1)."""
    body: Problem = {"title": HTTPStatus(status).phrase, "status": status, "detail": detail}
    return JSONResponse(body, status_code=status, media_type="application/problem+json")


def create_app(
    *,
    transport: httpx2.AsyncBaseTransport | None = None,
    clock: Callable[[], float] = time.monotonic,
    max_entries: int = MAX_ENTRIES,
) -> FastAPI:
    """The service. Tests pass a fake NWS as the transport, and a clock to move the cache's time."""

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        async with httpx2.AsyncClient(transport=transport) as client:
            app.state.nws = NWS(client, clock, max_entries)
            yield

    # The file is the contract (decision 10), so the generated OpenAPI and its pages are not served.
    app = _App(
        title=TITLE,
        version=VERSION,
        openapi_url=None,
        docs_url=None,
        redoc_url=None,
        lifespan=lifespan,
    )
    problems = {"application/problem+json": {"schema": PROBLEM_SCHEMA}}

    @app.exception_handler(RequestValidationError)
    async def bad_request(_: Request, error: RequestValidationError) -> JSONResponse:
        """openapi.yaml's 400, where FastAPI would answer 422: one "name: problem" per error."""
        return problem(400, "; ".join(f"{e['loc'][-1]}: {e['msg']}" for e in error.errors()))

    @app.get(
        "/forecast",
        operation_id="getForecast",
        response_model=Forecast,
        responses={status: {"content": problems} for status in (400, 404, 502)},
    )
    async def get_forecast(
        request: Request,
        latitude: Annotated[float, Query(ge=-90, le=90, allow_inf_nan=False)],
        longitude: Annotated[float, Query(ge=-180, le=180, allow_inf_nan=False)],
    ) -> Forecast | Response:
        nws: NWS = request.app.state.nws
        try:
            return await nws.forecast(latitude, longitude)
        except NoForecast as error:
            return problem(404, str(error))
        except NWSFailed as error:
            return problem(502, str(error))

    return app


app = create_app()
