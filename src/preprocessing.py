"""
Modul Preprocessing Teks SMS Berbahasa Indonesia untuk Proyek SpamGuard.

Menyediakan pipeline preprocessing yang reusable, transparan, dan dirancang khusus
untuk menjaga sinyal penting pada klasifikasi SMS 3 kelas:
    - 0: Normal
    - 1: Penipuan (Fraud)
    - 2: Promosi (Promo)

Prinsip desain berdasarkan audit dataset (`dataset_sms_spam_v1.csv` & `key_norm.csv`):
1. Melestarikan indikator struktural penting melalui token khusus:
   - Kode USSD (*363#, *123*88#) -> `tok_ussd`
   - Tautan / URL (http://..., www..., tsel.me/...) -> `tok_url`
   - Nomor telepon / kontak (+628..., 08..., 021...) -> `tok_phone`
2. Mempertahankan angka nominal uang, persentase, kuota, dan kode transaksi/PIN
   (tidak menghapus angka secara membabi buta).
3. Memisahkan tanda baca (termasuk underscore) dengan spasi agar kata tidak menempel
   (`100mnt/1hr` -> `100 menit 1 hari`, `PIN_PEMENANG` -> `pin pemenang`).
4. Menormalkan singkatan SMS secara sadar konteks (`u/` -> `untuk`, `a/n` -> `atas nama`,
   `plg yth` -> `pelanggan yang terhormat`, `jkt pst` -> `jakarta pusat`) serta menyaring
   entri `key_norm.csv` yang merusak konteks domain SMS (mis. `mb` -> `mbak`, `pk` -> `pakai`,
   `ma` -> `sama`, `b` -> `bb`).
5. Melestarikan kata negasi (`tidak`, `bukan`, `jangan`, `belum`, `tak`, `tanpa`, dll.)
   serta menghindari penghapusan stopword berlebihan dan stemming agresif secara default.
"""

from __future__ import annotations

import argparse
import json
import re
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Sequence, Tuple

import pandas as pd

# ---------------------------------------------------------------------------
# Konstanta Label & Path Default
# ---------------------------------------------------------------------------
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_KEY_NORM_PATH = PROJECT_ROOT / "data" / "reference" / "key_norm.csv"

LABEL_NAMES: Dict[int, str] = {
    0: "Normal",
    1: "Penipuan",
    2: "Promosi",
}

LABEL_TO_ID: Dict[str, int] = {
    "normal": 0,
    "penipuan": 1,
    "fraud": 1,
    "promo": 2,
    "promosi": 2,
}

# Sentinel internal saat pembersihan tanda baca agar `tok_*` tidak terpecah
_SENTINEL_TO_TOKEN: Dict[str, str] = {
    "zzzussdz": "tok_ussd",
    "zzzurlz": "tok_url",
    "zzzphonez": "tok_phone",
}

# ---------------------------------------------------------------------------
# Daftar Kata Negasi & Stopword Aman (Negation-Safe & Domain-Safe)
# ---------------------------------------------------------------------------
NEGATION_WORDS = frozenset(
    {
        "tidak",
        "bukan",
        "jangan",
        "belum",
        "tak",
        "tanpa",
        "tiada",
        "tdk",
        "bkn",
        "jgn",
        "blm",
        "gak",
        "ga",
        "enggak",
        "engga",
        "nggak",
        "ngga",
        "gaada",
        "gabisa",
        "gajadi",
        "gaperlu",
        "gausah",
        "gatau",
        "anti",
        "kurang",
    }
)

