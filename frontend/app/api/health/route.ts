import { callBackend } from "@/lib/backend";

export const dynamic = "force-dynamic";

export function GET() {
  return callBackend("/api/health");
}
