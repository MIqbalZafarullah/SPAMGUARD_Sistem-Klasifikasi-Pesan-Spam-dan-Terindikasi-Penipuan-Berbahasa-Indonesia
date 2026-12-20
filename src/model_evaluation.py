from __future__ import annotations

import json
import re
from pathlib import Path

import joblib
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, clone
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    ConfusionMatrixDisplay,
    accuracy_score,
    f1_score,
    precision_recall_fscore_support,
)
from sklearn.model_selection import GridSearchCV, StratifiedGroupKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import LinearSVC

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "processed" / "dataset_sms_spam_clean.csv"
OUTPUT_DIR = ROOT / "outputs"
METRIC_DIR = OUTPUT_DIR / "metrics"
MODEL_DIR = OUTPUT_DIR / "models"
FIGURE_DIR = OUTPUT_DIR / "figures"
REPORT_PATH = OUTPUT_DIR / "reports" / "hasil_modeling.md"

LABEL_NAMES = {0: "Normal", 1: "Penipuan", 2: "Promosi"}
NUMERIC_COLUMNS = [
    "char_len", "word_len", "has_url", "has_phone",
    "has_ussd", "has_money", "has_digit",
]


def canonical_text(text: object) -> str:
    text = str(text).lower()
    text = re.sub(r"\bnama\d+\b", " ", text)
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def load_deduplicated_data() -> tuple[pd.DataFrame, np.ndarray]:
    df = pd.read_csv(DATA_PATH)
    required = {"teks", "teks_clean", "label"}
    missing = required.difference(df.columns)
    if missing:
        raise ValueError(f"Kolom dataset tidak lengkap: {sorted(missing)}")

    original_rows = len(df)
    df["teks_clean_model"] = (
        df["teks_clean"].fillna("").astype(str)
        .str.replace(r"\bnama\d+\b", " ", regex=True)
        .str.lower()
    )
    df["canonical_group"] = df["teks"].map(canonical_text)
    df = df.drop_duplicates(subset=["canonical_group"], keep="first").copy()

    y = df["label"].astype(int).to_numpy()
    df.attrs["original_rows"] = original_rows
    df.attrs["removed_duplicate_rows"] = original_rows - len(df)
    df.attrs["groups"] = df["canonical_group"].to_numpy()
    return df, y


def build_pipeline(estimator: BaseEstimator) -> Pipeline:
    preprocessor = ColumnTransformer(
        transformers=[
            ("word_tfidf", TfidfVectorizer(lowercase=True, ngram_range=(1, 2),
             sublinear_tf=True, min_df=2, max_features=10000), "teks_clean_model"),
            ("char_tfidf", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5),
             sublinear_tf=True, min_df=2, max_features=5000), "teks_clean_model"),
            ("numeric", StandardScaler(), NUMERIC_COLUMNS),
        ],
        remainder="drop",
    )
    return Pipeline([("features", preprocessor), ("classifier", estimator)])


def holdout_split(y: np.ndarray, groups: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    splitter = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)
    return next(splitter.split(np.zeros(len(y)), y, groups=groups))


def evaluate(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, object]:
    precision, recall, f1, support = precision_recall_fscore_support(
        y_true, y_pred, labels=[0, 1, 2], zero_division=0
    )
    per_class = {}
    for label, p, r, f, s in zip([0, 1, 2], precision, recall, f1, support):
        per_class[LABEL_NAMES[label]] = {
            "precision": float(p), "recall": float(r),
            "f1": float(f), "support": int(s),
        }
    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "macro_f1": float(f1_score(y_true, y_pred, average="macro")),
        "weighted_f1": float(f1_score(y_true, y_pred, average="weighted")),
        "per_class": per_class,
    }


def plot_confusion(y_true: np.ndarray, y_pred: np.ndarray, title: str, path: Path) -> None:
    display = ConfusionMatrixDisplay.from_predictions(
        y_true, y_pred, labels=[0, 1, 2],
        display_labels=[LABEL_NAMES[i] for i in range(3)],
        cmap="Blues", normalize="true", values_format=".2f", colorbar=False,
    )
    display.ax_.set_title(title)
    display.figure_.set_size_inches(7, 6)
    display.figure_.tight_layout()
    display.figure_.savefig(path, dpi=160)
    plt.close(display.figure_)