# Stopword konservatif: hanya kata sambung/partikel gramatikal murni yang
# minim kontribusi diskriminatif antar kelas, sambil mempertahankan kata negasi,
# kata ganti orang (anda/saya/kamu/kami), kata ajakan/imperatif, dan kata waktu.
SAFE_INDONESIAN_STOPWORDS = frozenset(
    {
        "yang",
        "dan",
        "atau",
        "di",
        "ke",
        "dari",
        "pada",
        "dengan",
        "untuk",
        "ini",
        "itu",
        "adalah",
        "sebagai",
        "karena",
        "jika",
        "kalau",
        "bila",
        "saat",
        "ketika",
        "agar",
        "supaya",
        "serta",
        "tersebut",
        "terhadap",
        "oleh",
        "bagi",
        "bahwa",
        "secara",
        "hingga",
        "sampai",
        "antara",
        "dalam",
        "nya",
        "lah",
        "kah",
        "pun",
        "tah",
        "ya",
        "yah",
        "nih",
        "tuh",
        "sih",
        "deh",
        "dong",
        "kok",
        "mah",
        "eh",
        "oh",
        "oi",
        "si",
        "para",
        "suatu",
        "sebuah",
    }
) - NEGATION_WORDS

# Entri `key_norm.csv` yang diblokir karena menyebabkan kesalahan makna pada domain SMS.
KEY_NORM_BLOCKLIST = frozenset(
    {
        "mb",   # dalam SMS berarti MegaByte (bukan 'mbak'; 'mba' tetap menjadi 'mbak')
        "b",    # dalam SMS bisa berupa kelas/ruangan/nilai (bukan 'bb')
        "pk",   # dalam SMS sering berarti 'pukul' atau 'pak' (bukan 'pakai')
        "ma",   # dalam SMS penipuan sering berarti 'mama' (bukan 'sama')
        "pg",   # ambigu ('pilihan ganda' / konteks singkat, bukan selalu 'pagi')
        "kw",   # barang tiruan/KW (bukan 'kau')
        "g",    # terlalu pendek & muncul dalam segmen tautan/teks (bukan selalu 'tidak')
        "pcr",  # nilai di key_norm.csv korup ('[acar')
        "trf",  # di key_norm.csv -> 'tarif', padahal di SMS perbankan/penipuan = 'transfer'
    }
)

# Override pemetaan agar singkatan penting SMS konsisten dan akurat
CUSTOM_SMS_OVERRIDES: Dict[str, str] = {
    "discon": "diskon",
    "discond": "diskon",
    "disc": "diskon",
    "discount": "diskon",
    "hrga": "harga",
    "hrg": "harga",
    "rbu": "ribu",
    "rb": "ribu",
    "jta": "juta",
    "jt": "juta",
    "mnt": "menit",
    "mgg": "minggu",
    "mggu": "minggu",
    "bln": "bulan",
    "thn": "tahun",
    "hr": "hari",
    "hri": "hari",
    "dptkn": "dapatkan",
    "dptkan": "dapatkan",
    "mendpt": "mendapat",
    "mdpt": "mendapat",
    "mendptkan": "mendapatkan",
    "mndptkan": "mendapatkan",
    "trf": "transfer",
    "rek": "rekening",
    "norek": "nomor rekening",
    "pmnang": "pemenang",
    "slmt": "selamat",
    "smlt": "selamat",
    "slamat": "selamat",
    "info": "informasi",
    "plgn": "pelanggan",
    "custumer": "customer",
    "vchr": "voucher",
    "smsin": "sms",
    "wkt": "waktu",
    "sekrang": "sekarang",
    "skrng": "sekarang",
    "skrg": "sekarang",
    "sblm": "sebelum",
    "stlh": "setelah",
    "trmksh": "terimakasih",
    "mksh": "terimakasih",
    "makasih": "terimakasih",
    "trx": "transaksi",
    "min": "minimal",
    "max": "maksimal",
    "ket": "ketentuan",
    "ongkir": "ongkos kirim",
    "krm": "kirim",
    "krimkn": "kirimkan",
    "hub": "hubungi",
    "kelik": "klik",
    "bhs": "bahasa",
    "nrml": "normal",
    "smua": "semua",
    "sgra": "segera",
    "sgr": "segera",
    "sdh": "sudah",
    "udh": "sudah",
    "tlong": "tolong",
    "tlng": "tolong",
    "mhn": "mohon",
    "bpk": "bapak",
    "bpa": "bapak",
    "utk": "untuk",
    "dgn": "dengan",
    "dg": "dengan",
    "dpt": "dapat",
    "tdk": "tidak",
    "gak": "tidak",
    "ga": "tidak",
    "enggak": "tidak",
    "engga": "tidak",
    "nggak": "tidak",
    "ngga": "tidak",
    "jgn": "jangan",
    "blm": "belum",
    "bkn": "bukan",
    "klo": "kalau",
    "kalo": "kalau",
    "yg": "yang",
    "yth": "yang terhormat",
    "dr": "dari",
    "dri": "dari",
    "rp": "rupiah",
}

