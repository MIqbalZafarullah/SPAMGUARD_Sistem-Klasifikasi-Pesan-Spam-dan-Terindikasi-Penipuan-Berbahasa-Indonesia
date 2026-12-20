export const smsLabels = ["Normal", "Penipuan", "Promosi"] as const;
export const smsColors = ["#146c50", "#b42b28", "#9c6108"] as const;

export type DatasetPoint = {
  label: 0 | 1 | 2;
  characters: number;
  digitPercent: number;
  signals: number;
};

export const formatNumber = (value: number) => value.toLocaleString("id-ID", { maximumFractionDigits: 1 });
