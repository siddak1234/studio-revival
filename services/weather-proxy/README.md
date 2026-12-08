# weather-proxy

The plan's weather service: "caches + normalizes NWS" (p. 7), so that the weather app uses "the US National Weather Service API (api.weather.gov) ... behind our weather-proxy service so we cache and normalize it" (p. 14). Python and FastAPI, as the plan's stack says for backend services (p. 10).

The contract is [openapi.yaml](openapi.yaml) (decision 10 in [docs/plan/README.md](../../docs/plan/README.md#decisions-for-the-owner)). `GET /forecast?latitude=&longitude=` asks NWS for `/points/{latitude},{longitude}`, then for the forecast URL that answer names, and answers NWS's 12-hour periods cut to the contract's fields; `400` for a missing or out-of-range coordinate, `404` when NWS has no forecast for the point, `502` when NWS fails.

Owner decisions this service leaves open: where the mirror is (decision 8: NWS covers only the United States and its territories, so no location is assumed here), whether the weather app needs this proxy at all (16), and where the services run once the mirror is in use (23).

## Run

With [uv](https://docs.astral.sh/uv/), from this folder:

```sh
uv run --locked uvicorn weather_proxy.app:app --port 8000
curl 'http://127.0.0.1:8000/forecast?latitude=39.7456&longitude=-97.0892'
```

With Docker ("Services run locally via Docker", p. 18), from the repository root:

```sh
docker build -t studio-revival/weather-proxy services/weather-proxy
docker run --rm -p 127.0.0.1:8000:8000 studio-revival/weather-proxy
```

The image has not been built yet: there was no Docker daemon where this was written. Its install (`uv sync --locked --no-dev`) and its start command were run outside Docker, and answered with live NWS data.

## Test

```sh
pnpm --filter @studio/service-weather-proxy test       # pytest (or: uv run --locked pytest)
pnpm --filter @studio/service-weather-proxy typecheck  # mypy, strict
pnpm --filter @studio/service-weather-proxy lint       # ruff check and ruff format --check
```

The root `pnpm test` and `pnpm typecheck` run the first two, so both need uv 0.11.32 on the PATH (see [Toolchain](#toolchain)). The root `pnpm lint` runs Biome, which does not read Python, so ruff runs only through the command above. The tests never touch the network: NWS is faked with httpx2's `MockTransport`, answering with responses recorded from api.weather.gov (see [tests/support.py](tests/support.py)).

- [tests/test_contract.py](tests/test_contract.py): the OpenAPI the service generates matches openapi.yaml (see [The contract test](#the-contract-test)).
- [tests/test_forecast.py](tests/test_forecast.py): every answer, whatever its status, is checked against openapi.yaml with a JSON Schema 2020-12 validator, formats included; what is asked of NWS, with which headers; each error; the cache.
- [tests/test_cache.py](tests/test_cache.py): the cache policy, header by header, and its bound.
- [../testing/test_toolchain.py](../testing/test_toolchain.py): the uv and Python that local runs require are the ones the Dockerfile pins.

## Choices

None of these is settled by the plan, a board, an owner decision or the contract. Each is the smallest one found, and each can change.

- **Which NWS answers are a 404.** `/points` answering 404 (the point is outside NWS coverage), or answering 200 without a forecast URL. Every other failure is a 502: no answer or a timeout, any other status (a 404 from the forecast URL and redirects included), a body that is not JSON, and an answer that does not fit the contract.
- **The point is rounded to 4 decimal places** before it is sent: NWS keeps 4 and redirects a request with more (checked: `39.74561,-97.08921` answers 301 to `39.7456,-97.0892`). Rounding moves the point by at most about 8 m.
- **Only api.weather.gov.** The forecast URL NWS names is followed only if it starts with `https://api.weather.gov/`; any other is a 502, and nothing is requested from it.
- **Values pass through as NWS wrote them**: date-times keep their text and temperatures their integers. Each field is checked against the contract's type (date-times as RFC 3339, numbers finite, no type conversions), so an NWS answer that does not fit is a 502 rather than a response that breaks the contract. No unit conversion: NWS's default units are passed on, and the contract allows F or C.
- **Headers to NWS.** `User-Agent: studio-revival-weather-proxy`, naming the project and no person (NWS requires a User-Agent, [BAK-03](../../docs/research/findings.md#bak-03)), and `Accept: application/geo+json`, NWS's default format. Neither is configurable.
- **The cache** keeps each NWS answer for as long as its own `Cache-Control` lets a shared cache keep it ([RFC 9111](https://www.rfc-editor.org/rfc/rfc9111)): `s-maxage`, else `max-age`, less the `Age` header. A number of seconds over 2^31 (about 68 years) counts as 2^31, as RFC 9111 section 1.2.2 says, however many digits it has. Answers marked `no-store`, `no-cache` or `private`, and answers with neither lifetime, are not kept; `Expires` and heuristic lifetimes are not read. Only answers the service could use are kept, never a failure. `/points` and the forecast are kept apart, by URL, so the grid lookup is renewed as NWS asks ([BAK-06](../../docs/research/findings.md#bak-06)). With the headers NWS sent on 2026-12-08, a `/points` answer is kept for 24 hours (`s-maxage=86400`) and a forecast for 1 hour (`s-maxage=3600`), which also keeps to NWS's guidance not to request the same location more than once an hour. The cache lives in the process and is lost on restart.
- **The cache holds at most 128 answers of each kind**; when full, expired answers go first, then the oldest. A mirror needs one of each; the bound stops points chosen by callers from growing memory without limit.
- **No retry.** NWS's rate limit is unpublished and proxies hit it more often ([BAK-05](../../docs/research/findings.md#bak-05)); the cache keeps repeat calls away from NWS, and a failure is a 502 that the caller may retry.
- **httpx2's default timeouts.** Each wait on NWS (to connect, for each read, for each write, and for a free connection) gives up after 5 seconds, and the forecast is then a 502. They limit each wait, not a whole request: an NWS that answers slowly can hold a forecast for longer, and a forecast that is not cached makes two requests to NWS, one after the other. The service sets no overall time limit.
- **400 instead of FastAPI's 422.** FastAPI answers a parameter that fails validation with 422, and documents that 422 on every operation with parameters; FastAPI 0.165.2 has no setting to stop it. This service answers those with the contract's 400, its `detail` naming each parameter that failed, and removes the 422 and the two schemas it refers to from the OpenAPI that FastAPI generates ([weather_proxy/app.py](weather_proxy/app.py)).
- **Problem documents** have no `type`, so their `title` is the HTTP status phrase (RFC 9457, section 4.2.1); `detail` says what went wrong.

## Both services

This section covers [catalog](../catalog/README.md) too.

### Toolchain

"Pinned toolchains" (plan p. 9). Each service pins:

- **uv 0.11.32**, the uv that wrote `uv.lock`: `pyproject.toml` requires it (`[tool.uv] required-version = "==0.11.32"`), so any other uv stops with an error, and the Dockerfile copies the same uv into the image. uv's installer can install a given version ([uv's installation docs](https://docs.astral.sh/uv/getting-started/installation/)).
- **Python 3.13** (`requires-python = "==3.13.*"`; FastAPI 0.165.2 needs 3.11 or later). The images pin the patch, CPython 3.13.18. Local runs pin only the minor version: they use whichever CPython 3.13 uv finds, or downloads when there is none, so their patch can differ from the images'. This is a choice. uv 0.11.32 installs CPython only up to 3.13.14, and Docker Hub's `python:3.13.14-slim-trixie` was last updated on 2026-08-07 while `python:3.13.18-slim-trixie` was updated on 2026-11-28, so pinning both to 3.13.14 would trade the images' later fixes for a match. Once the pinned uv can install the images' patch, a `.python-version` file naming it in each service would pin local runs too.

The Dockerfiles pin both images by digest: `python:3.13.18-slim-trixie` and `ghcr.io/astral-sh/uv:0.11.32`, each for linux/amd64 and linux/arm64. [services/testing/test_toolchain.py](../testing/test_toolchain.py) checks that `required-version` and `requires-python` agree with them, in each service. The first time uv runs in a service, it creates `.venv` from `uv.lock`, so it needs the network unless uv's cache already holds the packages and a CPython 3.13 is installed.

### Stack and dependencies

Each service is a uv project that is not installed as a package (`[tool.uv] package = false`): its code is one folder next to `pyproject.toml`, and its exact versions are in `pyproject.toml` and `uv.lock`, both committed.

| Dependency | Version | Where | Reason |
|---|---|---|---|
| fastapi | 0.165.2 | both | The plan's framework for the services (p. 10); generates the OpenAPI the contract test compares. |
| pydantic | 2.14.4 | both | The contract's shapes as models, which FastAPI turns into schemas and validates with; imported directly. |
| uvicorn | 0.56.0 | both | The ASGI server that runs the app. |
| httpx2 | 2.18.1 | weather-proxy; catalog's tests | The HTTP client: calls NWS, and its `MockTransport` fakes NWS in tests. Starlette 1.10's `TestClient` runs on it and deprecates httpx; it is Pydantic's maintained continuation of HTTPX. |
| pytest | 9.2.0 | tests | Runs the tests. |
| jsonschema | 4.26.0 | tests | The JSON Schema 2020-12 validator that checks real answers against openapi.yaml. |
| rfc3339-validator | 0.1.4 | weather-proxy's tests | jsonschema checks the `date-time` format only when this is installed. |
| pyyaml | 6.0.4 | tests | Reads openapi.yaml. |
| mypy | 2.4.1 | checks | Strict type check of the service code, as the TypeScript side is strict. |
| ruff | 0.17.6 | checks | Lint and format check for Python, which Biome, the repository's linter, does not read. |

### The contract test

Decision 10: "once a FastAPI service exists, a test checks that the OpenAPI it generates matches the file". What "matches" means is defined once, at the top of [services/testing/openapi_contract.py](../testing/openapi_contract.py): the same OpenAPI version, title and version; the same paths and methods; for each operation the same operationId, the same parameters (name, location, required, schema), the same request body and the same response status codes and media types; and the same schemas once every `$ref` is resolved and `title`, `description` and `examples` are dropped. [services/testing/test_openapi_contract.py](../testing/test_openapi_contract.py) shows that each kind of difference is caught and that only those three annotations are ignored. Each service's `tests/test_contract.py` runs the comparison on its own app and file.

### Choices both services share

- **The generated OpenAPI is not served**, nor are FastAPI's `/docs` and `/redoc` pages: the file is the contract (decision 10), and each service answers only its contract's paths. A path or method outside the contract gets FastAPI's default answer.
- **No CORS headers.** The mock services in `tooling/preview` answer with `Access-Control-Allow-Origin: *` because the home view runs on another port. Whether the web app calls these services across origins, or through a same-origin proxy, is not settled, so neither service sends CORS headers yet.
- **Local runs pin Python's minor version, not its patch**; [Toolchain](#toolchain) says why.
- **The test code both services share is in [services/testing](../testing/README.md)**: the contract helper, its own tests and the toolchain check. Each service's `pyproject.toml` puts that folder on pytest's `pythonpath` and in its `testpaths`, so each service's run uses and checks it. The images do not need it: each Dockerfile copies only the service's own code.
- **Lint and type check**: ruff and mypy (strict) on the service code; the tests are run, not type-checked.
- **pnpm wiring**: `services/*` is in `pnpm-workspace.yaml`, and each service's `package.json` runs its checks through uv, so the root `pnpm test` and `pnpm typecheck` include them. `pnpm-lock.yaml` lists the two services, with no dependencies.
- **Versions**: the projects are `0.0.0`, like the workspace's packages; the API version is the contract's `info.version`, 1.0.0.
- **The images** run as `nobody` and listen on port 8000; the `docker run` lines above publish them on 127.0.0.1 only.
