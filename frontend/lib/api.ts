export const MAX_CHARACTERS = 2000;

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

export type Prediction = {
  label: Label;
  display_label: string;
  model_name: string;
  structural_features: StructuralFeatures;
  explanation: {
    comparison_label: string;
    contributions: {
      kind: "word" | "character" | "structural";
      feature: string;
      contribution: number;
    }[];
  } | null;
  recommendation: string;
  disclaimer: string;
};

export const resultStates = { 0: "normal", 1: "fraud", 2: "promotion" } as const;
