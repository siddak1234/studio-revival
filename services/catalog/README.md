# catalog

The plan's "garment / inventory API (Python, FastAPI)" (p. 7): the catalog Closet shows. The contract is [openapi.yaml](openapi.yaml) (decision 10 in [docs/plan/README.md](../../docs/plan/README.md#decisions-for-the-owner)): `GET /categories` answers every category and its items, in display order, with the fields the Closet board draws.

The store behind the catalog, its prices and the order webhook wait for decision 21; until then every price is null, and the board shows a placeholder.

## Run

With [uv](https://docs.astral.sh/uv/), from this folder:

```sh
uv run --locked uvicorn catalog.app:app --port 8001
curl http://127.0.0.1:8001/categories
```

With Docker ("Services run locally via Docker", p. 18), from the repository root:

```sh
docker build -t studio-revival/catalog services/catalog
docker run --rm -p 127.0.0.1:8001:8000 studio-revival/catalog
```

The image has not been built yet: there was no Docker daemon where this was written. Its install (`uv sync --locked --no-dev`) and its start command were run outside Docker, and served the catalog.

## Test

```sh
pnpm --filter @studio/service-catalog test       # pytest (or: uv run --locked pytest)
pnpm --filter @studio/service-catalog typecheck  # mypy, strict
pnpm --filter @studio/service-catalog lint       # ruff check and ruff format --check
```

The root `pnpm test` and `pnpm typecheck` run the first two, so both need uv 0.11.32 on the PATH (see [Toolchain](../weather-proxy/README.md#toolchain)). The root `pnpm lint` runs Biome, which does not read Python, so ruff runs only through the command above.

- [tests/test_contract.py](tests/test_contract.py): the OpenAPI the service generates matches openapi.yaml.
- [tests/test_categories.py](tests/test_categories.py): the answer is checked against openapi.yaml with a JSON Schema 2020-12 validator; it is the catalog data, and that data is what the Closet board draws; data that breaks the contract stops the service from starting.
- [../testing/test_toolchain.py](../testing/test_toolchain.py): the uv and Python that local runs require are the ones the Dockerfile pins.

The toolchain, the stack, the dependencies and their reasons, what "matches" means, and the choices both services share are in [weather-proxy's README](../weather-proxy/README.md#both-services).

## Choices

- **The data is a copy.** [catalog/catalog.json](catalog/catalog.json) is a byte-for-byte copy of `tooling/preview/mock/fixtures/catalog.json`, the Closet board's catalog the mock services serve. Until one place is chosen for both, a change to one needs the same change to the other.
- **Ids come from that file.** The board shows no ids; the file's (`dresses`, `wrap-dress`, `black`, `xs` and so on) are kept as they are.
- **The data is checked when the service starts**, against the contract's shapes ([catalog/models.py](catalog/models.py)), so a catalog that breaks the contract stops the service rather than being served.
- **The answer is the data as it is**: no paging, filtering or caching headers, none of which the contract has.
