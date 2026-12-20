export const MAX_CHARACTERS = 2000;
const PREDICT_TIMEOUT_MS = 12_000;

export type Label = 0 | 1 | 2;

export type StructuralFeatures = {
  char_len: number;
  word_len: number;
  has_url: boolean;
  has_phone: boolean;
  has_ussd: boolean;
  has_money: boolean;
  has_digit: boolean;
};

export type ClassScore = {
  label: Label;
  name: string;
  score: number;
};

export type ExecutionTrace = {
  tokens: string[];
  word_active_count: number;
  char_active_count: number;
  word_cells: number[];
  char_cells: number[];
  class_scores: ClassScore[];
};

export type FeatureContribution = {
  kind: "word" | "character" | "structural";
  feature: string;
  contribution: number;
};

export type ModelExplanation = {
  comparison_label: string;
  contributions: FeatureContribution[];
};

export type Prediction = {
  label: Label;
  display_label: string;
  model_name: string;
  structural_features: StructuralFeatures;
  explanation: ModelExplanation | null;
  trace?: ExecutionTrace | null;
  recommendation: string;
  disclaimer: string;
};

export type ApiErrorPayload = {
  code?: string;
  message?: string;
};

export class PredictionRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PredictionRequestError";
  }
}

export const resultStates = { 0: "normal", 1: "fraud", 2: "promotion" } as const;

export async function predictMessage(text: string, signal?: AbortSignal): Promise<Prediction> {
  const timeoutSignal = AbortSignal.timeout(PREDICT_TIMEOUT_MS);
  const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

  const response = await fetch("/api/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
    signal: combinedSignal,
  });

  const payload = (await response.json()) as Prediction | ApiErrorPayload;
  if (!response.ok) {
    const errorMessage = "message" in payload && typeof payload.message === "string" && payload.message
      ? payload.message
      : "Permintaan gagal atau melewati batas waktu. Coba lagi.";
    throw new PredictionRequestError(errorMessage);
  }
  return payload as Prediction;
}
