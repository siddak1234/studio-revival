"""Decision 10: the hand-written openapi.yaml is the contract, and the OpenAPI the FastAPI service
generates must match it. This module says what "match" means and checks real responses against the
file. Both services' tests use it: each one's pyproject.toml puts services/testing on pytest's
pythonpath.

Two OpenAPI documents match when contract_view() gives the same result for both, as compared by
differences(). That is, they have:

- the same `openapi` version, `info.title` and `info.version`;
- the same operations: the same paths and methods, and for each operation
  - the same operationId;
  - the same parameters, by name and location (`in`), each with the same `required` (absent is
    false) and the same schema;
  - the same request body, if any, with the same `required` (absent is false), media types and
    schemas;
  - the same response status codes, each with the same media types and schemas.

Schemas are compared after every $ref is replaced by the schema it points to, and after the
annotations title, description and examples are dropped from every schema; nothing else is
ignored. Lists keep their order. Numbers compare by value (1 matches 1.0, but true does not match
1). Nothing else in the documents is part of a match: for example summaries and descriptions,
response headers, components by name, servers, tags and security.

A shape this module does not handle fails loudly rather than being skipped: a $ref outside the
document, a $ref with other keywords beside it, a recursive schema, or a parameter given by
`content` instead of `schema`.
"""

from pathlib import Path
from typing import Any

import yaml
from jsonschema import Draft202012Validator

ANNOTATIONS = frozenset({"title", "description", "examples"})
METHODS = ("get", "put", "post", "delete", "options", "head", "patch", "trace")
# JSON Schema 2020-12 keywords whose values are schemas, lists of schemas, or maps to schemas.
ONE_SCHEMA = frozenset(
    {
        "additionalProperties",
        "contains",
        "contentSchema",
        "else",
        "if",
        "items",
        "not",
        "propertyNames",
        "then",
        "unevaluatedItems",
        "unevaluatedProperties",
    }
)
SCHEMA_LIST = frozenset({"allOf", "anyOf", "oneOf", "prefixItems"})
SCHEMA_MAP = frozenset({"$defs", "dependentSchemas", "patternProperties", "properties"})


class Unsupported(Exception):
    """A document uses a shape this module does not compare."""


def load(path: Path) -> dict[str, Any]:
    document = yaml.safe_load(path.read_text(encoding="utf-8"))
    if not isinstance(document, dict):
        raise TypeError(f"{path} is not a YAML mapping")
    return document


def contract_view(document: dict[str, Any]) -> dict[str, Any]:
    """The parts of an OpenAPI document that make up the contract, with $refs resolved."""
    resolve = _Resolver(document)
    operations: dict[str, Any] = {}
    for path, item in document.get("paths", {}).items():
        item = resolve.reference(item)
        shared = item.get("parameters", [])
        for method in METHODS:
            if method not in item:
                continue
            operation = item[method]
            parameters: dict[str, Any] = {}
            for parameter in [*shared, *operation.get("parameters", [])]:
                parameter = resolve.reference(parameter)
                if "schema" not in parameter:
                    raise Unsupported(
                        f"{method} {path}: parameter {parameter['name']} has no schema"
                    )
                parameters[f"{parameter['in']} {parameter['name']}"] = {
                    "required": parameter.get("required", False),
                    "schema": resolve.schema(parameter["schema"]),
                }
            view: dict[str, Any] = {
                "operationId": operation.get("operationId"),
                "parameters": parameters,
                "responses": {
                    str(status): resolve.content(resolve.reference(response))
                    for status, response in operation.get("responses", {}).items()
                },
            }
            if "requestBody" in operation:
                body = resolve.reference(operation["requestBody"])
                view["requestBody"] = {
                    "required": body.get("required", False),
                    "content": resolve.content(body),
                }
            operations[f"{method.upper()} {path}"] = view
    info = document.get("info", {})
    return {
        "openapi": document.get("openapi"),
        "info": {"title": info.get("title"), "version": info.get("version")},
        "operations": operations,
    }


