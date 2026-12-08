"""The definition of "match" in openapi_contract.py, tested on a small document of its own. The same
file is in services/weather-proxy/tests and services/catalog/tests."""

import copy
from collections.abc import Callable
from typing import Any

import pytest
from openapi_contract import Unsupported, check_response, contract_view, differences

CONTRACT: dict[str, Any] = {
    "openapi": "3.1.0",
    "info": {"title": "example", "version": "1.0.0", "description": "Not compared."},
    "paths": {
        "/things/{id}": {
            "get": {
                "operationId": "getThing",
                "summary": "Not compared.",
                "parameters": [
                    {"name": "id", "in": "path", "required": True, "schema": {"type": "string"}},
                    {"name": "limit", "in": "query", "schema": {"type": "integer", "minimum": 1}},
                ],
                "responses": {
                    "200": {
                        "description": "Not compared.",
                        "content": {
                            "application/json": {"schema": {"$ref": "#/components/schemas/Thing"}}
                        },
                    },
                    "404": {
                        "description": "Not compared.",
                        "content": {
                            "application/problem+json": {
                                "schema": {"$ref": "#/components/schemas/Problem"}
                            }
                        },
                    },
                },
            },
            "put": {
                "operationId": "putThing",
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {"schema": {"$ref": "#/components/schemas/Thing"}}
                    },
                },
                "responses": {"204": {"description": "Not compared."}},
            },
        }
    },
    "components": {
        "schemas": {
            "Thing": {
                "type": "object",
                "additionalProperties": False,
                "required": ["id", "size"],
                "properties": {
                    "id": {"type": "string", "pattern": "^[a-z]+$"},
                    "size": {"oneOf": [{"type": "number", "minimum": 0}, {"type": "null"}]},
                },
            },
            "Problem": {
                "type": "object",
                "required": ["title", "status"],
                "properties": {"title": {"type": "string"}, "status": {"type": "integer"}},
            },
        }
    },
}

GET = CONTRACT["paths"]["/things/{id}"]["get"]
PUT = CONTRACT["paths"]["/things/{id}"]["put"]
THING = CONTRACT["components"]["schemas"]["Thing"]


def changed(change: Callable[[dict[str, Any]], object]) -> list[str]:
    """The differences found between CONTRACT and a copy of it with one change made."""
    generated = copy.deepcopy(CONTRACT)
    change(generated)
    return differences(contract_view(generated), contract_view(CONTRACT))


def get(document: dict[str, Any]) -> dict[str, Any]:
    operation: dict[str, Any] = document["paths"]["/things/{id}"]["get"]
    return operation


def schemas(document: dict[str, Any]) -> dict[str, Any]:
    found: dict[str, Any] = document["components"]["schemas"]
    return found


def test_a_document_matches_itself() -> None:
    assert differences(contract_view(CONTRACT), contract_view(CONTRACT)) == []


def test_an_inline_schema_matches_the_ref_it_replaces() -> None:
    def inline(document: dict[str, Any]) -> None:
        content = get(document)["responses"]["200"]["content"]["application/json"]
        content["schema"] = copy.deepcopy(THING)

    assert changed(inline) == []


def test_title_description_and_examples_are_ignored_in_schemas() -> None:
    def annotate(document: dict[str, Any]) -> None:
        thing = schemas(document)["Thing"]
        thing.update(title="Thing", description="A thing.", examples=[{"id": "a", "size": 1}])
        thing["properties"]["id"]["title"] = "Id"
        thing["properties"]["size"]["oneOf"][0]["description"] = "In metres."
        get(document)["parameters"][1]["schema"]["title"] = "Limit"

    assert changed(annotate) == []


def test_numbers_compare_by_value() -> None:
    assert changed(lambda d: get(d)["parameters"][1]["schema"].update(minimum=1.0)) == []


def test_optional_means_required_false() -> None:
    assert changed(lambda d: get(d)["parameters"][1].update(required=False)) == []


OPERATION = "/operations/GET /things/{id}"

