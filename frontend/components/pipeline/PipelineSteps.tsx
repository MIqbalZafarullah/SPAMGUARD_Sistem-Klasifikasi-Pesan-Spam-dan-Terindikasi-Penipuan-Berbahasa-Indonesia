"use client";

import { RotateCcw } from "lucide-react";

const STAGES = [
  { id: 1, code: "01", title: "Tokenisasi" },
  { id: 2, code: "02", title: "Matriks Fitur" },
  { id: 3, code: "03", title: "Linear SVM" },
  { id: 4, code: "04", title: "Argmax" },
] as const;

type PipelineStepsProps = {
  stage: number;
  hasResult: boolean;
  onSelectStage: (stage: number) => void;
  onReplay: () => void;
};

export function PipelineSteps({ stage, hasResult, onSelectStage, onReplay }: PipelineStepsProps) {
  return (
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
              onClick={() => hasResult && onSelectStage(item.id)}
              disabled={!hasResult}
            >
              <span className="step-code">{item.code}</span>
              <span>{item.title}</span>
            </button>
          );
        })}
      </div>
      {hasResult && (
        <button type="button" className="pipeline-replay" onClick={onReplay}>
          <RotateCcw size={13} aria-hidden="true" />
          Putar ulang
        </button>
      )}
    </div>
  );
}