def differences(generated: Any, contract: Any, at: str = "") -> list[str]:
    """Where two contract views differ, one line per difference; empty when they match."""
    if isinstance(generated, dict) and isinstance(contract, dict):
        found: list[str] = []
        for key in sorted(generated.keys() | contract.keys(), key=str):
            where = f"{at}/{key}"
            if key not in contract:
                found.append(f"{where}: only in the generated document")
            elif key not in generated:
                found.append(f"{where}: only in the contract")
            else:
                found += differences(generated[key], contract[key], where)
        return found
    if isinstance(generated, list) and isinstance(contract, list):
        if len(generated) != len(contract):
            return [f"{at}: {len(generated)} items generated, {len(contract)} in the contract"]
        return [
            line
            for index, (g, c) in enumerate(zip(generated, contract, strict=True))
            for line in differences(g, c, f"{at}/{index}")
        ]
    if _same(generated, contract):
        return []
    return [f"{at}: generated {generated!r}, contract {contract!r}"]


def _same(a: Any, b: Any) -> bool:
    if isinstance(a, bool) or isinstance(b, bool):
        return type(a) is type(b) and a == b
    if isinstance(a, int | float) and isinstance(b, int | float):
        return a == b
    return type(a) is type(b) and bool(a == b)


class _Resolver:
    def __init__(self, document: dict[str, Any]) -> None:
        self._document = document

    def pointer(self, ref: str) -> Any:
        if not ref.startswith("#/"):
            raise Unsupported(f"$ref outside the document: {ref}")
        target: Any = self._document
        for token in ref[2:].split("/"):
            target = target[token.replace("~1", "/").replace("~0", "~")]
        return target

    def reference(self, value: Any) -> Any:
        """An OpenAPI Reference Object replaced by what it points to."""
        seen: list[str] = []
        while isinstance(value, dict) and "$ref" in value:
            if value["$ref"] in seen:
                raise Unsupported(f"recursive $ref {value['$ref']}")
            seen.append(value["$ref"])
            value = self.pointer(value["$ref"])
        return value

    def content(self, holder: dict[str, Any]) -> dict[str, Any]:
        return {
            media: self.schema(entry.get("schema", {}))
            for media, entry in holder.get("content", {}).items()
        }

    def schema(self, schema: Any, refs: tuple[str, ...] = ()) -> Any:
        if isinstance(schema, bool):
            return schema
        if not isinstance(schema, dict):
            raise Unsupported(f"not a schema: {schema!r}")
        kept = {key: value for key, value in schema.items() if key not in ANNOTATIONS}
        if "$ref" in kept:
            ref = kept.pop("$ref")
            if kept:
                raise Unsupported(f"$ref {ref} with other keywords: {sorted(kept)}")
            if ref in refs:
                raise Unsupported(f"recursive schema at {ref}")
            return self.schema(self.pointer(ref), (*refs, ref))
        view: dict[str, Any] = {}
        for key, value in kept.items():
            if key in ONE_SCHEMA:
                view[key] = self.schema(value, refs)
            elif key in SCHEMA_LIST:
                view[key] = [self.schema(item, refs) for item in value]
            elif key in SCHEMA_MAP:
                view[key] = {name: self.schema(item, refs) for name, item in value.items()}
            else:
                view[key] = value
        return view


def check_response(
    document: dict[str, Any], path: str, method: str, status: int, media_type: str, body: Any
) -> None:
    """Fails unless the contract lists this status and media type for the operation and the body
    is valid against its schema: JSON Schema 2020-12, with formats asserted."""
    operation = f"{method.upper()} {path}"
    responses = document["paths"][path][method]["responses"]
    if str(status) not in responses:
        raise AssertionError(f"{operation}: {status} is not in the contract")
    content = responses[str(status)].get("content", {})
    if media_type not in content:
        raise AssertionError(f"{operation} {status}: {media_type} is not in the contract")
    # The schema's $refs point into the document's components, so they go along with it.
    schema = {**content[media_type]["schema"], "components": document.get("components", {})}
    errors = sorted(validator_for(schema).iter_errors(body), key=lambda e: e.json_path)
    if errors:
        raise AssertionError([f"{e.json_path}: {e.message}" for e in errors])


def validator_for(schema: dict[str, Any]) -> Draft202012Validator:
    Draft202012Validator.check_schema(schema)
    return Draft202012Validator(schema, format_checker=Draft202012Validator.FORMAT_CHECKER)