DIFFERENCES: list[tuple[str, Callable[[dict[str, Any]], object], str]] = [
    ("openapi version", lambda d: d.update(openapi="3.0.3"), "/openapi"),
    ("info version", lambda d: d["info"].update(version="1.0.1"), "/info/version"),
    ("info title", lambda d: d["info"].update(title="other"), "/info/title"),
    (
        "path",
        lambda d: d.update(paths={"/thing/{id}": d["paths"]["/things/{id}"]}),
        "/operations/GET /thing/{id}",
    ),
    ("method", lambda d: d["paths"]["/things/{id}"].pop("put"), "/operations/PUT /things/{id}"),
    ("operationId", lambda d: get(d).update(operationId="fetchThing"), f"{OPERATION}/operationId"),
    (
        "parameter bound",
        lambda d: get(d)["parameters"][1]["schema"].update(minimum=0),
        f"{OPERATION}/parameters/query limit/schema/minimum",
    ),
    (
        "parameter required",
        lambda d: get(d)["parameters"][1].update(required=True),
        f"{OPERATION}/parameters/query limit/required",
    ),
    (
        "parameter name",
        lambda d: get(d)["parameters"][1].update(name="max"),
        f"{OPERATION}/parameters/query max",
    ),
    (
        "parameter location",
        lambda d: get(d)["parameters"][1].update({"in": "header"}),
        f"{OPERATION}/parameters/header limit",
    ),
    (
        "extra status code",
        lambda d: get(d)["responses"].update({"422": {"description": "Validation Error"}}),
        f"{OPERATION}/responses/422",
    ),
    ("missing status code", lambda d: get(d)["responses"].pop("404"), f"{OPERATION}/responses/404"),
    (
        "media type",
        lambda d: get(d)["responses"]["404"].update(
            content={"application/json": get(d)["responses"]["404"]["content"].popitem()[1]}
        ),
        f"{OPERATION}/responses/404/application/json",
    ),
    (
        "missing property",
        lambda d: schemas(d)["Thing"]["properties"].pop("size"),
        f"{OPERATION}/responses/200/application/json/properties/size",
    ),
    (
        "a property named title",
        lambda d: schemas(d)["Problem"]["properties"].pop("title"),
        f"{OPERATION}/responses/404/application/problem+json/properties/title",
    ),
    (
        "extra keyword",
        lambda d: schemas(d)["Thing"]["properties"]["id"].update(format="uuid"),
        f"{OPERATION}/responses/200/application/json/properties/id/format",
    ),
    (
        "pattern",
        lambda d: schemas(d)["Thing"]["properties"]["id"].update(pattern="^[a-z0-9]+$"),
        f"{OPERATION}/responses/200/application/json/properties/id/pattern",
    ),
    (
        "list order",
        lambda d: schemas(d)["Thing"].update(required=["size", "id"]),
        f"{OPERATION}/responses/200/application/json/required/0",
    ),
    (
        "anyOf for oneOf",
        lambda d: schemas(d)["Thing"]["properties"].update(
            size={"anyOf": THING["properties"]["size"]["oneOf"]}
        ),
        f"{OPERATION}/responses/200/application/json/properties/size/anyOf",
    ),
    (
        "true is not 1",
        lambda d: get(d)["parameters"][0].update(required=1),
        f"{OPERATION}/parameters/path id/required",
    ),
    (
        "request body required",
        lambda d: d["paths"]["/things/{id}"]["put"]["requestBody"].update(required=False),
        "/operations/PUT /things/{id}/requestBody/required",
    ),
    (
        "request body schema",
        lambda d: d["paths"]["/things/{id}"]["put"]["requestBody"]["content"].update(
            {"application/json": {"schema": {"type": "object"}}}
        ),
        "/operations/PUT /things/{id}/requestBody/content/application/json",
    ),
]


@pytest.mark.parametrize(
    ("change", "where"), [(c, w) for _, c, w in DIFFERENCES], ids=[n for n, _, _ in DIFFERENCES]
)
def test_each_kind_of_difference_is_found(
    change: Callable[[dict[str, Any]], object], where: str
) -> None:
    found = changed(change)
    assert any(line.startswith(where) for line in found), found


UNSUPPORTED: list[tuple[str, Callable[[dict[str, Any]], object]]] = [
    (
        "$ref outside the document",
        lambda d: get(d)["responses"]["200"]["content"]["application/json"].update(
            schema={"$ref": "other.yaml#/Thing"}
        ),
    ),
    (
        "$ref beside another keyword",
        lambda d: get(d)["responses"]["200"]["content"]["application/json"]["schema"].update(
            minProperties=1
        ),
    ),
    (
        "recursive schema",
        lambda d: schemas(d)["Thing"]["properties"].update(
            parent={"$ref": "#/components/schemas/Thing"}
        ),
    ),
    (
        "parameter by content",
        lambda d: get(d)["parameters"].append(
            {"name": "q", "in": "query", "content": {"application/json": {"schema": {}}}}
        ),
    ),
]


@pytest.mark.parametrize("change", [c for _, c in UNSUPPORTED], ids=[n for n, _ in UNSUPPORTED])
def test_shapes_it_does_not_compare_fail_loudly(change: Callable[[dict[str, Any]], object]) -> None:
    document = copy.deepcopy(CONTRACT)
    change(document)
    with pytest.raises(Unsupported):
        contract_view(document)


PROBLEM = {"title": "Not Found", "status": 404}


def test_check_response_accepts_a_body_the_contract_allows() -> None:
    check_response(CONTRACT, "/things/{id}", "get", 200, "application/json", {"id": "a", "size": 1})
    check_response(CONTRACT, "/things/{id}", "get", 404, "application/problem+json", PROBLEM)


@pytest.mark.parametrize(
    ("status", "media_type", "body"),
    [
        (200, "application/json", {"id": "a", "size": 1, "colour": "red"}),
        (200, "application/json", {"id": "A", "size": 1}),
        (200, "application/json", {"id": "a"}),
        (201, "application/json", {"id": "a", "size": 1}),
        (404, "application/json", PROBLEM),
    ],
    ids=["extra property", "pattern", "missing property", "unlisted status", "unlisted media"],
)
def test_check_response_rejects_what_the_contract_does_not_allow(
    status: int, media_type: str, body: Any
) -> None:
    with pytest.raises(AssertionError):
        check_response(CONTRACT, "/things/{id}", "get", status, media_type, body)
