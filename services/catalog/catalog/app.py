"""GET /categories, as openapi.yaml specifies. Run it with `uvicorn catalog.app:app`."""

from pathlib import Path

from fastapi import FastAPI

from catalog.models import Catalog

# openapi.yaml's info.title and info.version.
TITLE = "catalog"
VERSION = "1.0.0"
# The Closet board's catalog, a copy of tooling/preview/mock/fixtures/catalog.json (README.md).
DATA = Path(__file__).with_name("catalog.json")


def create_app(data: bytes | None = None) -> FastAPI:
    """The service, serving DATA or the catalog given. The catalog is checked against the
    contract's shapes here, so one that breaks the contract stops the service from starting."""
    catalog = Catalog.model_validate_json(DATA.read_bytes() if data is None else data)
    # The file is the contract (decision 10), so the generated OpenAPI and its pages are not served.
    app = FastAPI(title=TITLE, version=VERSION, openapi_url=None, docs_url=None, redoc_url=None)

    @app.get("/categories", operation_id="listCategories", response_model=Catalog)
    async def list_categories() -> Catalog:
        return catalog

    return app


app = create_app()
