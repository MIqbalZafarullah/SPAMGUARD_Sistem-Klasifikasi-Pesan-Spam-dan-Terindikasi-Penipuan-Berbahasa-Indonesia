import { NextResponse } from "next/server";

const backend = process.env.SPAMGUARD_BACKEND_URL ?? "http://127.0.0.1:8000";

export function apiError(status: number, code: string, message: string) {
  return NextResponse.json({ code, message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function callBackend(path: "/api/health" | "/api/predict", body?: string) {
  try {
    const response = await fetch(new URL(path, backend), {
      method: body === undefined ? "GET" : "POST",
      headers: { "Content-Type": "application/json" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    return NextResponse.json(await response.json(), {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return apiError(504, "timeout", "Analisis melewati batas waktu. Coba lagi.");
    }
    return apiError(503, "unavailable", "Layanan analisis belum tersedia. Coba lagi sebentar.");
  }
}
