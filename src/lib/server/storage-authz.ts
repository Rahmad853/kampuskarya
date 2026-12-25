import { UPLOAD_POLICY, type PrivateUploadPurpose, type UploadPurpose } from "@/lib/upload-policy";
import type { Order, OrderBrief, PrivateFileMetadata, StudentProfile } from "@/types";
import type { AuthenticatedActor } from "./auth";

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{3,128}$/;

export function isValidEntityId(id: string | null | undefined): id is string {
  return typeof id === "string" && SAFE_ID_REGEX.test(id);
}

export type AuthzDecision =
  | { allowed: true }
  | { allowed: false; status: 400 | 403 | 404 | 409; error: string };

/**
 * Otorisasi unggahan file di sisi server berdasarkan:
 * - Identitas UID terverifikasi (bukan dari body/query)
 * - Status akun aktif & role dari Firestore
 * - Kepemilikan pesanan (`orders/{orderId}.umkmId` / `studentId`) & status pesanan
 * - Status verifikasi mahasiswa untuk aset layanan
 */
export function authorizeUpload(
  actor: AuthenticatedActor,
  params: {
    purpose: UploadPurpose;
    orderId?: string | null;
    order?: Order | null;
    studentProfile?: StudentProfile | null;
  },
): AuthzDecision {
  if (actor.status !== "active") {
    return { allowed: false, status: 403, error: "Akun Anda sedang ditangguhkan." };
  }

  const rule = UPLOAD_POLICY[params.purpose];
  if (!rule.allowedRoles.includes(actor.role)) {
    return {
      allowed: false,
      status: 403,
      error: "Peran akun Anda tidak diizinkan mengunggah jenis dokumen ini.",
    };
  }

  if (rule.requiresVerifiedStudent) {
    if (!params.studentProfile || params.studentProfile.verificationStatus !== "verified") {
      return {
        allowed: false,
        status: 403,
        error: "Hanya mahasiswa terverifikasi yang dapat mengunggah media layanan.",
      };
    }
  }

  if (rule.requiresOrderId) {
    if (!isValidEntityId(params.orderId)) {
      return { allowed: false, status: 400, error: "ID pesanan tidak valid atau wajib disertakan." };
    }
    const order = params.order;
    if (!order) {
      return { allowed: false, status: 404, error: "Pesanan tidak ditemukan." };
    }

    if (params.purpose === "order_payment_proof") {
      if (order.umkmId !== actor.uid) {
        return {
          allowed: false,
          status: 403,
          error: "Anda hanya dapat mengunggah bukti pembayaran untuk pesanan milik Anda sendiri.",
        };
      }
      if (order.status !== "waiting_dp_proof") {
        return {
          allowed: false,
          status: 409,
          error: "Bukti pembayaran DP simulasi hanya dapat diunggah saat pesanan berstatus Menunggu Bukti DP.",
        };
      }
    } else if (params.purpose === "order_deliverable") {
      if (order.studentId !== actor.uid) {
        return {
          allowed: false,
          status: 403,
          error: "Anda hanya dapat mengunggah hasil pekerjaan untuk pesanan yang ditugaskan kepada Anda.",
        };
      }
      if (order.status !== "in_progress" && order.status !== "revision_requested") {
        return {
          allowed: false,
          status: 409,
          error: "Hasil pekerjaan hanya dapat diunggah saat pesanan Sedang Dikerjakan atau Revisi Diminta.",
        };
      }
    } else if (params.purpose === "order_revision") {
      if (order.umkmId !== actor.uid) {
        return {
          allowed: false,
          status: 403,
          error: "Anda hanya dapat mengunggah lampiran revisi untuk pesanan milik Anda sendiri.",
        };
      }
      if (order.status !== "submitted_for_review") {
        return {
          allowed: false,
          status: 409,
          error: "Lampiran revisi hanya dapat diunggah saat hasil pekerjaan sedang Menunggu Review UMKM.",
        };
      }
      if (order.revisionsUsed >= order.revisionLimit) {
        return {
          allowed: false,
          status: 409,
          error: "Kuota revisi paket untuk pesanan ini sudah habis.",
        };
      }
    }
  }

  return { allowed: true };
}