# ---------------------------------------------------------------------------
# Pola Regex Entitas & Karakteristik SMS (Single Source of Truth untuk EDA)
# ---------------------------------------------------------------------------
USSD_REGEX = re.compile(r"\*\d+(?:\*[a-zA-Z0-9]+)*#|\*\d{3,}\*")

URL_REGEX = re.compile(
    r"(?:"
    r"https?(?::|;|)//[^\s<>\"',;)]+|"
    r"www\.[a-z0-9\-]+(?:\.[a-z0-9\-]+)+(?:/[^\s<>\"',;)]*)?|"
    r"\b[a-z0-9][a-z0-9\-]*(?:\.[a-z0-9\-]+)*\.(?:co\.id|com|tk|net|org|ly|gl|webnode\.com|blogspot\.com|jimdo\.com|webs\.com|juplo\.com)(?:/[^\s<>\"',;)]*)?|"
    r"\b[a-z0-9][a-z0-9\-]*\.me/[^\s<>\"',;)]+"
    r")",
    re.IGNORECASE,
)

PHONE_REGEX = re.compile(
    r"(?:"
    r"(?<![\d\-/])(?:\+?62|00\d{0,3}62|0)[\-\.\s]?8(?:[\d\-\.\s]{6,13}\d|[\d\-\.]{3,10}[x×\*]{2,}|\.\.\.[x×\*]{2,})(?!\d)|"
    r"(?<![A-Za-z0-9\-/])02\d[\-\.\s]?\d{3,4}[\-\.\s]?\d{3,5}(?!\d)"
    r")",
    re.IGNORECASE,
)

MONEY_REGEX = re.compile(
    r"(?:rp\.?\s*\d[\d\.,]*(?:\s*(?:rb|rbu|ribu|jt|jta|juta|miliar|milyar|k)\b)?|"
    r"\b\d+(?:[\.,]\d+)?\s*(?:rb|rbu|ribu|jt|jta|juta|miliar|milyar)\b)",
    re.IGNORECASE,
)

PROMO_KEYWORD_REGEX = re.compile(
    r"\b(?:promo|diskon|disc|discon|discount|gratis|free|bonus|extra|ekstra|kuota|"
    r"hemat|murah|cashback|voucher|vchr|spesial|special|paket|flash|poin|buruan|terbatas|s&k)\b",
    re.IGNORECASE,
)

FRAUD_PATTERN_REGEX = re.compile(
    r"\b(?:menang|pemenang|pmnang|hadiah|undian|pin|cek\s+tunai|transfer|trf|"
    r"rekening|rek|norek|a/n|blokir|togel|mahar|jatuh\s+tempo|resmi|keputusan\s+resmi|"
    r"dana\s+tunai|kta|pinjaman|ijazah)\b",
    re.IGNORECASE,
)

# Pola kontekstual sebelum tanda baca dihapus
CONTEXTUAL_PHRASE_PATTERNS: Tuple[Tuple[re.Pattern, str], ...] = (
    (re.compile(r"\bplg(?:n)?\s*[/\s]+yth\b", re.IGNORECASE), " pelanggan yang terhormat "),
    (re.compile(r"\bpelanggan\s+yth\b", re.IGNORECASE), " pelanggan yang terhormat "),
    (re.compile(r"\bjkt\s+pst\b", re.IGNORECASE), " jakarta pusat "),
    (re.compile(r"\bjkt\s+brt\b", re.IGNORECASE), " jakarta barat "),
    (re.compile(r"\bjkt\s+slt\b", re.IGNORECASE), " jakarta selatan "),
    (re.compile(r"\bjkt\s+tmr\b", re.IGNORECASE), " jakarta timur "),
    (re.compile(r"\bjkt\s+utr\b", re.IGNORECASE), " jakarta utara "),
    (re.compile(r"\bu\s*[/\\]\s*", re.IGNORECASE), " untuk "),
    (re.compile(r"\ba\s*/\s*n\b\.?|\ba\.n\b\.?|\ban\.", re.IGNORECASE), " atas nama "),
    (re.compile(r"\bs\s*[/\.]\s*d\b", re.IGNORECASE), " sampai dengan "),
    (re.compile(r"\bs\s*&\s*k\b", re.IGNORECASE), " syarat dan ketentuan "),
)

