import type { ExecutionTrace, StructuralFeatures } from "@/lib/api";

const STRUCTURAL_ITEMS = [
  { key: "has_url", label: "URL" },
  { key: "has_phone", label: "TELP" },
  { key: "has_ussd", label: "USSD" },
  { key: "has_money", label: "UANG" },
  { key: "has_digit", label: "ANGKA" },
] as const;

type FeatureVectorStageProps = {
  active: boolean;
  trace?: ExecutionTrace | null;
  structuralFeatures?: StructuralFeatures;
  wordCells: number[];
  charCells: number[];
};

export function FeatureVectorStage({
  active,
  trace,
  structuralFeatures,
  wordCells,
  charCells,
}: FeatureVectorStageProps) {
  return (
    <div className={`viz-layer${active ? " is-active" : ""}`}>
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
            {wordCells.map((val, idx) => (
              <span
                key={idx}
                className="viz-cell"
                style={{
                  opacity: active ? Math.max(0.14, val) : 0.08,
                  transitionDelay: `${idx * 18}ms`,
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
            {charCells.map((val, idx) => (
              <span
                key={idx}
                className="viz-cell viz-cell-char"
                style={{
                  opacity: active ? Math.max(0.14, val) : 0.08,
                  transitionDelay: `${80 + idx * 18}ms`,
                }}
              />
            ))}
          </div>
        </div>

        <div className="viz-tensor-row">
          <div className="viz-tensor-meta">
            <span>Struktural (7 fitur)</span>
            <strong>{structuralFeatures ? `${structuralFeatures.word_len} kata` : "…"}</strong>
          </div>
          <div className="viz-flag-strip">
            {STRUCTURAL_ITEMS.map(({ key, label }) => {
              const on = Boolean(structuralFeatures?.[key]);
              return (
                <span key={key} className={`viz-flag${on && active ? " is-on" : ""}`}>
                  {label}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
