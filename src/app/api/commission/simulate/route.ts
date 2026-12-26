import { handleSimulateCommission } from "@/lib/server/commission-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return handleSimulateCommission(request);
}
