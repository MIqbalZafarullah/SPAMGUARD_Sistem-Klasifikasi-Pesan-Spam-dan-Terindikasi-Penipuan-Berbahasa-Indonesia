from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

MAX_CHARACTERS = 2000


class PredictionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    text: str = Field(min_length=1, max_length=MAX_CHARACTERS, strict=True)

    @field_validator("text")
    @classmethod
    def require_visible_text(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Masukkan isi pesan.")
        return value


class StructuralFeatures(BaseModel):
    char_len: int
    word_len: int
    has_url: bool
    has_phone: bool
    has_ussd: bool
    has_money: bool
    has_digit: bool


class Contribution(BaseModel):
    kind: Literal["word", "character", "structural"]
    feature: str
    contribution: float


class ModelExplanation(BaseModel):
    comparison_label: str
    contributions: list[Contribution]


class ClassScore(BaseModel):
    label: Literal[0, 1, 2]
    name: str
    score: float


class ExecutionTrace(BaseModel):
    tokens: list[str]
    word_active_count: int
    char_active_count: int
    word_cells: list[float]
    char_cells: list[float]
    class_scores: list[ClassScore]


class PredictionResponse(BaseModel):
    label: Literal[0, 1, 2]
    display_label: str
    model_name: str
    structural_features: StructuralFeatures
    explanation: ModelExplanation | None
    trace: ExecutionTrace | None = None
    recommendation: str
    disclaimer: str


class HealthResponse(BaseModel):
    status: Literal["ready"]
    model_name: str


class ApiError(BaseModel):
    code: str
    message: str
