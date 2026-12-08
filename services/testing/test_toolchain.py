"""Plan p. 9, "Pinned toolchains": local runs pin the uv the image uses, and the Python minor
version the image runs; "Toolchain" in services/weather-proxy/README.md says why not its patch.
Each service's pytest run collects this file and checks that service: the folder whose
pyproject.toml configures the run."""

import re
import tomllib
from pathlib import Path
from typing import Any

import pytest


@pytest.fixture
def service(pytestconfig: pytest.Config) -> Path:
    """The service under test: the folder whose pyproject.toml configures this pytest run."""
    if pytestconfig.inipath is None:
        pytest.fail("run pytest from a service folder, whose pyproject.toml configures the run")
    return pytestconfig.inipath.parent


@pytest.fixture
def dockerfile(service: Path) -> str:
    return (service / "Dockerfile").read_text(encoding="utf-8")


@pytest.fixture
def pyproject(service: Path) -> dict[str, Any]:
    return tomllib.loads((service / "pyproject.toml").read_text(encoding="utf-8"))


def image_tag(dockerfile: str, image: str) -> str:
    """The tag of an image the Dockerfile pins by tag and digest."""
    found = re.findall(rf"[\s=]{re.escape(image)}:([^@\s]+)@sha256:[0-9a-f]{{64}}\s", dockerfile)
    assert len(found) == 1, f"the Dockerfile should pin {image} once, by tag and digest"
    return found[0]


def test_local_runs_require_the_uv_the_image_copies_in(
    dockerfile: str, pyproject: dict[str, Any]
) -> None:
    tag = image_tag(dockerfile, "ghcr.io/astral-sh/uv")
    assert pyproject["tool"]["uv"]["required-version"] == f"=={tag}"


def test_local_runs_require_the_python_minor_version_the_image_runs(
    dockerfile: str, pyproject: dict[str, Any]
) -> None:
    major, minor, _ = image_tag(dockerfile, "python").split("-")[0].split(".")
    assert pyproject["project"]["requires-python"] == f"=={major}.{minor}.*"
