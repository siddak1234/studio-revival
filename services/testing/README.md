# services/testing

Test code both services share, kept here once (plan p. 9: "If a value or component appears twice, it moves into a package"):

- [openapi_contract.py](openapi_contract.py): what it means for the OpenAPI a FastAPI service generates to match its hand-written `openapi.yaml` (decision 10), and checks of real responses against that file.
- [test_openapi_contract.py](test_openapi_contract.py): that definition, tested on a small document of its own.
- [test_toolchain.py](test_toolchain.py): the uv and Python a service's local runs require are the ones its Dockerfile pins. It checks the service whose tests are running.

Each service's `pyproject.toml` puts this folder on pytest's `pythonpath` and in its `testpaths`, so `pnpm --filter @studio/service-<name> test` runs these tests too, in that service's environment. Each service's lint runs ruff here as well, with the same settings ([ruff.toml](ruff.toml)). Nothing here goes into an image: each Dockerfile copies only its service's own code.
