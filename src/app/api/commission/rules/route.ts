import {
  handleDeleteCommissionRule,
  handleGetCommissionRules,
  handleSaveCommissionRule,
} from "@/lib/server/commission-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handleGetCommissionRules(request);
}

export async function PUT(request: Request) {
  return handleSaveCommissionRule(request);
}

export async function DELETE(request: Request) {
  return handleDeleteCommissionRule(request);
}
