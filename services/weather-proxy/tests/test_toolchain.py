"""Plan p. 9, "Pinned toolchains": local runs pin the uv the image uses, and the Python minor
version the image runs; "Toolchain" in services/weather-proxy/README.md says why not its patch.
The same file is in services/weather-proxy/tests and services/catalog/tests."""

import re
import tomllib
from pathlib import Path

SERVICE = Path(__file__).parent.parent
DOCKERFILE = (SERVICE / "Dockerfile").read_text(encoding="utf-8")
PYPROJECT = tomllib.loads((SERVICE / "pyproject.toml").read_text(encoding="utf-8"))


def image_tag(image: str) -> str:
    """The tag of an image the Dockerfile pins by tag and digest."""
    found = re.findall(rf"[\s=]{re.escape(image)}:([^@\s]+)@sha256:[0-9a-f]{{64}}\s", DOCKERFILE)
    assert len(found) == 1, f"the Dockerfile should pin {image} once, by tag and digest"
    return found[0]


def test_local_runs_require_the_uv_the_image_copies_in() -> None:
    assert PYPROJECT["tool"]["uv"]["required-version"] == f"=={image_tag('ghcr.io/astral-sh/uv')}"


def test_local_runs_require_the_python_minor_version_the_image_runs() -> None:
    major, minor, _ = image_tag("python").split("-")[0].split(".")
    assert PYPROJECT["project"]["requires-python"] == f"=={major}.{minor}.*"