UNIT_SUFFIX_REGEX = re.compile(
    r"(?<=\d)(rb|rbu|ribu|jt|jta|juta|gb|mb|kb|hr|hari|bln|bulan|thn|tahun|mnt|menit|jam|mgg|minggu)\b",
    re.IGNORECASE,
)
THOUSAND_SEP_REGEX = re.compile(r"(?<=\d)[.,](?=\d{3}\b)")
RP_PREFIX_REGEX = re.compile(r"\brp\.?\s*(?=\d)", re.IGNORECASE)


def load_key_norm_dictionary(
    csv_path: Path | str = DEFAULT_KEY_NORM_PATH,
    blocklist: Iterable[str] = KEY_NORM_BLOCKLIST,
    overrides: Optional[Dict[str, str]] = None,
) -> Tuple[Dict[str, str], Dict[str, int]]:
    """
    Memuat dan mensanitasi kamus normalisasi `key_norm.csv`.

    Melakukan pembersihan karakter aneh (`\\n`, `[`, `]`, `*`) pada entri kamus,
    memblokir entri ambigu untuk konteks SMS, dan menerapkan override domain SMS.

    Returns:
        Tuple `(mapping_dict, audit_stats)` berisi kamus akhir dan ringkasan audit.
    """
    path = Path(csv_path)
    df = pd.read_csv(path)
    blocked = {b.strip().lower() for b in blocklist}
    mapping: Dict[str, str] = {}
    sanitized_count = 0
    skipped_blocklist = 0

    for _, row in df.iterrows():
        raw_k = str(row["singkat"])
        raw_v = str(row["hasil"])
        k = raw_k.strip().lower()
        v_clean = re.sub(r"[\[\]\*\n\r]", "", raw_v).strip().lower()

        if raw_k != k or raw_v != v_clean:
            sanitized_count += 1

        if not k or not v_clean or " " in k or k in blocked:
            if k in blocked:
                skipped_blocklist += 1
            continue

        mapping[k] = v_clean

    applied_overrides = CUSTOM_SMS_OVERRIDES if overrides is None else overrides
    for k, v in applied_overrides.items():
        mapping[k.lower().strip()] = v.lower().strip()

    stats = {
        "raw_entries": int(len(df)),
        "sanitized_entries": int(sanitized_count),
        "blocked_entries": int(skipped_blocklist),
        "final_entries": int(len(mapping)),
    }
    return mapping, stats


