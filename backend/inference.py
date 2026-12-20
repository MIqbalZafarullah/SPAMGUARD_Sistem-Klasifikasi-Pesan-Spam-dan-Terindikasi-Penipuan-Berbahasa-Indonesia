import re
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from src.preprocessing import SMSPreprocessor, extract_message_characteristics

from .schemas import ClassScore, Contribution, ExecutionTrace, ModelExplanation, PredictionResponse, StructuralFeatures

MODEL_PATH = Path(__file__).resolve().parents[1] / "outputs" / "models" / "spamguard_model.joblib"
ANONYMIZED_NAME = re.compile(r"\bnama\d+\b")
DISPLAY_LABELS = {0: "Normal", 1: "Terindikasi Penipuan", 2: "Promosi"}
RECOMMENDATIONS = {
    0: "Periksa konteks dan identitas pengirim sebelum membagikan data pribadi atau mengikuti instruksi.",
    1: "Hindari transfer atau membagikan kode rahasia. Verifikasi permintaan melalui kanal resmi yang kamu kenal.",
    2: "Periksa kredibilitas pengirim dan syarat penawaran sebelum mengikuti tautan atau merespons.",
}
DISCLAIMER = "Prediksi berdasarkan isi pesan. Identitas pengirim dan keamanan tautan belum diverifikasi."


class InferenceEngine:
    def __init__(self) -> None:
        # Joblib deserializes only the repository's fixed, trusted model artifact.
        artifact = joblib.load(MODEL_PATH)
        self.pipeline = artifact["pipeline"]
        self.model_name = artifact["chosen_model"]
        self.label_names = artifact["label_names"]
        self.text_column = artifact["text_column"]
        self.numeric_columns = artifact["numeric_columns"]
        self.preprocessor = SMSPreprocessor()
        self.transformer = self.pipeline.named_steps["features"]
        self.classifier = self.pipeline.named_steps["classifier"]
        self.feature_names = self.transformer.get_feature_names_out()

    def prepare(self, text: str) -> pd.DataFrame:
        text = text.replace("\r\n", "\n")
        frame = extract_message_characteristics(pd.Series([text]))[self.numeric_columns].copy()
        clean_text = self.preprocessor.transform_single(text)
        frame[self.text_column] = ANONYMIZED_NAME.sub(" ", clean_text).lower()
        return frame

    def predict(self, text: str) -> PredictionResponse:
        frame = self.prepare(text)
        transformed = self.transformer.transform(frame)
        label = int(self.classifier.predict(transformed)[0])
        return PredictionResponse(
            label=label,
            display_label=DISPLAY_LABELS[label],
            model_name=self.model_name,
            structural_features=StructuralFeatures.model_validate(frame.iloc[0].to_dict()),
            explanation=self.explain(transformed, label),
            trace=self.build_trace(frame, transformed),
            recommendation=RECOMMENDATIONS[label],
            disclaimer=DISCLAIMER,
        )

    def build_trace(self, frame: pd.DataFrame, transformed) -> ExecutionTrace:
        clean_text = str(frame.iloc[0][self.text_column])
        tokens = clean_text.split()[:16]
        values = transformed.toarray()[0] if hasattr(transformed, "toarray") else np.asarray(transformed[0])
        word_indices = [i for i, name in enumerate(self.feature_names) if name.startswith("word_tfidf__")]
        char_indices = [i for i, name in enumerate(self.feature_names) if name.startswith("char_tfidf__")]
        word_vals = values[word_indices]
        char_vals = values[char_indices]

        def summarize_cells(arr: np.ndarray, bins: int = 16) -> list[float]:
            chunks = np.array_split(arr, bins)
            peaks = [float(np.max(chunk)) if len(chunk) else 0.0 for chunk in chunks]
            top = max(peaks) if peaks else 0.0
            if top <= 0.0:
                return [0.0] * bins
            return [round(val / top, 3) for val in peaks]

        scores = self.classifier.decision_function(transformed)[0]
        class_scores = [
            ClassScore(
                label=int(cls),
                name=self.label_names[int(cls)],
                score=round(float(score), 4),
            )
            for cls, score in zip(self.classifier.classes_, scores)
        ]

        return ExecutionTrace(
            tokens=tokens,
            word_active_count=int(np.count_nonzero(word_vals)),
            char_active_count=int(np.count_nonzero(char_vals)),
            word_cells=summarize_cells(word_vals, 16),
            char_cells=summarize_cells(char_vals, 16),
            class_scores=class_scores,
        )

    def explain(self, transformed, label: int) -> ModelExplanation:
        scores = self.classifier.decision_function(transformed)[0]
        classes = self.classifier.classes_
        chosen = int(np.flatnonzero(classes == label)[0])
        runner_up = max((i for i in range(len(classes)) if i != chosen), key=lambda i: scores[i])
        values = transformed.toarray()[0] if hasattr(transformed, "toarray") else transformed[0]
        differences = values * (self.classifier.coef_[chosen] - self.classifier.coef_[runner_up])
        kinds = {"word_tfidf": "word", "char_tfidf": "character", "numeric": "structural"}
        contributions = []
        for index in np.argsort(-differences):
            value = float(differences[index])
            if value < 0.0001 or len(contributions) == 5:
                break
            branch, feature = self.feature_names[index].split("__", 1)
            contributions.append(Contribution(
                kind=kinds[branch], feature=feature, contribution=round(value, 4)
            ))
        return ModelExplanation(
            comparison_label=self.label_names[int(classes[runner_up])],
            contributions=contributions,
        )
