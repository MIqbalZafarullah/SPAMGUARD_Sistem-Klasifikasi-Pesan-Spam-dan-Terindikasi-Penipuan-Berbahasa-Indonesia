"use client";

import { ArrowRight, Check, LockKeyhole, ScanText, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { MAX_CHARACTERS, type Prediction } from "@/lib/api";
import { PipelineVisualizer } from "./PipelineVisualizer";
import { PredictionResult } from "./PredictionResult";

const examples = [
  { name: "Percakapan", color: "#146c50", text: "Besok jadi ketemu di perpustakaan? Aku bawa buku fisika yang kamu pinjam." },
  { name: "Penawaran", color: "#9c6108", text: "Promo spesial! Diskon 50% untuk pembelian paket internet 10 GB hari ini." },
  { name: "Hadiah", color: "#b42b28", text: "Selamat! Anda memenangkan hadiah Rp25 juta. Segera transfer biaya administrasi untuk mencairkan hadiah." },
];

export function AnalyzeMessage() {
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<Prediction | null>(null);
  const [error, setError] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const active = useRef<AbortController | null>(null);
  const count = Array.from(text).length;
  const tooLong = count > MAX_CHARACTERS;
  const valid = Boolean(text.trim()) && !tooLong;
  const ratio = Math.min(100, (count / MAX_CHARACTERS) * 100);

  useEffect(() => () => active.current?.abort(), []);

  useEffect(() => {
    if (result) document.getElementById("prediction-title")?.focus();
  }, [result]);

  function update(next: string) {
    active.current?.abort();
    active.current = null;
    setText(next);
    setResult(null);
    setError("");
    setPending(false);
  }

  function reset() {
    update("");
    input.current?.focus();
  }

  async function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || active.current) return;

    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]),
      });
      const payload = await response.json();
      if (active.current !== controller) return;
      if (!response.ok) throw new Error(payload.message);
      setResult(payload as Prediction);
    } catch (failure) {
      if (active.current !== controller) return;
      const message = failure instanceof Error && failure.name === "Error" && failure.message
        ? failure.message : "Permintaan gagal atau melewati batas waktu. Coba lagi.";
      setError(message);
    } finally {
      if (active.current === controller) {
        active.current = null;
        setPending(false);
      }
    }
  }

  return <section id="analisis" className="home" aria-labelledby="analisis-title" tabIndex={-1}>
    <header className="home-intro">
      <h1 id="analisis-title">Periksa pesan mencurigakan</h1>
      <p>Kenali indikasi penipuan dari isi SMS sebelum membuka tautan, membalas, atau mengirim uang.</p>
    </header>

    <form className="message-form" onSubmit={analyze} aria-label="Analisis pesan">
      <div className="form-heading">
        <label htmlFor="message"><ScanText size={18} aria-hidden="true" /> Isi pesan</label>
        {text && <button type="button" className="clear" onClick={reset}><X size={15} aria-hidden="true" /> Hapus</button>}
      </div>
      <textarea
        id="message"
        ref={input}
        value={text}
        placeholder="Tempel isi pesan di sini…"
        onChange={(event) => update(event.target.value)}
        spellCheck={false}
        aria-describedby={tooLong ? "counter length-error privacy-note" : "counter privacy-note"}
        aria-invalid={tooLong || undefined}
      />
      <div className="field-info">
        <span id="privacy-note"><LockKeyhole size={14} aria-hidden="true" /> Isi pesan tidak disimpan.</span>
        <span id="counter" className={tooLong ? "char-meter input-error" : "char-meter"}>
          <span className={tooLong ? "meter-bar meter-over" : "meter-bar"} aria-hidden="true">
            <i style={{ width: ratio + "%" }} />
          </span>
          {count.toLocaleString("id-ID")} / 2.000
        </span>
      </div>
      {tooLong && <p id="length-error" role="alert" className="input-error">Pesan melebihi 2.000 karakter.</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="form-actions">
        {!result ? (
          <button type="submit" className="primary-btn" disabled={!valid || pending}>
            {pending ? "Menganalisis…" : error ? "Coba lagi" : "Analisis pesan"}
            {!pending && <ArrowRight size={17} aria-hidden="true" />}
          </button>
        ) : (
          <span className="analyzed-note"><Check size={15} aria-hidden="true" /> Hasil ditampilkan di bawah</span>
        )}
        <div className="examples" aria-label="Contoh pesan">
          <span>Coba contoh</span>
          {examples.map((example) => (
            <button key={example.name} type="button" onClick={() => { update(example.text); input.current?.focus(); }}>
              <span className="example-dot" style={{ background: example.color }} aria-hidden="true" />
              {example.name}
            </button>
          ))}
        </div>
      </div>
      <div role="status" className="sr-only">{pending ? "Sedang menganalisis pesan." : ""}</div>
    </form>
    <PipelineVisualizer rawText={text} pending={pending} result={result} />
    {result && <PredictionResult result={result} reset={reset} />}
  </section>;
}