@dataclass
class SMSPreprocessor:
    """
    Pipeline preprocessing SMS berbahasa Indonesia yang modular dan reusable.

    Tahapan:
        1. Unicode cleaning & case folding
        2. Pelestarian entitas penting (`tok_ussd`, `tok_url`, `tok_phone`)
        3. Pemisahan nominal/satuan dan pembersihan tanda baca tanpa menempelkan kata
        4. Normalisasi frase kontekstual & kamus `key_norm.csv` tersanitasi
        5. Tokenisasi
        6. Stopword removal opsional (aman terhadap negasi & kata kunci domain)
        7. Stemming Sastrawi opsional (default False agar tidak over-stemming)
    """

    key_norm_path: Path | str = DEFAULT_KEY_NORM_PATH
    preserve_entities: bool = True
    keep_numbers: bool = True
    apply_normalization: bool = True
    remove_stopwords: bool = True
    use_stemming: bool = False
    stopwords: frozenset[str] = SAFE_INDONESIAN_STOPWORDS
    key_norm_map: Dict[str, str] = field(init=False)
    key_norm_stats: Dict[str, int] = field(init=False)
    _stemmer: Optional[object] = field(init=False, default=None)

    def __post_init__(self) -> None:
        self.key_norm_map, self.key_norm_stats = load_key_norm_dictionary(self.key_norm_path)
        if self.use_stemming:
            try:
                from Sastrawi.Stemmer.StemmerFactory import StemmerFactory  # type: ignore

                self._stemmer = StemmerFactory().create_stemmer()
            except ImportError as exc:
                raise ImportError(
                    "use_stemming=True membutuhkan pustaka Sastrawi. "
                    "Pasang dengan `pip install Sastrawi` atau gunakan use_stemming=False."
                ) from exc

    def clean_and_preserve_entities(self, text: str) -> str:
        """Menormalkan Unicode, melindungi entitas USSD/URL/Telepon, dan membersihkan tanda baca."""
        if not isinstance(text, str):
            text = "" if pd.isna(text) else str(text)

        # Normalisasi Unicode (hilangkan \xa0, kutipan melengkung, dll.)
        text = unicodedata.normalize("NFKC", text)
        text = text.replace("\u00a0", " ")

        # Case folding
        text = text.lower().strip()

        # Pelestarian entitas secara berurutan agar tidak saling tumpang tindih
        if self.preserve_entities:
            text = USSD_REGEX.sub(" zzzussdz ", text)
            text = URL_REGEX.sub(" zzzurlz ", text)
            text = PHONE_REGEX.sub(" zzzphonez ", text)
        else:
            text = USSD_REGEX.sub(" ", text)
            text = URL_REGEX.sub(" ", text)
            text = PHONE_REGEX.sub(" ", text)

        # Pemetaan frase kontekstual sebelum tanda baca dipecah
        for pattern, replacement in CONTEXTUAL_PHRASE_PATTERNS:
            text = pattern.sub(replacement, text)

        # Normalisasi pemisah ribuan (`50,000` / `25.000` -> `50000` / `25000`)
        text = THOUSAND_SEP_REGEX.sub("", text)

        # Pisahkan `Rp` dan satuan yang menempel dengan angka
        text = RP_PREFIX_REGEX.sub(" rupiah ", text)
        text = UNIT_SUFFIX_REGEX.sub(r" \1", text)

        if not self.keep_numbers:
            text = re.sub(r"\b\d+\b", " ", text)

        # Ganti seluruh karakter non-alfanumerik (termasuk tanda baca & underscore) dengan spasi
        # PENTING: diganti spasi, bukan string kosong, agar kata seperti `kuota&beli` tidak menempel!
        text = re.sub(r"[^a-z0-9\s]", " ", text)
        text = re.sub(r"\s+", " ", text).strip()

        # Kembalikan token entitas standar
        if self.preserve_entities:
            for sentinel, token_name in _SENTINEL_TO_TOKEN.items():
                text = text.replace(sentinel, token_name)

        return text

    def normalize_tokens(self, tokens: Sequence[str]) -> List[str]:
        """Menormalkan daftar token menggunakan kamus `key_norm.csv` tersanitasi."""
        if not self.apply_normalization:
            return list(tokens)

        normalized: List[str] = []
        for tok in tokens:
            if tok.startswith("tok_"):
                normalized.append(tok)
                continue
            mapped = self.key_norm_map.get(tok, tok)
            for part in mapped.split():
                clean_part = re.sub(r"[^a-z0-9_]", "", part)
                if clean_part:
                    normalized.append(clean_part)
        return normalized

    def filter_stopwords(self, tokens: Sequence[str]) -> List[str]:
        """Menghapus stopword konservatif sambil menjaga kata negasi dan entitas."""
        if not self.remove_stopwords:
            return list(tokens)
        return [
            tok
            for tok in tokens
            if tok.startswith("tok_") or tok in NEGATION_WORDS or tok not in self.stopwords
        ]

    def stem_tokens(self, tokens: Sequence[str]) -> List[str]:
        """Melakukan stemming opsional menggunakan Sastrawi (skip token entitas & angka)."""
        if not self.use_stemming or self._stemmer is None:
            return list(tokens)
        result: List[str] = []
        for tok in tokens:
            if tok.startswith("tok_") or tok.isdigit():
                result.append(tok)
            else:
                result.append(self._stemmer.stem(tok))
        return result

    def tokenize(self, text: str) -> List[str]:
        """Memecah teks bersih menjadi daftar token."""
        return [t for t in text.split() if t]

    def transform_single(self, text: str, return_intermediate: bool = False):
        """
        Menjalankan seluruh tahapan preprocessing pada satu teks SMS.

        Args:
            text: Teks SMS mentah.
            return_intermediate: Jika True, mengembalikan dict berisi hasil tiap tahap.
        """
        cleaned = self.clean_and_preserve_entities(text)
        tokens_clean = self.tokenize(cleaned)
        tokens_norm = self.normalize_tokens(tokens_clean)
        tokens_no_stop = self.filter_stopwords(tokens_norm)
        tokens_final = self.stem_tokens(tokens_no_stop)

        # Fallback aman: jika teks hanya terdiri dari stopword konservatif dan menjadi kosong,
        # pertahankan token ternormalisasi agar tidak menghasilkan baris kosong/NaN.
        if not tokens_final and tokens_norm:
            tokens_final = tokens_norm
        elif not tokens_final and tokens_clean:
            tokens_final = tokens_clean

        final_text = " ".join(tokens_final).strip()
        if not return_intermediate:
            return final_text

        return {
            "teks_cleaning": cleaned,
            "teks_normalized": " ".join(tokens_norm).strip(),
            "teks_clean": final_text,
            "tokens": tokens_final,
        }

    def transform(self, texts: Iterable[str]) -> List[str]:
        """Menjalankan preprocessing pada koleksi teks."""
        return [self.transform_single(t) for t in texts]


