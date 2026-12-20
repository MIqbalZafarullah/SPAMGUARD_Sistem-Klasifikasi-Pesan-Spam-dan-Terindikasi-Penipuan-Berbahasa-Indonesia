"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { resultStates, type Prediction } from "@/lib/api";

const STAGES = [
  { id: 1, code: "01", title: "Tokenisasi" },
  { id: 2, code: "02", title: "Matriks Fitur" },
  { id: 3, code: "03", title: "Linear SVM" },
  { id: 4, code: "04", title: "Argmax" },
] as const;

const STRUCTURAL_ITEMS = [
  { key: "has_url", label: "URL" },
  { key: "has_phone", label: "TELP" },
  { key: "has_ussd", label: "USSD" },
  { key: "has_money", label: "UANG" },
  { key: "has_digit", label: "ANGKA" },
] as const;

const CLASS_COLORS: Record<0 | 1 | 2, string> = {
  0: "#146c50",
  1: "#b42b28",
  2: "#9c6108",
};

type Props = {
  rawText: string;
  pending: boolean;
  result: Prediction | null;
};

export function PipelineVisualizer({ rawText, pending, result }: Props) {
  const [stage, setStage] = useState(0);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (pending) {
      const t0 = window.setTimeout(() => setStage(1), 0);
      const t1 = window.setTimeout(() => setStage(2), reduced ? 0 : 280);
      return () => {
        window.clearTimeout(t0);
        window.clearTimeout(t1);
      };
    }

    if (!result) {
      const t0 = window.setTimeout(() => setStage(0), 0);
      return () => window.clearTimeout(t0);
    }

    if (reduced) {
      const t0 = window.setTimeout(() => setStage(4), 0);
      return () => window.clearTimeout(t0);
    }

    const timers = [
      window.setTimeout(() => setStage(1), 30),
      window.setTimeout(() => setStage(2), 420),
      window.setTimeout(() => setStage(3), 860),
      window.setTimeout(() => setStage(4), 1320),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [pending, result, runId]);

  if (!pending && !result) return null;

  const trace = result?.trace;
  const previewTokens = trace?.tokens?.length
    ? trace.tokens
    : rawText.trim().toLowerCase().split(/\s+/).slice(0, 12);

  const wordCells = trace?.word_cells ?? Array.from({ length: 16 }, (_, i) => ((i * 7) % 11) / 14);
  const charCells = trace?.char_cells ?? Array.from({ length: 16 }, (_, i) => ((i * 5 + 3) % 11) / 14);
  const scores = trace?.class_scores ?? [
    { label: 0 as const, name: "Normal", score: 0 },
    { label: 1 as const, name: "Penipuan", score: 0 },
    { label: 2 as const, name: "Promosi", score: 0 },
  ];
  const scoreValues = scores.map((s) => s.score);
  const minScore = Math.min(...scoreValues);
  const maxScore = Math.max(...scoreValues);
  const scoreSpan = Math.max(maxScore - minScore, 0.25);
  const stateAttr = result ? resultStates[result.label] : "scanning";

  return (
    <section
      className="pipeline-viz"
      data-state={stateAttr}
      data-stage={stage}
      aria-label="Visualisasi alur eksekusi model Linear SVM"
    >
      <div className="pipeline-top">
        <div className="pipeline-steps" role="group" aria-label="Tahap eksekusi model">
          {STAGES.map((item) => {
            const active = stage >= item.id;
            const current = stage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`pipeline-step${active ? " is-done" : ""}${current ? " is-current" : ""}`}
                onClick={() => result && setStage(item.id)}
                disabled={!result}
              >
                <span className="step-code">{item.code}</span>
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>
        {result && (
          <button
            type="button"
            className="pipeline-replay"
            onClick={() => setRunId((n) => n + 1)}
          >
            <RotateCcw size={13} aria-hidden="true" />
            Putar ulang
          </button>
        )}
      </div>

      <div className="pipeline-stage-grid">
        {/* STAGE 1: TOKENS */}
        <div className={`viz-layer${stage >= 1 ? " is-active" : ""}`}>
          <div className="viz-layer-head">
            <span className="viz-layer-code">01 · PREPROCESSOR</span>
            <span className="viz-layer-meta">{previewTokens.length} token</span>
          </div>
          <div className="viz-token-cloud">
            {previewTokens.slice(0, 12).map((tok, idx) => {
              const isEntity = tok.startsWith("tok_");
              return (
                <span
                  key={`${tok}-${idx}`}
                  className={`viz-token${isEntity ? " is-entity" : ""}`}
                  style={{ transitionDelay: `${Math.min(idx * 28, 280)}ms` }}
                >
                  {tok}
                </span>
              );
            })}
          </div>
        </div>

        {/* SVG CONNECTOR 1 -> 2 */}
        <svg className={`viz-connector${stage >= 2 ? " is-flowing" : ""}`} viewBox="0 0 48 150" preserveAspectRatio="none" aria-hidden="true">
          <path className="viz-wire" d="M 0 75 C 22 75, 22 28, 48 28" />
          <path className="viz-wire" d="M 0 75 L 48 75" />
          <path className="viz-wire" d="M 0 75 C 22 75, 22 122, 48 122" />
          <path className="viz-pulse" d="M 0 75 C 22 75, 22 28, 48 28" />
          <path className="viz-pulse viz-pulse-d1" d="M 0 75 L 48 75" />
          <path className="viz-pulse viz-pulse-d2" d="M 0 75 C 22 75, 22 122, 48 122" />
        </svg>

        {/* STAGE 2: 3-BRANCH FEATURE MATRIX */}
        <div className={`viz-layer${stage >= 2 ? " is-active" : ""}`}>
          <div className="viz-layer-head">
            <span className="viz-layer-code">02 · VEKTOR FITUR</span>
            <span className="viz-layer-meta">3 cabang</span>
          </div>

          <div className="viz-tensor-stack">
            <div className="viz-tensor-row">
              <div className="viz-tensor-meta">
                <span>Word TF-IDF (1–2g)</span>
                <strong>{trace ? `${trace.word_active_count} aktif` : "…"}</strong>
              </div>
              <div className="viz-heat-strip" aria-hidden="true">
                {wordCells.map((val, i) => (
                  <span
                    key={i}
                    className="viz-cell"
                    style={{
                      opacity: stage >= 2 ? Math.max(0.14, val) : 0.08,
                      transitionDelay: `${i * 18}ms`,
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="viz-tensor-row">
              <div className="viz-tensor-meta">
                <span>Char TF-IDF (3–5g)</span>
                <strong>{trace ? `${trace.char_active_count} aktif` : "…"}</strong>
              </div>
              <div className="viz-heat-strip" aria-hidden="true">
                {charCells.map((val, i) => (
                  <span
                    key={i}
                    className="viz-cell viz-cell-char"
                    style={{
                      opacity: stage >= 2 ? Math.max(0.14, val) : 0.08,
                      transitionDelay: `${80 + i * 18}ms`,
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="viz-tensor-row">
              <div className="viz-tensor-meta">
                <span>Struktural (7 fitur)</span>
                <strong>{result ? `${result.structural_features.word_len} kata` : "…"}</strong>
              </div>
              <div className="viz-flag-strip">
                {STRUCTURAL_ITEMS.map(({ key, label }) => {
                  const on = Boolean(result?.structural_features[key]);
                  return (
                    <span key={key} className={`viz-flag${on && stage >= 2 ? " is-on" : ""}`}>
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* SVG CONNECTOR 2 -> 3 */}
        <svg className={`viz-connector${stage >= 3 ? " is-flowing" : ""}`} viewBox="0 0 48 150" preserveAspectRatio="none" aria-hidden="true">
          <path className="viz-wire" d="M 0 28 C 24 28, 24 34, 48 34" />
          <path className="viz-wire" d="M 0 28 C 24 28, 24 75, 48 75" />
          <path className="viz-wire" d="M 0 75 C 24 75, 24 34, 48 34" />
          <path className="viz-wire" d="M 0 75 L 48 75" />
          <path className="viz-wire" d="M 0 75 C 24 75, 24 116, 48 116" />
          <path className="viz-wire" d="M 0 122 C 24 122, 24 75, 48 75" />
          <path className="viz-wire" d="M 0 122 C 24 122, 24 116, 48 116" />
          <path className="viz-pulse" d="M 0 28 C 24 28, 24 75, 48 75" />
          <path className="viz-pulse viz-pulse-d1" d="M 0 75 L 48 75" />
          <path className="viz-pulse viz-pulse-d2" d="M 0 122 C 24 122, 24 116, 48 116" />
        </svg>

        {/* STAGE 3 & 4: LINEAR SVM SCORES & ARGMAX */}
        <div className={`viz-layer${stage >= 3 ? " is-active" : ""}`}>
          <div className="viz-layer-head">
            <span className="viz-layer-code">03 · LINEAR SVM</span>
            <span className="viz-layer-meta">w·x + b</span>
          </div>
          <div className="viz-scores">
            {scores.map((item) => {
              const isWinner = stage >= 4 && result?.label === item.label;
              const widthPct = Math.max(12, Math.round(((item.score - minScore) / scoreSpan) * 88 + 12));
              const isPositive = item.score >= 0;
              return (
                <div
                  key={item.label}
                  className={`viz-score-row${isWinner ? " is-winner" : ""}`}
                >
                  <div className="viz-score-head">
                    <span className="viz-score-label">
                      <i style={{ background: CLASS_COLORS[item.label] }} aria-hidden="true" />
                      {item.name}
                    </span>
                    <span className="viz-score-val">
                      {result && stage >= 3
                        ? `${item.score >= 0 ? "+" : ""}${item.score.toFixed(2)}`
                        : "0.00"}
                    </span>
                  </div>
                  <div className="viz-score-track" aria-hidden="true">
                    <div
                      className={`viz-score-fill${isPositive ? " is-pos" : " is-neg"}`}
                      style={{
                        width: result && stage >= 3 ? `${widthPct}%` : "0%",
                        background: isWinner ? CLASS_COLORS[item.label] : undefined,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
