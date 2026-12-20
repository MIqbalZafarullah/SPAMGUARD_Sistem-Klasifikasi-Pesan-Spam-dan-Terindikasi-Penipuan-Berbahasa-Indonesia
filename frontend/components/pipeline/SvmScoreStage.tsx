import type { ClassScore, Label } from "@/lib/api";

const CLASS_COLORS: Record<Label, string> = {
  0: "#146c50",
  1: "#b42b28",
  2: "#9c6108",
};

type SvmScoreStageProps = {
  stage: number;
  scores: ClassScore[];
  predictedLabel?: Label;
};

export function SvmScoreStage({ stage, scores, predictedLabel }: SvmScoreStageProps) {
  const active = stage >= 3;
  const scoreValues = scores.map((item) => item.score);
  const minScore = Math.min(...scoreValues);
  const maxScore = Math.max(...scoreValues);
  const scoreSpan = Math.max(maxScore - minScore, 0.25);

  return (
    <div className={`viz-layer${active ? " is-active" : ""}`}>
      <div className="viz-layer-head">
        <span className="viz-layer-code">03 · LINEAR SVM</span>
        <span className="viz-layer-meta">w·x + b</span>
      </div>
      <div className="viz-scores">
        {scores.map((item) => {
          const isWinner = stage >= 4 && predictedLabel === item.label;
          const widthPct = Math.max(12, Math.round(((item.score - minScore) / scoreSpan) * 88 + 12));
          const hasPrediction = predictedLabel !== undefined;
          return (
            <div key={item.label} className={`viz-score-row${isWinner ? " is-winner" : ""}`}>
              <div className="viz-score-head">
                <span className="viz-score-label">
                  <i style={{ background: CLASS_COLORS[item.label] }} aria-hidden="true" />
                  {item.name}
                </span>
                <span className="viz-score-val">
                  {hasPrediction && active
                    ? `${item.score >= 0 ? "+" : ""}${item.score.toFixed(2)}`
                    : "0.00"}
                </span>
              </div>
              <div className="viz-score-track" aria-hidden="true">
                <div
                  className={`viz-score-fill${item.score >= 0 ? " is-pos" : " is-neg"}`}
                  style={{
                    width: hasPrediction && active ? `${widthPct}%` : "0%",
                    background: isWinner ? CLASS_COLORS[item.label] : undefined,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
