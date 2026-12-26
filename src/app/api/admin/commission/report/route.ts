import { handleGetCommissionReport } from "@/lib/server/commission-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handleGetCommissionReport(request);
}