def extract_message_characteristics(series: pd.Series) -> pd.DataFrame:
    """
    Mengekstrak fitur karakteristik pesan mentah untuk kebutuhan EDA & audit kualitas.
    """
    s = series.fillna("").astype(str)
    no_ussd = s.apply(lambda x: USSD_REGEX.sub(" ", x))
    no_ussd_url = no_ussd.apply(lambda x: URL_REGEX.sub(" ", x))

    out = pd.DataFrame(index=series.index)
    out["char_len"] = s.str.len()
    out["word_len"] = s.str.split().str.len()
    out["has_ussd"] = s.apply(lambda x: bool(USSD_REGEX.search(x)))
    out["has_url"] = no_ussd.apply(lambda x: bool(URL_REGEX.search(x)))
    out["has_phone"] = no_ussd_url.apply(lambda x: bool(PHONE_REGEX.search(x)))
    out["has_money"] = s.apply(lambda x: bool(MONEY_REGEX.search(x)))
    out["has_digit"] = s.str.contains(r"\d", regex=True)
    out["digit_count"] = s.str.count(r"\d")
    out["has_promo_kw"] = s.apply(lambda x: bool(PROMO_KEYWORD_REGEX.search(x)))
    out["has_fraud_kw"] = s.apply(lambda x: bool(FRAUD_PATTERN_REGEX.search(x)))
    out["has_exclamation"] = s.str.contains("!", regex=False)
    out["exclamation_count"] = s.str.count("!")
    out["has_question"] = s.str.contains("?", regex=False)
    out["question_count"] = s.str.count(r"\?")
    out["caps_word_count"] = s.str.count(r"\b[A-Z]{3,}\b")
    out["has_caps_word"] = out["caps_word_count"] > 0
    out["upper_char_ratio"] = s.apply(
        lambda x: sum(1 for c in x if c.isupper()) / max(sum(1 for c in x if c.isalpha()), 1)
    )
    out["has_anonym_nama"] = s.str.contains(r"\bnama\d+\b", case=False, regex=True)
    return out


