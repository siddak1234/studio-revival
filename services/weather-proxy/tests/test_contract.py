"""Decision 10: the OpenAPI this service generates matches openapi.yaml, as openapi_contract.py
defines "match"."""

import copy

import pytest
from fastapi.testclient import TestClient
from openapi_contract import contract_view, differences, validator_for
from support import CONTRACT

from weather_proxy.app import create_app


def test_the_generated_openapi_matches_the_contract() -> None:
    generated = create_app().openapi()
    assert differences(contract_view(generated), contract_view(CONTRACT)) == []


def test_the_generated_openapi_documents_no_422() -> None:
    generated = create_app().openapi()
    assert "422" not in generated["paths"]["/forecast"]["get"]["responses"]
    assert "HTTPValidationError" not in generated["components"]["schemas"]
    assert "ValidationError" not in generated["components"]["schemas"]


def test_the_generated_openapi_can_be_asked_for_again() -> None:
    # FastAPI keeps the document and hands the same one back, so the 422 is removed again from it.
    app = create_app()
    first = copy.deepcopy(app.openapi())
    assert app.openapi() == first


def test_response_checks_assert_the_date_time_format() -> None:
    # jsonschema checks "date-time" only when rfc3339-validator is installed.
    validator = validator_for({"type": "string", "format": "date-time"})
    assert validator.is_valid("2026-12-08T06:26:08+00:00")
    assert not validator.is_valid("2026-12-08")


@pytest.mark.parametrize("path", ["/openapi.json", "/docs", "/redoc", "/docs/oauth2-redirect"])
def test_serves_no_generated_openapi_or_docs(path: str) -> None:
    with TestClient(create_app()) as client:
        assert client.get(path).status_code == 404
