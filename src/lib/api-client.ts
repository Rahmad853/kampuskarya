import { isUsingRepoOverride } from "@/data/runtime";
import { APP_MODE } from "@/lib/env";

/**
 * Mengembalikan true bila aplikasi berjalan di mode Firebase (bukan DEMO lokal dan bukan unit test memory repo),
 * sehingga mutasi kritikal (komisi & siklus pesanan) wajib melewati server API terverifikasi Firebase Admin SDK.
 */
export function shouldUseServerApi(): boolean {
  return APP_MODE === "firebase" && !isUsingRepoOverride();
}

export async function apiRequest<T>(
  path: string,
  options: { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown } = {},
): Promise<T> {
  const { authAdapter } = await import("@/data");
  const idToken = await authAdapter.getIdToken();
  if (!idToken) {
    throw new Error("Sesi autentikasi tidak ditemukan. Silakan login ulang.");
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${idToken}`,
  };
  let payload: string | undefined;
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(options.body);
  }

  const res = await fetch(path, {
    method: options.method ?? "GET",
    headers,
    body: payload,
  });

  const json = (await res.json().catch(() => null)) as { error?: string } | T | null;
  if (!res.ok) {
    const msg =
      (json && typeof json === "object" && "error" in json && typeof json.error === "string" ? json.error : null) ??
      `Permintaan server gagal (HTTP ${res.status}).`;
    throw new Error(msg);
  }

  return json as T;
}
