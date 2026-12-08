"""For the tests: the contract, and a GET /categories that checks every answer against it."""

from pathlib import Path

import httpx2
from fastapi.testclient import TestClient
from openapi_contract import check_response, load

CONTRACT = load(Path(__file__).parent.parent / "openapi.yaml")


def media_type(response: httpx2.Response) -> str:
    return response.headers["content-type"].split(";")[0].strip()


def get_categories(client: TestClient) -> httpx2.Response:
    """GET /categories, failing unless the answer is one openapi.yaml allows."""
    response = client.get("/categories")
    check_response(
        CONTRACT, "/categories", "get", response.status_code, media_type(response), response.json()
    )
    return response
