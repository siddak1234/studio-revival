"""The shapes in openapi.yaml. FastAPI generates the service's OpenAPI from these, and
tests/test_contract.py checks that it matches the file.

Values from NWS pass through unchanged: date-times keep NWS's text and temperatures keep NWS's
integers. Each type below is checked as the contract says, so an NWS answer that does not fit
fails validation and the service answers 502 instead of breaking the contract.
"""

import re
from datetime import datetime
from typing import Annotated, Any, Literal, NotRequired, TypedDict

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    FiniteFloat,
    TypeAdapter,
    WithJsonSchema,
)

_RFC3339 = re.compile(
    r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})",
    re.IGNORECASE,
)


def _date_time(value: str) -> str:
    """Accepts an RFC 3339 date-time, JSON Schema's "date-time" format, and keeps its text."""
    if not _RFC3339.fullmatch(value):
        raise ValueError("not an RFC 3339 date-time")
    datetime.fromisoformat(value.upper())  # rejects out-of-range fields, such as month 13
    return value


DateTime = Annotated[
    str, AfterValidator(_date_time), WithJsonSchema({"type": "string", "format": "date-time"})
]
# A float field would turn NWS's 23 into 23.0; this keeps integers as they came.
Number = Annotated[int | FiniteFloat, WithJsonSchema({"type": "number"})]
TemperatureUnit = Annotated[Literal["F", "C"], WithJsonSchema({"enum": ["F", "C"]})]


class ForecastPeriod(BaseModel):
    """One NWS forecast period, with NWS's field names."""

    model_config = ConfigDict(extra="forbid", strict=True)

    number: int = Field(ge=1)
    name: str
    startTime: DateTime
    endTime: DateTime
    isDaytime: bool
    temperature: Number
    temperatureUnit: TemperatureUnit
    shortForecast: str


class Forecast(BaseModel):
    """The forecast for a point: NWS's 12-hour periods, cut to the fields of ForecastPeriod."""

    model_config = ConfigDict(extra="forbid", strict=True)

    updateTime: DateTime
    periods: list[ForecastPeriod]


class Problem(TypedDict):
    """An RFC 9457 problem document."""

    type: NotRequired[str]
    title: str
    status: int
    detail: NotRequired[str]


PROBLEM_SCHEMA: dict[str, Any] = TypeAdapter(Problem).json_schema()
