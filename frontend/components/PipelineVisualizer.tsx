"use client";

import { useEffect, useState } from "react";
import { resultStates, type ClassScore, type Prediction } from "@/lib/api";
import { FeatureVectorStage } from "./pipeline/FeatureVectorStage";
import { StageOneToTwoConnector, StageTwoToThreeConnector } from "./pipeline/PipelineConnectors";
import { PipelineSteps } from "./pipeline/PipelineSteps";
import { SvmScoreStage } from "./pipeline/SvmScoreStage";
import { TokenStage } from "./pipeline/TokenStage";

const DEFAULT_WORD_CELLS = Array.from({ length: 16 }, (_, i) => ((i * 7) % 11) / 14);
const DEFAULT_CHAR_CELLS = Array.from({ length: 16 }, (_, i) => ((i * 5 + 3) % 11) / 14);
const DEFAULT_SCORES: ClassScore[] = [
  { label: 0, name: "Normal", score: 0 },
  { label: 1, name: "Penipuan", score: 0 },
  { label: 2, name: "Promosi", score: 0 },
];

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

  return (
    <section
      className="pipeline-viz"
      data-state={result ? resultStates[result.label] : "scanning"}
      data-stage={stage}
      aria-label="Visualisasi alur eksekusi model Linear SVM"
    >
      <PipelineSteps
        stage={stage}
        hasResult={Boolean(result)}
        onSelectStage={setStage}
        onReplay={() => setRunId((n) => n + 1)}
      />

      <div className="pipeline-stage-grid">
        <TokenStage active={stage >= 1} tokens={previewTokens} />
        <StageOneToTwoConnector flowing={stage >= 2} />
        <FeatureVectorStage
          active={stage >= 2}
          trace={trace}
          structuralFeatures={result?.structural_features}
          wordCells={trace?.word_cells ?? DEFAULT_WORD_CELLS}
          charCells={trace?.char_cells ?? DEFAULT_CHAR_CELLS}
        />
        <StageTwoToThreeConnector flowing={stage >= 3} />
        <SvmScoreStage
          stage={stage}
          scores={trace?.class_scores ?? DEFAULT_SCORES}
          predictedLabel={result?.label}
        />
      </div>
    </section>
  );
}
