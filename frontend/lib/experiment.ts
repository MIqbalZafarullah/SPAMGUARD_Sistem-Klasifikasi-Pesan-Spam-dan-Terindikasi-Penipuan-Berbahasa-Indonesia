import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "csv-parse/sync";
import { smsLabels, type DatasetPoint } from "./dataset-space";

export const repoFile = (...parts: string[]) => path.join(process.cwd(), "..", ...parts);

async function csv(folder: string, file: string) {
  const source = await readFile(repoFile(...folder.split("/"), file), "utf8");
  return parse(source, { columns: true, bom: true, skip_empty_lines: true }) as Record<string, string>[];
}

export const percent = (value: number | string) =>
  Number(value).toLocaleString("id-ID", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export async function getMetrics() {
  const [models, classes, errors] = await Promise.all([
    csv("outputs/metrics", "model_comparison.csv"),
    csv("outputs/metrics", "chosen_classification_report.csv"),
    csv("outputs/metrics", "error_analysis.csv"),
  ]);

  const chosen = models.find((row) => row.model === "Linear SVM");
  if (!chosen) throw new Error("Metrik Linear SVM tidak ditemukan.");
  const errorsByPair = new Map<string, number>();
  for (const { true_label, predicted_label } of errors) {
    const pair = true_label + " → " + predicted_label;
    errorsByPair.set(pair, (errorsByPair.get(pair) ?? 0) + 1);
  }
  return { chosen, models, classes, errorsByPair, totalErrors: errors.length };
}

export async function getDataset() {
  const [rows, report] = await Promise.all([
    csv("data/processed", "dataset_sms_spam_clean.csv"),
    readFile(repoFile("outputs", "reports", "hasil_modeling.md"), "utf8"),
  ]);
  const modeledRows = Number(report.match(/Dataset pemodelan akhir: (\d+) baris/)?.[1]);
  if (!modeledRows) throw new Error("Jumlah dataset pemodelan tidak ditemukan.");
  const points: DatasetPoint[] = rows.map((row) => ({
    label: Number(row.label) as DatasetPoint["label"],
    characters: Number(row.char_len),
    digitPercent: (row.teks.match(/\p{Decimal_Number}/gu)?.length ?? 0) / Math.max(Number(row.char_len), 1) * 100,
    signals: ["has_url", "has_phone", "has_ussd", "has_money"].filter((key) => row[key] === "True").length,
  }));
  const counts = smsLabels.map((label, index) => ({
    label,
    count: points.filter((point) => point.label === index).length,
  }));
  return { counts, modeledRows, totalRows: rows.length, points };
}
