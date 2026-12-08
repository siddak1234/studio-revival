"""Decision 10: the OpenAPI this service generates matches openapi.yaml, as openapi_contract.py
defines "match"."""

import pytest
from fastapi.testclient import TestClient
from openapi_contract import contract_view, differences
from support import CONTRACT

from catalog.app import create_app


def test_the_generated_openapi_matches_the_contract() -> None:
    generated = create_app().openapi()
    assert differences(contract_view(generated), contract_view(CONTRACT)) == []


@pytest.mark.parametrize("path", ["/openapi.json", "/docs", "/redoc", "/docs/oauth2-redirect"])
def test_serves_no_generated_openapi_or_docs(path: str) -> None:
    with TestClient(create_app()) as client:
        assert client.get(path).status_code == 404
