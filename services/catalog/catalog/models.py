"""The shapes in openapi.yaml. FastAPI generates the service's OpenAPI from these, and
tests/test_contract.py checks that it matches the file."""

from typing import Annotated, Any

from pydantic import BaseModel, ConfigDict, Field

Id = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9-]*$")]


def _one_of(schema: dict[str, Any]) -> None:
    """The contract writes "a Price or null" with oneOf, where pydantic writes anyOf."""
    schema["oneOf"] = schema.pop("anyOf")


class _Shape(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Price(_Shape):
    amount: Annotated[str, Field(pattern=r"^[0-9]+(\.[0-9]{1,2})?$")]
    currency: Annotated[str, Field(pattern=r"^[A-Z]{3}$")]


class Color(_Shape):
    id: Id
    label: str
    hex: Annotated[str, Field(pattern=r"^#[0-9a-f]{6}$")]


class Size(_Shape):
    id: Id
    label: str


class Item(_Shape):
    id: Id
    name: str
    shortName: str
    # Null until a store is picked (decision 21).
    price: Annotated[Price | None, Field(json_schema_extra=_one_of)]
    colors: Annotated[list[Color], Field(min_length=1)]
    sizes: Annotated[list[Size], Field(min_length=1)]


class Category(_Shape):
    id: Id
    label: str
    items: list[Item]


class Catalog(_Shape):
    categories: list[Category]
