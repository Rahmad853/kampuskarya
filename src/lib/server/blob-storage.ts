import { get, put } from "@vercel/blob";
import { ServerConfigError } from "./firebase-admin";

export interface StoredPublicBlob {
  url: string;
  pathname: string;
}

export interface StoredPrivateBlob {
  pathname: string;
}

export interface PrivateBlobStreamResult {
  stream: ReadableStream<Uint8Array>;
  contentType: string;
  size: number;
}

export interface BlobStorageAdapter {
  uploadPublic(pathname: string, body: Buffer, contentType: string): Promise<StoredPublicBlob>;
  uploadPrivate(pathname: string, body: Buffer, contentType: string): Promise<StoredPrivateBlob>;
  readPrivate(pathname: string): Promise<PrivateBlobStreamResult | null>;
}

function getPublicBlobAuth(): { token?: string; storeId?: string } {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (token) return { token };
  const storeId = process.env.BLOB_STORE_ID?.trim();
  if (storeId && process.env.VERCEL_OIDC_TOKEN) return { storeId };
  throw new ServerConfigError(
    "PUBLIC_BLOB_NOT_CONFIGURED",
    "Penyimpanan publik Vercel Blob (BLOB_READ_WRITE_TOKEN) belum dikonfigurasi.",
  );
}

/**
 * Kredensial Private Vercel Blob Store HARUS terpisah dari public store.
 * JANGAN PERNAH fallback ke BLOB_READ_WRITE_TOKEN (public store) untuk dokumen privat.
 */
function getPrivateBlobAuth(): { token?: string; storeId?: string } {
  const privateToken = process.env.PRIVATE_BLOB_READ_WRITE_TOKEN?.trim();
  if (privateToken) return { token: privateToken };

  const privateStoreId = process.env.PRIVATE_BLOB_STORE_ID?.trim();
  if (privateStoreId && process.env.VERCEL_OIDC_TOKEN) {
    return { storeId: privateStoreId };
  }

  throw new ServerConfigError(
    "PRIVATE_STORAGE_NOT_CONFIGURED",
    "Penyimpanan privat (PRIVATE_BLOB_READ_WRITE_TOKEN) belum dikonfigurasi. Demi keamanan, sistem menolak fallback ke penyimpanan publik.",
  );
}

export function assertSafePrivatePathname(pathname: string): void {
  if (
    !pathname ||
    !pathname.startsWith("private/") ||
    pathname.includes("..") ||
    pathname.includes("\\") ||
    pathname.includes("://") ||
    pathname.includes("\0")
  ) {
    throw new Error("Pathname dokumen privat tidak valid.");
  }
}

export const vercelBlobStorageAdapter: BlobStorageAdapter = {
  async uploadPublic(pathname, body, contentType) {
    const auth = getPublicBlobAuth();
    const blob = await put(pathname, body, {
      access: "public",
      addRandomSuffix: true,
      contentType,
      ...auth,
    });
    return { url: blob.url, pathname: blob.pathname };
  },

  async uploadPrivate(pathname, body, contentType) {
    assertSafePrivatePathname(pathname);
    const auth = getPrivateBlobAuth();
    const blob = await put(pathname, body, {
      access: "private",
      addRandomSuffix: true,
      contentType,
      ...auth,
    });
    // Simpan pathname privat saja; jangan pernah mengekspos URL private blob ke client.
    return { pathname: blob.pathname };
  },

  async readPrivate(pathname) {
    assertSafePrivatePathname(pathname);
    const auth = getPrivateBlobAuth();
    const result = await get(pathname, {
      access: "private",
      useCache: false,
      ...auth,
    });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return null;
    }
    return {
      stream: result.stream,
      contentType: result.blob.contentType,
      size: result.blob.size,
    };
  },
};
