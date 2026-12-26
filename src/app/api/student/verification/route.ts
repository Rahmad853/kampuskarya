import { handleSubmitStudentVerification } from "@/lib/server/workflow-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return handleSubmitStudentVerification(request);
}
