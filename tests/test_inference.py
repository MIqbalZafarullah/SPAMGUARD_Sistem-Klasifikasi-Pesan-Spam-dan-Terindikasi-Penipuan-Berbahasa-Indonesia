import csv
from pathlib import Path
import re
import unittest

import numpy as np

from backend.inference import InferenceEngine


class InferenceTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.engine = InferenceEngine()

    def test_training_feature_parity(self):
        root = Path(__file__).resolve().parents[1]
        with (root / "data/processed/dataset_sms_spam_clean.csv").open(encoding="utf-8", newline="") as stream:
            for row in csv.DictReader(stream):
                result = self.engine.prepare(row["teks"]).iloc[0]
                expected_text = re.sub(r"\bnama\d+\b", " ", row["teks_clean"]).lower()
                self.assertEqual(result[self.engine.text_column], expected_text)
                for name in self.engine.numeric_columns:
                    expected = row[name]
                    self.assertEqual(str(result[name]), expected, name)

    def test_synthetic_messages_and_original_pipeline(self):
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
                self.assertTrue(np.isfinite([item.contribution for item in result.explanation.contributions]).all())

    def test_url_is_a_structural_feature(self):
        prediction = self.engine.predict("Baca pengumuman di https://example.invalid.")
        self.assertTrue(prediction.structural_features.has_url)
        self.assertNotIn("example.invalid", prediction.model_dump_json())


if __name__ == "__main__":
    unittest.main()
