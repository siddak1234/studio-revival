"""GET /categories: the Closet board's catalog, checked against openapi.yaml by get_categories."""

import json
from typing import Any

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from support import get_categories, media_type

from catalog.app import DATA, create_app

# What the Closet board draws (Closet.dc.html, renderVals): the tabs and their pieces as
# (name, short name), then the palette and the sizes every piece offers. The board shows a
# [PRICE] placeholder, and prices are null until a store is picked (decision 21).
BOARD_CATEGORIES = [
    (
        "Dresses",
        [
            ("Wrap Dress", "Wrap"),
            ("Slip Dress", "Slip"),
            ("Shirt Dress", "Shirt"),
            ("Knit Dress", "Knit"),
        ],
    ),
    (
        "Tops",
        [
            ("Crew Tee", "Tee"),
            ("Tank Top", "Tank"),
            ("Poplin Blouse", "Blouse"),
            ("Knit Top", "Knit"),
        ],
    ),
    (
        "Bottoms",
        [
            ("Tailored Trouser", "Trouser"),
            ("Straight Jean", "Jean"),
            ("Pleated Short", "Short"),
            ("Midi Skirt", "Skirt"),
        ],
    ),
    (
        "Shoes",
        [
            ("Court Sneaker", "Sneaker"),
            ("Ankle Boot", "Boot"),
            ("Ballet Flat", "Flat"),
            ("Slide Sandal", "Sandal"),
        ],
    ),
]
BOARD_PALETTE = [
    ("Black", "#1c1c1e"),
    ("Navy", "#26385e"),
    ("Sage", "#7d9a76"),
    ("Clay", "#c8613c"),
    ("Bone", "#e4dccf"),
]
BOARD_SIZES = ["XS", "S", "M", "L", "XL"]


def data() -> Any:
    return json.loads(DATA.read_text(encoding="utf-8"))


def test_answers_the_catalog_data(client: TestClient) -> None:
    response = get_categories(client)
    assert response.status_code == 200
    assert media_type(response) == "application/json"
    assert response.json() == data()


def test_the_catalog_is_the_closet_boards(client: TestClient) -> None:
    categories = get_categories(client).json()["categories"]
    assert [
        (category["label"], [(item["name"], item["shortName"]) for item in category["items"]])
        for category in categories
    ] == BOARD_CATEGORIES
    for item in (item for category in categories for item in category["items"]):
        assert [(color["label"], color["hex"]) for color in item["colors"]] == BOARD_PALETTE
        assert [size["label"] for size in item["sizes"]] == BOARD_SIZES
        assert item["price"] is None


def first_item(catalog: dict[str, Any]) -> dict[str, Any]:
    item: dict[str, Any] = catalog["categories"][0]["items"][0]
    return item


def test_a_price_in_the_data_is_served() -> None:
    catalog = data()
    first_item(catalog)["price"] = {"amount": "98.00", "currency": "USD"}
    with TestClient(create_app(json.dumps(catalog).encode())) as client:
        served = get_categories(client).json()
    assert first_item(served)["price"] == {"amount": "98.00", "currency": "USD"}


BREAKS = {
    "price as a number": lambda item: item.update(price=98),
    "price amount with three decimals": lambda item: item.update(
        price={"amount": "98.000", "currency": "USD"}
    ),
    "price currency in lower case": lambda item: item.update(
        price={"amount": "98", "currency": "usd"}
    ),
    "no price": lambda item: item.pop("price"),
    "an id in upper case": lambda item: item.update(id="Wrap-Dress"),
    "a hex in upper case": lambda item: item["colors"][0].update(hex="#1C1C1E"),
    "no colors": lambda item: item.update(colors=[]),
    "no sizes": lambda item: item.update(sizes=[]),
    "a field the contract lacks": lambda item: item.update(sku="WD-1"),
    "a name that is not a string": lambda item: item.update(name=None),
}


@pytest.mark.parametrize("change", BREAKS.values(), ids=BREAKS.keys())
def test_data_that_breaks_the_contract_stops_the_service(change: Any) -> None:
    catalog = data()
    change(first_item(catalog))
    with pytest.raises(ValidationError):
        create_app(json.dumps(catalog).encode())
