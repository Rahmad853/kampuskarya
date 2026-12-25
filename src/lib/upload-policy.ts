import type { OrderStatus, Role } from "@/types";

export type PublicUploadPurpose =
  | "student_avatar"
  | "umkm_logo"
  | "service_media"
  | "portfolio_media";

export type PrivateUploadPurpose =
  | "student_ktm"
  | "order_brief_reference"
  | "order_payment_proof"
  | "order_deliverable"
  | "order_revision";

export type UploadPurpose = PublicUploadPurpose | PrivateUploadPurpose;

export type FileVisibility = "public" | "private";

export type VerifiedMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "application/pdf"
  | "application/zip";

export interface UploadPolicyRule {
  purpose: UploadPurpose;
  visibility: FileVisibility;
  allowedRoles: readonly Role[];
  requiresOrderId: boolean;
  requiresVerifiedStudent?: boolean;
  allowedOrderStatuses?: readonly OrderStatus[];
  allowedMimes: readonly VerifiedMimeType[];
  maxBytes: number;
  accept: string;
  helperLabel: string;
}

const MB = 1024 * 1024;
const IMAGE_MIMES: readonly VerifiedMimeType[] = ["image/jpeg", "image/png", "image/webp"];
const IMAGE_OR_PDF_MIMES: readonly VerifiedMimeType[] = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const DELIVERABLE_MIMES: readonly VerifiedMimeType[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "application/zip",
];

export const UPLOAD_POLICY: Record<UploadPurpose, UploadPolicyRule> = {
  // ===== A. FILE PUBLIK (boleh dilihat pengunjung website) =====
  student_avatar: {
    purpose: "student_avatar",
    visibility: "public",
    allowedRoles: ["student"],
    requiresOrderId: false,
    allowedMimes: IMAGE_MIMES,
    maxBytes: 2 * MB,
    accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
    helperLabel: "JPG, PNG, atau WebP (maks. 2 MB)",
  },
  umkm_logo: {
    purpose: "umkm_logo",
    visibility: "public",
    allowedRoles: ["umkm"],
    requiresOrderId: false,
    allowedMimes: IMAGE_MIMES,
    maxBytes: 2 * MB,
    accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
    helperLabel: "JPG, PNG, atau WebP (maks. 2 MB)",
  },
  service_media: {
    purpose: "service_media",
    visibility: "public",
    allowedRoles: ["student"],
    requiresOrderId: false,
    requiresVerifiedStudent: true,
    allowedMimes: IMAGE_MIMES,
    maxBytes: 4.5 * MB,
    accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
    helperLabel: "JPG, PNG, atau WebP (maks. 4,5 MB)",
  },
  portfolio_media: {
    purpose: "portfolio_media",
    visibility: "public",
    allowedRoles: ["student"],
    requiresOrderId: false,
    allowedMimes: IMAGE_MIMES,
    maxBytes: 4.5 * MB,
    accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
    helperLabel: "JPG, PNG, atau WebP (maks. 4,5 MB)",
  },

  // ===== B. FILE PRIVAT (terbatas pada pemilik, peserta pesanan berwenang, & Admin) =====
  student_ktm: {
    purpose: "student_ktm",
    visibility: "private",
    allowedRoles: ["student"],
    requiresOrderId: false,
    allowedMimes: IMAGE_OR_PDF_MIMES,
    maxBytes: 4.5 * MB,
    accept: ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf",
    helperLabel: "JPG, PNG, WebP, atau PDF (maks. 4,5 MB, tersimpan privat)",
  },
  order_brief_reference: {
    purpose: "order_brief_reference",
    visibility: "private",
    allowedRoles: ["umkm"],
    requiresOrderId: false,
    allowedMimes: IMAGE_OR_PDF_MIMES,
    maxBytes: 4.5 * MB,
    accept: ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf",
    helperLabel: "JPG, PNG, WebP, atau PDF (maks. 4,5 MB, tersimpan privat)",
  },
  order_payment_proof: {
    purpose: "order_payment_proof",
    visibility: "private",
    allowedRoles: ["umkm"],
    requiresOrderId: true,
    allowedOrderStatuses: ["waiting_dp_proof"],
    allowedMimes: IMAGE_OR_PDF_MIMES,
    maxBytes: 4.5 * MB,
    accept: ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf",
    helperLabel: "JPG, PNG, WebP, atau PDF (maks. 4,5 MB, tersimpan privat)",
  },
  order_deliverable: {
    purpose: "order_deliverable",
    visibility: "private",
    allowedRoles: ["student"],
    requiresOrderId: true,
    allowedOrderStatuses: ["in_progress", "revision_requested"],
    allowedMimes: DELIVERABLE_MIMES,
    maxBytes: 4.5 * MB,
    accept: ".jpg,.jpeg,.png,.webp,.pdf,.zip,image/jpeg,image/png,image/webp,application/pdf,application/zip",
    helperLabel: "JPG, PNG, WebP, PDF, atau ZIP (maks. 4,5 MB, tersimpan privat)",
  },
  order_revision: {
    purpose: "order_revision",
    visibility: "private",
    allowedRoles: ["umkm"],
    requiresOrderId: true,
    allowedOrderStatuses: ["submitted_for_review"],
    allowedMimes: IMAGE_OR_PDF_MIMES,
    maxBytes: 4.5 * MB,
    accept: ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf",
    helperLabel: "JPG, PNG, WebP, atau PDF (maks. 4,5 MB, tersimpan privat)",
  },
};

export function isValidUploadPurpose(value: string): value is UploadPurpose {
  return Object.prototype.hasOwnProperty.call(UPLOAD_POLICY, value);
}

export function isPrivatePurpose(purpose: UploadPurpose): purpose is PrivateUploadPurpose {
  return UPLOAD_POLICY[purpose].visibility === "private";
}

export function isPrivateFileUrl(url: string | null | undefined): boolean {
  return typeof url === "string" && url.startsWith("/api/files/");
}
