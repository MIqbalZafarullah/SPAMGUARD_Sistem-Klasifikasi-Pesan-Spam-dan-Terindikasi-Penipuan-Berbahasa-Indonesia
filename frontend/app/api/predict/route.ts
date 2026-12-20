import { MAX_CHARACTERS } from "@/lib/api";
import { apiError, callBackend } from "@/lib/backend";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const { text } = payload ?? {};
    if (typeof text === "string" && text.trim() && Array.from(text).length <= MAX_CHARACTERS) {
      return callBackend("/api/predict", JSON.stringify({ text }));
    }
  } catch {
    return apiError(400, "invalid_json", "Format permintaan tidak valid.");
  }
  return apiError(422, "invalid_input", "Masukkan pesan berisi 1–2.000 karakter.");
}
