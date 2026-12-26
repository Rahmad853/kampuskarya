import type { Actor, OrderStatus } from "@/types";

/**
 * State machine status pesanan KampusKarya.
 *
 * Setiap transisi hanya boleh dilakukan oleh aktor tertentu. "system" adalah
 * transisi otomatis yang terjadi dalam operasi yang sama (mis. setelah mahasiswa
 * menerima pesanan, sistem langsung memindahkan ke "Menunggu Bukti DP").
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, Partial<Record<OrderStatus, Actor[]>>> = {
  pending_acceptance: {
    accepted: ["student"],
    rejected: ["student"],
    cancelled: ["umkm", "admin"],
  },
  accepted: {
    waiting_dp_proof: ["system"],
    cancelled: ["umkm", "admin"],
  },
  waiting_dp_proof: {
    payment_verification: ["umkm"],
    cancelled: ["umkm", "admin"],
  },
  payment_verification: {
    in_progress: ["admin"],
    waiting_dp_proof: ["admin"],
    cancelled: ["admin"],
  },
  in_progress: {
    submitted_for_review: ["student"],
    cancelled: ["admin"],
  },
  submitted_for_review: {
    revision_requested: ["umkm"],
    completed: ["umkm", "admin"],
    cancelled: ["admin"],
  },
  revision_requested: {
    submitted_for_review: ["student"],
    cancelled: ["admin"],
  },
  completed: {},
  rejected: {},
  cancelled: {},
};

export const TERMINAL_STATUSES: OrderStatus[] = ["completed", "rejected", "cancelled"];

export const ACTIVE_WORK_STATUSES: OrderStatus[] = [
  "in_progress",
  "submitted_for_review",
  "revision_requested",
];

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  "pending_acceptance",
  "accepted",
  "rejected",
  "waiting_dp_proof",
  "payment_verification",
  "in_progress",
  "submitted_for_review",
  "revision_requested",
  "completed",
  "cancelled",
];

export function canTransition(from: OrderStatus, to: OrderStatus, actor: Actor): boolean {
  const allowed = ORDER_TRANSITIONS[from]?.[to];
  return Array.isArray(allowed) && allowed.includes(actor);
}

export class TransitionError extends Error {
  constructor(from: OrderStatus, to: OrderStatus, actor: Actor) {
    super(
      `Perubahan status dari "${ORDER_STATUS_META[from].label}" ke "${ORDER_STATUS_META[to].label}" tidak diizinkan untuk ${ACTOR_LABEL[actor]}.`,
    );
    this.name = "TransitionError";
  }
}

export function assertTransition(from: OrderStatus, to: OrderStatus, actor: Actor): void {
  if (!canTransition(from, to, actor)) throw new TransitionError(from, to, actor);
}

export function isTerminal(status: OrderStatus): boolean {
  return TERMINAL_STATUSES.includes(status);
}

export type BadgeTone = "neutral" | "info" | "warning" | "success" | "danger" | "navy";

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; tone: BadgeTone; description: string }> = {
  pending_acceptance: {
    label: "Menunggu Konfirmasi",
    tone: "warning",
    description: "Pesanan menunggu diterima atau ditolak oleh mahasiswa.",
  },
  accepted: {
    label: "Diterima",
    tone: "info",
    description: "Pesanan diterima oleh mahasiswa.",
  },
  rejected: {
    label: "Ditolak",
    tone: "danger",
    description: "Pesanan ditolak oleh mahasiswa.",
  },
  waiting_dp_proof: {
    label: "Menunggu Bukti DP",
    tone: "warning",
    description: "UMKM perlu mengunggah bukti pembayaran DP (simulasi).",
  },
  payment_verification: {
    label: "Verifikasi Pembayaran",
    tone: "info",
    description: "Admin sedang memeriksa bukti pembayaran DP (simulasi).",
  },
  in_progress: {
    label: "Sedang Dikerjakan",
    tone: "navy",
    description: "Mahasiswa sedang mengerjakan pesanan.",
  },
  submitted_for_review: {
    label: "Menunggu Review UMKM",
    tone: "info",
    description: "Hasil pekerjaan telah dikirim dan menunggu tinjauan UMKM.",
  },
  revision_requested: {
    label: "Revisi Diminta",
    tone: "warning",
    description: "UMKM meminta revisi sesuai batas paket.",
  },
  completed: {
    label: "Selesai",
    tone: "success",
    description: "Pekerjaan dikonfirmasi selesai oleh UMKM.",
  },
  cancelled: {
    label: "Dibatalkan",
    tone: "danger",
    description: "Pesanan dibatalkan.",
  },
};

export const ACTOR_LABEL: Record<Actor, string> = {
  umkm: "UMKM",
  student: "Mahasiswa",
  admin: "Admin",
  system: "Sistem",
};
