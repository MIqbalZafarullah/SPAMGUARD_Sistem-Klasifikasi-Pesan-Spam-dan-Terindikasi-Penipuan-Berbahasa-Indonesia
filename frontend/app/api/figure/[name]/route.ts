import { readFile } from "node:fs/promises";
import { repoFile } from "@/lib/experiment";

const figures = new Set([
  "02_distribusi_panjang_pesan.png", "03_frekuensi_kata_per_kelas.png",
  "04_bigram_per_kelas.png", "05_karakteristik_pola_pesan.png",
  "12_confusion_chosen_model.png",
]);

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!figures.has(name)) return new Response(null, { status: 404 });
  const image = await readFile(repoFile("outputs", "figures", name));
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" },
  });
}
