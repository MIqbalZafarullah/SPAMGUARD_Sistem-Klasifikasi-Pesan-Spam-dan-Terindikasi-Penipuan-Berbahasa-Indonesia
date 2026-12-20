import csv
import re
import unittest
from pathlib import Path

import numpy as np

from backend.inference import InferenceEngine


class InferenceTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.engine = InferenceEngine()

    def test_training_feature_parity(self) -> None:
        root = Path(__file__).resolve().parents[1]
        with (root / "data/processed/dataset_sms_spam_clean.csv").open(encoding="utf-8", newline="") as stream:
            for row in csv.DictReader(stream):
                result = self.engine.prepare(row["teks"]).iloc[0]
                expected_text = re.sub(r"\bnama\d+\b", " ", row["teks_clean"]).lower()
                self.assertEqual(result[self.engine.text_column], expected_text)
                for name in self.engine.numeric_columns:
                    expected = row[name]
                    self.assertEqual(str(result[name]), expected, name)

    def test_synthetic_messages_and_original_pipeline(self) -> None:
        examples = [
            (0, "Besok jadi ketemu di perpustakaan? Aku bawa buku fisika yang kamu pinjam."),
            (1, "Selamat! Anda memenangkan hadiah Rp25 juta. Segera transfer biaya administrasi untuk mencairkan hadiah."),
            (2, "Promo spesial! Diskon 50% untuk pembelian paket internet 10 GB hari ini."),
        ]
        for expected, text in examples:
            with self.subTest(expected=expected):
                frame = self.engine.prepare(text)
                label = int(self.engine.pipeline.predict(frame)[0])
                result = self.engine.predict(text)
                self.assertEqual(result.label, label)
                self.assertEqual(result.label, expected)
                assert result.explanation is not None
                self.assertTrue(np.isfinite([item.contribution for item in result.explanation.contributions]).all())

    def test_url_is_a_structural_feature(self) -> None:
        prediction = self.engine.predict("Baca pengumuman di https://example.invalid.")
        self.assertTrue(prediction.structural_features.has_url)
        self.assertNotIn("example.invalid", prediction.model_dump_json())

    def test_execution_trace_invariants(self) -> None:
        prediction = self.engine.predict(
            "Promo spesial! Diskon 50% paket internet 10 GB, klik http://promo.invalid atau *363#."
        )
        trace = prediction.trace
        self.assertIsNotNone(trace)
        assert trace is not None
        self.assertLessEqual(len(trace.tokens), 16)
        self.assertIn("tok_url", trace.tokens)
        self.assertIn("tok_ussd", trace.tokens)
        self.assertEqual(len(trace.word_cells), 16)
        self.assertEqual(len(trace.char_cells), 16)
        self.assertEqual(len(trace.class_scores), 3)
        self.assertTrue(all(0.0 <= val <= 1.0 for val in trace.word_cells))
        self.assertTrue(all(0.0 <= val <= 1.0 for val in trace.char_cells))
        best_score = max(trace.class_scores, key=lambda item: item.score)
        self.assertEqual(best_score.label, prediction.label)


if __name__ == "__main__":
    unittest.main()
