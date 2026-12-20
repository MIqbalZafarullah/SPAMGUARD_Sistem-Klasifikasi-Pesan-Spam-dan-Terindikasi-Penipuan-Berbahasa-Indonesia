from __future__ import annotations

import re
from pathlib import Path
from typing import Any, Literal, cast

import joblib
import numpy as np
import pandas as pd

from src.preprocessing import SMSPreprocessor, extract_message_characteristics

from .schemas import (
    ClassScore,
    Contribution,
    ExecutionTrace,
    ModelExplanation,
    PredictionResponse,
    StructuralFeatures,
)

MODEL_PATH = Path(__file__).resolve().parents[1] / "outputs" / "models" / "spamguard_model.joblib"
ANONYMIZED_NAME = re.compile(r"\bnama\d+\b")
DISPLAY_LABELS: dict[int, str] = {0: "Normal", 1: "Terindikasi Penipuan", 2: "Promosi"}
RECOMMENDATIONS: dict[int, str] = {
    0: "Periksa konteks dan identitas pengirim sebelum membagikan data pribadi atau mengikuti instruksi.",
    1: "Hindari transfer atau membagikan kode rahasia. Verifikasi permintaan melalui kanal resmi yang kamu kenal.",
    2: "Periksa kredibilitas pengirim dan syarat penawaran sebelum mengikuti tautan atau merespons.",
}
DISCLAIMER = "Prediksi berdasarkan isi pesan. Identitas pengirim dan keamanan tautan belum diverifikasi."
BRANCH_KINDS: dict[str, Literal["word", "character", "structural"]] = {
    "word_tfidf": "word",
    "char_tfidf": "character",
    "numeric": "structural",
}
TRACE_TOKEN_LIMIT = 16
TRACE_CELL_BINS = 16
MAX_CONTRIBUTIONS = 5
MIN_CONTRIBUTION = 0.0001


def _to_dense_row(transformed: Any) -> np.ndarray:
    if hasattr(transformed, "toarray"):
        return np.asarray(transformed.toarray()[0], dtype=float)
    return np.asarray(transformed[0], dtype=float)


def _summarize_cells(arr: np.ndarray, bins: int = TRACE_CELL_BINS) -> list[float]:
    chunks = np.array_split(arr, bins)
    peaks = [float(np.max(chunk)) if len(chunk) else 0.0 for chunk in chunks]
    top = max(peaks) if peaks else 0.0
    if top <= 0.0:
        return [0.0] * bins
    return [round(val / top, 3) for val in peaks]


class InferenceEngine:
    def __init__(self, model_path: Path = MODEL_PATH) -> None:
        # Joblib deserializes only the repository's fixed, trusted model artifact.
        artifact: dict[str, Any] = joblib.load(model_path)
        self.pipeline = artifact["pipeline"]
        self.model_name: str = str(artifact["chosen_model"])
        self.label_names: dict[int, str] = artifact["label_names"]
        self.text_column: str = str(artifact["text_column"])
        self.numeric_columns: list[str] = list(artifact["numeric_columns"])
        self.preprocessor = SMSPreprocessor()
        self.transformer = self.pipeline.named_steps["features"]
        self.classifier = self.pipeline.named_steps["classifier"]
        self.feature_names: np.ndarray = self.transformer.get_feature_names_out()
        self._word_indices = np.array(
            [i for i, name in enumerate(self.feature_names) if name.startswith("word_tfidf__")],
            dtype=int,
        )
        self._char_indices = np.array(
            [i for i, name in enumerate(self.feature_names) if name.startswith("char_tfidf__")],
            dtype=int,
        )

    def prepare(self, text: str) -> pd.DataFrame:
        normalized_newlines = text.replace("\r\n", "\n")
        frame = extract_message_characteristics(pd.Series([normalized_newlines]))[self.numeric_columns].copy()
        clean_text = self.preprocessor.transform_single(normalized_newlines)
        frame[self.text_column] = ANONYMIZED_NAME.sub(" ", str(clean_text)).lower()
        return frame

    def predict(self, text: str) -> PredictionResponse:
        frame = self.prepare(text)
        transformed = self.transformer.transform(frame)
        label = int(self.classifier.predict(transformed)[0])
        dense_row = _to_dense_row(transformed)
        scores = np.asarray(self.classifier.decision_function(transformed)[0], dtype=float)
        clean_text = str(frame.iloc[0][self.text_column])

        return PredictionResponse(
            label=cast(Literal[0, 1, 2], label),
            display_label=DISPLAY_LABELS[label],
            model_name=self.model_name,
            structural_features=StructuralFeatures.model_validate(frame.iloc[0].to_dict()),
            explanation=self._explain_from_vectors(dense_row, scores, label),
            trace=self._build_trace_from_vectors(clean_text, dense_row, scores),
            recommendation=RECOMMENDATIONS[label],
            disclaimer=DISCLAIMER,
        )

    def build_trace(self, frame: pd.DataFrame, transformed: Any) -> ExecutionTrace:
        clean_text = str(frame.iloc[0][self.text_column])
        dense_row = _to_dense_row(transformed)
        scores = np.asarray(self.classifier.decision_function(transformed)[0], dtype=float)
        return self._build_trace_from_vectors(clean_text, dense_row, scores)

    def explain(self, transformed: Any, label: int) -> ModelExplanation:
        dense_row = _to_dense_row(transformed)
        scores = np.asarray(self.classifier.decision_function(transformed)[0], dtype=float)
        return self._explain_from_vectors(dense_row, scores, label)

    def _build_trace_from_vectors(
        self,
        clean_text: str,
        dense_row: np.ndarray,
        scores: np.ndarray,
    ) -> ExecutionTrace:
        tokens = clean_text.split()[:TRACE_TOKEN_LIMIT]
        word_vals = dense_row[self._word_indices]
        char_vals = dense_row[self._char_indices]
        class_scores = [
            ClassScore(
                label=cast(Literal[0, 1, 2], int(cls)),
                name=self.label_names[int(cls)],
                score=round(float(score), 4),
            )
            for cls, score in zip(self.classifier.classes_, scores, strict=True)
        ]

        return ExecutionTrace(
            tokens=tokens,
            word_active_count=int(np.count_nonzero(word_vals)),
            char_active_count=int(np.count_nonzero(char_vals)),
            word_cells=_summarize_cells(word_vals),
            char_cells=_summarize_cells(char_vals),
            class_scores=class_scores,
        )

    def _explain_from_vectors(
        self,
        dense_row: np.ndarray,
        scores: np.ndarray,
        label: int,
    ) -> ModelExplanation:
        classes = self.classifier.classes_
        chosen = int(np.flatnonzero(classes == label)[0])
        runner_up = max((i for i in range(len(classes)) if i != chosen), key=lambda i: float(scores[i]))
        differences = dense_row * (self.classifier.coef_[chosen] - self.classifier.coef_[runner_up])

        contributions: list[Contribution] = []
        for index in np.argsort(-differences):
            value = float(differences[index])
            if value < MIN_CONTRIBUTION or len(contributions) == MAX_CONTRIBUTIONS:
                break
            branch, feature = str(self.feature_names[index]).split("__", 1)
            contributions.append(
                Contribution(kind=BRANCH_KINDS[branch], feature=feature, contribution=round(value, 4))
            )

        return ModelExplanation(
            comparison_label=self.label_names[int(classes[runner_up])],
            contributions=contributions,
        )