/**
 * Menentukan path penyimpanan kanonis secara penuh di sisi server.
 * Client tidak pernah dapat menentukan folder atau pathname arbitrer.
 */
export function buildCanonicalStoragePath(params: {
  purpose: UploadPurpose;
  uid: string;
  orderId?: string | null;
  fileId: string;
  safeName: string;
}): string {
  const { purpose, uid, orderId, fileId, safeName } = params;
  const ts = Date.now();
  switch (purpose) {
    case "student_avatar":
      return `public/users/${uid}/avatar/${ts}-${fileId}-${safeName}`;
    case "umkm_logo":
      return `public/users/${uid}/logo/${ts}-${fileId}-${safeName}`;
    case "service_media":
      return `public/users/${uid}/services/${ts}-${fileId}-${safeName}`;
    case "portfolio_media":
      return `public/users/${uid}/portfolio/${ts}-${fileId}-${safeName}`;
    case "student_ktm":
      return `private/users/${uid}/ktm/${fileId}-${safeName}`;
    case "order_brief_reference":
      return orderId
        ? `private/orders/${orderId}/brief-references/${fileId}-${safeName}`
        : `private/users/${uid}/brief-references/${fileId}-${safeName}`;
    case "order_payment_proof":
      return `private/orders/${orderId}/payment-proof/${fileId}-${safeName}`;
    case "order_deliverable":
      return `private/orders/${orderId}/deliverables/${fileId}-${safeName}`;
    case "order_revision":
      return `private/orders/${orderId}/revisions/${fileId}-${safeName}`;
  }
}

/**
 * Otorisasi unduh/baca dokumen privat di sisi server.
 */
export function authorizeDownload(
  actor: AuthenticatedActor,
  meta: Pick<PrivateFileMetadata, "id" | "purpose" | "ownerId" | "orderId">,
  context: {
    order?: Order | null;
    brief?: OrderBrief | null;
  },
): AuthzDecision {
  if (actor.status !== "active") {
    return { allowed: false, status: 403, error: "Akun Anda sedang ditangguhkan." };
  }

  if (actor.role === "admin") {
    return { allowed: true };
  }

  const purpose: PrivateUploadPurpose = meta.purpose;

  if (purpose === "student_ktm") {
    if (actor.uid === meta.ownerId) return { allowed: true };
    return { allowed: false, status: 403, error: "Dokumen KTM hanya dapat diakses oleh pemilik dan Admin." };
  }

  if (purpose === "order_payment_proof") {
    const order = context.order;
    if (order && actor.role === "umkm" && order.umkmId === actor.uid) {
      return { allowed: true };
    }
    return {
      allowed: false,
      status: 403,
      error: "Bukti pembayaran DP hanya dapat diakses oleh UMKM pemilik pesanan dan Admin.",
    };
  }

  if (purpose === "order_deliverable" || purpose === "order_revision") {
    const order = context.order;
    if (order && (order.umkmId === actor.uid || order.studentId === actor.uid)) {
      return { allowed: true };
    }
    return {
      allowed: false,
      status: 403,
      error: "Dokumen pesanan ini hanya dapat diakses oleh peserta pesanan terkait dan Admin.",
    };
  }

  if (purpose === "order_brief_reference") {
    // UMKM pemilik lampiran brief selalu berhak melihatnya (termasuk saat pratinjau formulir).
    if (actor.uid === meta.ownerId) {
      return { allowed: true };
    }
    // Mahasiswa penyedia jasa hanya boleh mengakses jika dokumen terikat pada brief pesanan miliknya.
    const order = context.order;
    const brief = context.brief;
    const expectedUrl = `/api/files/${meta.id}`;
    if (
      actor.role === "student" &&
      order &&
      brief &&
      order.studentId === actor.uid &&
      order.umkmId === meta.ownerId &&
      brief.orderId === order.id &&
      brief.references.some((ref) => ref.url === expectedUrl || ref.id === meta.id)
    ) {
      return { allowed: true };
    }
    return {
      allowed: false,
      status: 403,
      error: "Lampiran brief hanya dapat diakses oleh UMKM pemesan, mahasiswa terkait, dan Admin.",
    };
  }

  return { allowed: false, status: 403, error: "Akses dokumen ditolak." };
}
