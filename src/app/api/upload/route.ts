import { handleUploadRequest } from "@/lib/server/upload-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return handleUploadRequest(request);
}