def main() -> None:
    METRIC_DIR.mkdir(parents=True, exist_ok=True)
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    FIGURE_DIR.mkdir(parents=True, exist_ok=True)
    (OUTPUT_DIR / "reports").mkdir(parents=True, exist_ok=True)

    df, y = load_deduplicated_data()
    groups = df.attrs["groups"]
    train_idx, test_idx = holdout_split(y, groups)
    X_train, X_test = df.iloc[train_idx].reset_index(drop=True), df.iloc[test_idx].reset_index(drop=True)
    y_train, y_test = y[train_idx], y[test_idx]
    inner_cv = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)

    baseline = DummyClassifier(strategy="most_frequent")
    baseline.fit(X_train, y_train)
    baseline_pred = baseline.predict(X_test)
    baseline_metrics = evaluate(y_test, baseline_pred)

    candidate_specs = [
        ("Logistic Regression",
         build_pipeline(LogisticRegression(class_weight="balanced", max_iter=2000, solver="lbfgs")),
         {"classifier__C": [0.25, 0.5, 1.0, 2.0]}),
        ("Linear SVM",
         build_pipeline(LinearSVC(class_weight="balanced", max_iter=5000)),
         {"classifier__C": [0.25, 0.5, 1.0, 2.0]}),
    ]

    comparisons = [{
        "model": "Dummy Majority", "accuracy": baseline_metrics["accuracy"],
        "macro_f1": baseline_metrics["macro_f1"], "weighted_f1": baseline_metrics["weighted_f1"],
        "cv_macro_f1_mean": None, "cv_macro_f1_std": None,
        "best_params": json.dumps({"strategy": "most_frequent"}),
    }]
    search_results, predictions = {}, {}

    for name, pipeline, param_grid in candidate_specs:
        search = GridSearchCV(pipeline, param_grid=param_grid, cv=inner_cv,
                              scoring="f1_macro", n_jobs=1, refit=True)
        search.fit(X_train, y_train, groups=groups[train_idx])
        pred = search.predict(X_test)
        metrics = evaluate(y_test, pred)
        comparisons.append({
            "model": name, "accuracy": metrics["accuracy"],
            "macro_f1": metrics["macro_f1"], "weighted_f1": metrics["weighted_f1"],
            "cv_macro_f1_mean": float(search.best_score_),
            "cv_macro_f1_std": float(search.cv_results_["std_test_score"][search.best_index_]),
            "best_params": json.dumps(search.best_params_, sort_keys=True),
        })
        search_results[name], predictions[name] = search, pred

    pd.DataFrame(comparisons).to_csv(METRIC_DIR / "model_comparison.csv", index=False)
    chosen_name = max(
        (row for row in comparisons if row["model"] != "Dummy Majority"),
        key=lambda row: (row["macro_f1"], row["accuracy"]),
    )["model"]
    chosen_search = search_results[chosen_name]
    chosen_pred = predictions[chosen_name]
    chosen_metrics = evaluate(y_test, chosen_pred)

    pd.DataFrame([
        {
            "label": LABEL_NAMES[label],
            "precision": chosen_metrics["per_class"][LABEL_NAMES[label]]["precision"],
            "recall": chosen_metrics["per_class"][LABEL_NAMES[label]]["recall"],
            "f1": chosen_metrics["per_class"][LABEL_NAMES[label]]["f1"],
            "support": chosen_metrics["per_class"][LABEL_NAMES[label]]["support"],
        }
        for label in range(3)
    ]).to_csv(METRIC_DIR / "chosen_classification_report.csv", index=False)

    plot_confusion(y_test, baseline_pred, "Confusion Matrix - Dummy Majority",
                   FIGURE_DIR / "11_confusion_dummy.png")
    plot_confusion(y_test, chosen_pred, f"Confusion Matrix - {chosen_name}",
                   FIGURE_DIR / "12_confusion_chosen_model.png")

    error_positions = np.flatnonzero(chosen_pred != y_test)
    error_df = X_test.iloc[error_positions][
        ["teks", "teks_clean_model", "label", "char_len", "word_len"]
    ].copy()
    error_df["true_label"] = y_test[error_positions]
    error_df["predicted_label"] = chosen_pred[error_positions]
    error_df["true_label"] = error_df["true_label"].map(LABEL_NAMES)
    error_df["predicted_label"] = error_df["predicted_label"].map(LABEL_NAMES)
    error_df.to_csv(METRIC_DIR / "error_analysis.csv", index=False)

    final_estimator = clone(chosen_search.best_estimator_)
    final_estimator.fit(df, y)
    joblib.dump({
        "pipeline": final_estimator,
        "label_names": LABEL_NAMES,
        "chosen_model": chosen_name,
        "text_column": "teks_clean_model",
        "numeric_columns": NUMERIC_COLUMNS,
        "removed_duplicate_rows": int(df.attrs["removed_duplicate_rows"]),
        "training_rows": len(df),
    }, MODEL_DIR / "spamguard_model.joblib")

    report = f"""# Hasil Eksperimen dan Pemilihan Model SpamGuard

## 1. Setup Validasi
- Dataset: `data/processed/dataset_sms_spam_clean.csv`
- Jumlah awal: {df.attrs["original_rows"]} baris
- Duplikat persis dan near-duplicate yang digabungkan: {df.attrs["removed_duplicate_rows"]} baris
- Dataset pemodelan akhir: {len(df)} baris
- Pembagian: Stratified Group K-Fold holdout 5-fold; teks kanonis dipakai sebagai group.
- Random seed: 42
- Artefak `nama1`, `nama2`, dan seterusnya dihapus dari representasi teks model.
- Fitur: TF-IDF kata unigram-bigram, TF-IDF karakter 3-5 gram, dan 7 fitur numerik/pola.
- Metrik utama: Macro F1, akurasi, precision, recall, dan weighted F1.

## 2. Hasil Perbandingan

| Model | Akurasi | Macro F1 | Weighted F1 | Macro F1 CV (mean ± std) | Parameter terbaik |
|---|---:|---:|---:|---:|---|
"""
    for row in comparisons:
        cv_value = "-"
        if row["cv_macro_f1_mean"] is not None:
            cv_value = f"{row['cv_macro_f1_mean']:.4f} ± {row['cv_macro_f1_std']:.4f}"
        report += (f"| {row['model']} | {row['accuracy']:.4f} | {row['macro_f1']:.4f} "
                   f"| {row['weighted_f1']:.4f} | {cv_value} | {row['best_params']} |\n")

    report += f"""
## 3. Model Terpilih

Model terpilih: **{chosen_name}**.

- Akurasi holdout: **{chosen_metrics["accuracy"]:.4f}**
- Macro F1 holdout: **{chosen_metrics["macro_f1"]:.4f}**
- Weighted F1 holdout: **{chosen_metrics["weighted_f1"]:.4f}**
- Parameter: `{json.dumps(chosen_search.best_params_, sort_keys=True)}`

### Metrik per Kelas

| Kelas | Precision | Recall | F1 | Support |
|---|---:|---:|---:|---:|
"""
    for label in range(3):
        m = chosen_metrics["per_class"][LABEL_NAMES[label]]
        report += f"| {LABEL_NAMES[label]} | {m['precision']:.4f} | {m['recall']:.4f} | {m['f1']:.4f} | {m['support']} |\n"

    report += """
## 4. Alasan Pemilihan

Pemilihan didasarkan pada Macro F1 dan akurasi holdout, bukan akurasi saja. Macro F1
diprioritaskan karena dataset tidak seimbang dan performa ketiga kelas harus dilihat
secara setara. Baseline mayoritas digunakan sebagai pembanding sederhana.

## 5. Analisis Kesalahan

Kesalahan pada holdout disimpan di `outputs/metrics/error_analysis.csv`. Confusion
matrix model terpilih tersimpan di `outputs/figures/12_confusion_chosen_model.png`.
Kegagalan yang perlu ditinjau secara kualitatif meliputi:
1. Pesan normal yang menyerupai notifikasi layanan formal.
2. Pesan penipuan yang menggunakan redaksi promosi komersial.
3. Pesan pendek yang memiliki sedikit informasi tekstual.
4. Kesalahan karena pola URL, USSD, atau nominal yang bertumpang-tindih.

## 6. Batasan

- Split berbasis group mengurangi kebocoran tetapi tidak menjamin generalisasi ke SMS
  dari operator atau periode baru.
- Penilaian hanya berasal dari holdout satu fold data yang telah dideduplicasi.
- Sampel pengguna/prototipe belum diuji dalam hasil eksperimen ini.

## 7. Artefak Tersimpan

- Perbandingan model: `outputs/metrics/model_comparison.csv`
- Metrik kelas model terpilih: `outputs/metrics/chosen_classification_report.csv`
- Analisis kesalahan: `outputs/metrics/error_analysis.csv`
- Model final: `outputs/models/spamguard_model.joblib`
- Laporan ini: `outputs/reports/hasil_modeling.md`
"""
    REPORT_PATH.write_text(report, encoding="utf-8")

    print(json.dumps({
        "original_rows": df.attrs["original_rows"],
        "modeled_rows": len(df),
        "train_rows": len(X_train),
        "test_rows": len(X_test),
        "baseline": baseline_metrics,
        "chosen_model": chosen_name,
        "chosen_metrics": chosen_metrics,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
