export const smsLabels = ["Normal", "Penipuan", "Promosi"] as const;
export const smsColors = ["#187254", "#ae3a3d", "#95600f"] as const;

export type DatasetPoint = {
  label: 0 | 1 | 2;
  characters: number;
  digitPercent: number;
  signals: number;
};

export const formatNumber = (value: number) => value.toLocaleString("id-ID", { maximumFractionDigits: 1 });
