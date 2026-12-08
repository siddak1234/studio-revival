# weather-proxy's image, for "Services run locally via Docker" (plan p. 18); README.md says how to
# build and run it. Both images are pinned by digest: Python 3.13.18 on Debian trixie (slim), and
# uv 0.11.32, the uv that wrote uv.lock. pyproject.toml pins the same uv and Python minor version
# for local runs, and services/testing/test_toolchain.py fails when they and these tags differ.
FROM python:3.13.18-slim-trixie@sha256:168d3a5d10f2152f8e8d77b6843ac82c22a846cfefeef7afdf9aa630404e82a7
COPY --from=ghcr.io/astral-sh/uv:0.11.32@sha256:df4cae8f3a96d175e2e5f992e597550000edbe78fdc2594d5cd8de1a217f504c /uv /bin/uv

WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never PYTHONUNBUFFERED=1
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-cache
COPY weather_proxy ./weather_proxy

USER nobody
EXPOSE 8000
CMD ["/app/.venv/bin/uvicorn", "weather_proxy.app:app", "--host", "0.0.0.0", "--port", "8000"]
