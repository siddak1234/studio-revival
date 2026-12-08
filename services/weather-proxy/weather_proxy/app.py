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

# What FastAPI documents for every operation with validated parameters.
_FASTAPI_422 = {
    "description": "Validation Error",
    "content": {
        "application/json": {"schema": {"$ref": "#/components/schemas/HTTPValidationError"}}
    },
}


class _App(FastAPI):
    """FastAPI without the 422 response it documents for validated parameters. This service answers
    a validation error with openapi.yaml's 400 instead (_bad_request), and FastAPI 0.165.2 has no
    setting that stops it documenting the 422."""

    def openapi(self) -> dict[str, Any]:
        document = super().openapi()
        operations = [
            operation
            for item in document.get("paths", {}).values()
            for operation in item.values()
            if isinstance(operation, dict)
        ]
        for operation in operations:
            if operation.get("responses", {}).get("422") == _FASTAPI_422:
                del operation["responses"]["422"]
        components = document.get("components", {})
        schemas = components.get("schemas", {})
        if not any("422" in operation.get("responses", {}) for operation in operations):
            schemas.pop("HTTPValidationError", None)
            schemas.pop("ValidationError", None)
        if "schemas" in components and not schemas:
            del components["schemas"]
        if "components" in document and not components:
            del document["components"]
        return document


def problem(status: int, detail: str) -> JSONResponse:
    """An RFC 9457 problem document. It has no type, so its title is the status's phrase (4.2.1)."""
    body: Problem = {"title": HTTPStatus(status).phrase, "status": status, "detail": detail}
    return JSONResponse(body, status_code=status, media_type="application/problem+json")


async def _bad_request(_: Request, error: Exception) -> Response:
    """openapi.yaml's 400, where FastAPI would answer 422."""
    errors = error.errors() if isinstance(error, RequestValidationError) else []
    detail = "; ".join(f"{e['loc'][-1]}: {e['msg']}" for e in errors)
    return problem(400, detail or "Invalid request")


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
    app.add_exception_handler(RequestValidationError, _bad_request)
    problems = {"application/problem+json": {"schema": PROBLEM_SCHEMA}}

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