def preprocess_dataframe(
    df: pd.DataFrame,
    text_col: str = "teks",
    label_col: str = "label",
    preprocessor: Optional[SMSPreprocessor] = None,
) -> pd.DataFrame:
    """
    Menghasilkan DataFrame bersih siap serah terima dengan melestarikan kolom asli,
    kolom hasil preprocessing (`teks_normalized`, `teks_clean`), panjang token,
    flag entitas, serta penanda duplikat.
    """
    if preprocessor is None:
        preprocessor = SMSPreprocessor()

    result = df.copy()
    result["label_name"] = result[label_col].map(LABEL_NAMES)

    intermediates = [preprocessor.transform_single(t, return_intermediate=True) for t in result[text_col]]
    result["teks_normalized"] = [item["teks_normalized"] for item in intermediates]
    result["teks_clean"] = [item["teks_clean"] for item in intermediates]
    result["token_count_clean"] = [len(item["tokens"]) for item in intermediates]

    chars = extract_message_characteristics(result[text_col])
    for col in ["char_len", "word_len", "has_url", "has_phone", "has_ussd", "has_money", "has_digit", "has_anonym_nama"]:
        result[col] = chars[col]

    result["is_exact_duplicate"] = result.duplicated(subset=[text_col, label_col], keep="first")
    return result


def evaluate_preprocessing_quality(
    raw_df: pd.DataFrame,
    processed_df: pd.DataFrame,
    reference_clean_df: Optional[pd.DataFrame] = None,
    preprocessor: Optional[SMSPreprocessor] = None,
) -> Dict[str, object]:
    """
    Mengevaluasi kualitas hasil preprocessing secara kuantitatif untuk audit Anggota 1.
    """
    empty_clean = int((processed_df["teks_clean"].fillna("").str.strip() == "").sum())
    empty_norm = int((processed_df["teks_normalized"].fillna("").str.strip() == "").sum())
    labels_exact_match = bool((raw_df["label"].values == processed_df["label"].values).all())
    row_count_consistent = len(raw_df) == len(processed_df)
    unmapped_label_names = int(processed_df["label_name"].isna().sum())

    # Periksa apakah ada token rusak akibat `key_norm` (`mbak` yang berasal dari `mb`)
    raw_has_mb = raw_df["teks"].str.contains(r"\b\d*\s*mb\b", case=False, regex=True)
    clean_has_mbak = processed_df["teks_clean"].str.contains(r"\bmbak\b", case=False, regex=True)
    false_mbak_count = int((raw_has_mb & clean_has_mbak).sum())

    # Periksa apakah kata negasi tetap terjaga (kecualikan substring di dalam USSD/URL)
    raw_no_entities = (
        raw_df["teks"]
        .fillna("")
        .astype(str)
        .apply(lambda x: URL_REGEX.sub(" ", USSD_REGEX.sub(" ", x)))
    )
    neg_raw = raw_no_entities.str.contains(
        r"\b(?:tidak|tdk|bukan|bkn|jangan|jgn|belum|blm|gak|ga|enggak|engga|nggak|ngga|tanpa|tak)\b",
        case=False,
        regex=True,
    )
    neg_clean = processed_df["teks_clean"].str.contains(
        r"\b(?:tidak|bukan|jangan|belum|tanpa|tak|enggak|gak|nggak|anti|kurang)\b",
        case=False,
        regex=True,
    )
    neg_retained = int((neg_raw & neg_clean).sum())
    neg_total = int(neg_raw.sum())

    # Periksa pelestarian entitas
    tok_url_count = int(processed_df["teks_clean"].str.contains(r"\btok_url\b", regex=True).sum())
    tok_phone_count = int(processed_df["teks_clean"].str.contains(r"\btok_phone\b", regex=True).sum())
    tok_ussd_count = int(processed_df["teks_clean"].str.contains(r"\btok_ussd\b", regex=True).sum())
    rows_with_digits_clean = int(processed_df["teks_clean"].str.contains(r"\d", regex=True).sum())

    # Hitung kata yang mengalami normalisasi dari key_norm
    prep = preprocessor or SMSPreprocessor()
    norm_hits = 0
    for text in raw_df["teks"]:
        cleaned_tokens = prep.tokenize(prep.clean_and_preserve_entities(text))
        for tok in cleaned_tokens:
            if tok in prep.key_norm_map and prep.key_norm_map[tok] != tok:
                norm_hits += 1

    summary: Dict[str, object] = {
        "row_count_raw": int(len(raw_df)),
        "row_count_processed": int(len(processed_df)),
        "row_count_consistent": row_count_consistent,
        "labels_exact_match": labels_exact_match,
        "unmapped_label_names": unmapped_label_names,
        "empty_teks_clean": empty_clean,
        "empty_teks_normalized": empty_norm,
        "mean_token_count_raw": round(float(processed_df["word_len"].mean()), 2),
        "mean_token_count_clean": round(float(processed_df["token_count_clean"].mean()), 2),
        "negation_rows_raw": neg_total,
        "negation_rows_retained_clean": neg_retained,
        "negation_retention_pct": round(100.0 * neg_retained / max(neg_total, 1), 2),
        "false_mb_to_mbak_count": false_mbak_count,
        "tok_url_preserved_rows": tok_url_count,
        "tok_phone_preserved_rows": tok_phone_count,
        "tok_ussd_preserved_rows": tok_ussd_count,
        "rows_with_digits_clean": rows_with_digits_clean,
        "token_normalization_replacements": int(norm_hits),
        "key_norm_audit": prep.key_norm_stats,
    }

    if reference_clean_df is not None and "clean_teks" in reference_clean_df.columns:
        ref_empty = int(
            (reference_clean_df["clean_teks"].isna() | (reference_clean_df["clean_teks"].fillna("").str.strip() == "")).sum()
        )
        ref_mbak = int(
            (
                raw_has_mb
                & reference_clean_df["clean_teks"].fillna("").str.contains(r"\bmbak\b", case=False, regex=True)
            ).sum()
        )
        ref_neg_retained = int(
            (
                neg_raw
                & reference_clean_df["clean_teks"].fillna("").str.contains(
                    r"\b(?:tidak|bukan|jangan|belum|tanpa|tak)\b", case=False, regex=True
                )
            ).sum()
        )
        summary["reference_comparison"] = {
            "reference_empty_rows": ref_empty,
            "reference_false_mb_to_mbak": ref_mbak,
            "reference_negation_rows_retained": ref_neg_retained,
            "reference_negation_retention_pct": round(100.0 * ref_neg_retained / max(neg_total, 1), 2),
            "reference_rows_with_digits": int(
                reference_clean_df["clean_teks"].fillna("").str.contains(r"\d", regex=True).sum()
            ),
        }

    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description="Jalankan pipeline preprocessing SpamGuard.")
    parser.add_argument(
        "--input",
        type=Path,
        default=PROJECT_ROOT / "data" / "raw" / "dataset_sms_spam_v1.csv",
        help="Path dataset mentah CSV (kolom teks dan label).",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=PROJECT_ROOT / "data" / "processed" / "dataset_sms_spam_clean.csv",
        help="Path output CSV hasil preprocessing.",
    )
    parser.add_argument(
        "--key-norm",
        type=Path,
        default=DEFAULT_KEY_NORM_PATH,
        help="Path kamus normalisasi key_norm.csv.",
    )
    parser.add_argument(
        "--reference-clean",
        type=Path,
        default=PROJECT_ROOT / "data" / "reference" / "clean_data.csv",
        help="Path opsional hasil preprocessing referensi lama untuk evaluasi komparatif.",
    )
    parser.add_argument(
        "--summary-json",
        type=Path,
        default=PROJECT_ROOT / "data" / "processed" / "preprocessing_quality_summary.json",
        help="Path output ringkasan JSON pemeriksaan preprocessing.",
    )
    args = parser.parse_args()

    raw_df = pd.read_csv(args.input)
    preprocessor = SMSPreprocessor(key_norm_path=args.key_norm)
    processed_df = preprocess_dataframe(raw_df, preprocessor=preprocessor)

    args.output.parent.mkdir(parents=True, exist_ok=True)
    processed_df.to_csv(args.output, index=False, encoding="utf-8")

    ref_df = pd.read_csv(args.reference_clean) if args.reference_clean.exists() else None
    summary = evaluate_preprocessing_quality(raw_df, processed_df, reference_clean_df=ref_df, preprocessor=preprocessor)

    if args.summary_json:
        args.summary_json.parent.mkdir(parents=True, exist_ok=True)
        args.summary_json.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")

    print("Preprocessing selesai:", args.output)
    print(json.dumps(summary, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
