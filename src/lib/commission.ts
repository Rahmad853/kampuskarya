import type {
  Category,
  CommissionAdjustment,
  CommissionFeeType,
  CommissionRule,
  CommissionRuleScope,
  CommissionSnapshot,
  CommissionStatus,
  Order,
} from "@/types";
import { nowISO, sum } from "./utils";

/**
 * ============================================================================
 * Engine Tunggal Perhitungan Komisi Transaksi KampusKarya (Success-Based Fee)
 * ============================================================================
 *
 * Prinsip:
 * - Hanya komisi transaksi (tanpa pajak dan tanpa biaya admin).
 * - UMKM membayar sesuai harga layanan (grossAmount), tanpa tambahan apa pun.
 * - Komisi dipotong dari pendapatan mahasiswa HANYA saat pesanan selesai.
 * - Seluruh perhitungan memakai Rupiah bilangan bulat (Math.round untuk persentase).
 * - Nilai awal global: 0 dan nonaktif (tanpa menanam tarif di kode).
 * - Prioritas aturan: layanan > kategori > global.
 */

export const GLOBAL_COMMISSION_RULE_ID = "global";

export interface CommissionRuleSpec {
  id: string;
  scope: CommissionRuleScope;
  targetId: string | null;
  targetName: string;
  enabled: boolean;
  type: CommissionFeeType;
  value: number;
  minAmount: number | null;
  maxAmount: number | null;
}

export const DEFAULT_GLOBAL_COMMISSION_RULE: CommissionRuleSpec = Object.freeze({
  id: GLOBAL_COMMISSION_RULE_ID,
  scope: "global",
  targetId: null,
  targetName: "Global (Semua Layanan)",
  enabled: false,
  type: "percentage",
  value: 0,
  minAmount: null,
  maxAmount: null,
});

export class CommissionValidationError extends Error {
  readonly code: string;
  readonly status = 400;

  constructor(message: string, code = "COMMISSION_VALIDATION_ERROR") {
    super(message);
    this.name = "CommissionValidationError";
    this.code = code;
  }
}

export function makeCommissionRuleId(scope: CommissionRuleScope, targetId: string | null): string {
  if (scope === "global") return GLOBAL_COMMISSION_RULE_ID;
  const clean = (targetId ?? "").trim();
  if (!clean) {
    throw new CommissionValidationError(
      scope === "category" ? "Target kategori wajib diisi." : "Target layanan wajib diisi.",
    );
  }
  return `${scope}_${clean}`;
}

export function assertValidCommissionRuleSpec(
  rule: Pick<CommissionRuleSpec, "enabled" | "type" | "value" | "minAmount" | "maxAmount">,
): void {
  if (typeof rule.value !== "number" || !Number.isFinite(rule.value) || rule.value < 0) {
    throw new CommissionValidationError("Nilai komisi tidak boleh negatif.", "NEGATIVE_VALUE");
  }

  if (rule.type === "percentage") {
    if (rule.value < 0 || rule.value > 100) {
      throw new CommissionValidationError(
        "Persentase komisi harus berada di antara 0 hingga 100%.",
        "PERCENTAGE_OUT_OF_RANGE",
      );
    }
  } else if (rule.type === "fixed") {
    if (!Number.isInteger(rule.value)) {
      throw new CommissionValidationError(
        "Nominal tetap komisi harus berupa bilangan bulat dalam Rupiah.",
        "NON_INTEGER_FIXED",
      );
    }
  } else {
    throw new CommissionValidationError("Jenis komisi tidak valid.", "INVALID_TYPE");
  }

  if (rule.minAmount !== null && rule.minAmount !== undefined) {
    if (typeof rule.minAmount !== "number" || !Number.isInteger(rule.minAmount) || rule.minAmount < 0) {
      throw new CommissionValidationError(
        "Komisi minimum harus berupa bilangan bulat Rupiah ≥ 0.",
        "INVALID_MIN_AMOUNT",
      );
    }
  }

  if (rule.maxAmount !== null && rule.maxAmount !== undefined) {
    if (typeof rule.maxAmount !== "number" || !Number.isInteger(rule.maxAmount) || rule.maxAmount < 0) {
      throw new CommissionValidationError(
        "Komisi maksimum harus berupa bilangan bulat Rupiah ≥ 0.",
        "INVALID_MAX_AMOUNT",
      );
    }
  }

  if (
    rule.minAmount !== null &&
    rule.minAmount !== undefined &&
    rule.maxAmount !== null &&
    rule.maxAmount !== undefined &&
    rule.minAmount > rule.maxAmount
  ) {
    throw new CommissionValidationError(
      "Komisi maksimum tidak boleh lebih kecil dari komisi minimum.",
      "MIN_EXCEEDS_MAX",
    );
  }
}

/**
 * Memilih aturan komisi berdasarkan prioritas: layanan > kategori > global.
 * Jika aturan yang lebih spesifik tersedia namun berstatus nonaktif (`enabled: false`),
 * aturan spesifik tersebut tetap menang sehingga komisi menjadi 0 (pembebasan khusus).
 * Jika tidak ada aturan tersimpan sama sekali, fallback ke default global (0 & nonaktif).
 */
export function resolveApplicableRule(
  rules: ReadonlyArray<CommissionRuleSpec>,
  target: { serviceId?: string | null; categoryId?: string | null },
): CommissionRuleSpec {
  const serviceId = target.serviceId?.trim() || null;
  const categoryId = target.categoryId?.trim() || null;

  if (serviceId) {
    const svcRule = rules.find((r) => r.scope === "service" && r.targetId === serviceId);
    if (svcRule) return svcRule;
  }

  if (categoryId) {
    const catRule = rules.find((r) => r.scope === "category" && r.targetId === categoryId);
    if (catRule) return catRule;
  }

  const globalRule = rules.find((r) => r.scope === "global");
  return globalRule ?? DEFAULT_GLOBAL_COMMISSION_RULE;
}

export interface CommissionCalculationResult {
  grossAmount: number;
  commissionAmount: number;
  studentNetAmount: number;
  rawCommissionAmount: number;
  appliedMinCap: boolean;
  appliedMaxCap: boolean;
  rule: CommissionRuleSpec;
}

/**
 * SATU FUNGSI PERHITUNGAN TUNGGAL komisi transaksi dalam Rupiah bilangan bulat.
 *
 * Aturan validasi:
 * - Harga layanan harus bilangan bulat >= 0.
 * - Nilai komisi tidak boleh negatif; persentase wajib 0..100.
 * - Pembulatan persentase memakai `Math.round`.
 * - Minimum & maksimum opsional diterapkan setelah perhitungan awal.
 * - Menolak komisi yang melebihi harga layanan (`commissionAmount > grossAmount`).
 * - Pendapatan bersih mahasiswa = `grossAmount - commissionAmount`.
 */
export function calculateCommission(
  grossAmount: number,
  ruleInput: CommissionRuleSpec | null | undefined,
): CommissionCalculationResult {
  if (typeof grossAmount !== "number" || !Number.isFinite(grossAmount) || !Number.isInteger(grossAmount)) {
    throw new CommissionValidationError(
      "Harga layanan harus berupa bilangan bulat dalam Rupiah.",
      "INVALID_GROSS_AMOUNT",
    );
  }
  if (grossAmount < 0) {
    throw new CommissionValidationError("Harga layanan tidak boleh negatif.", "NEGATIVE_GROSS_AMOUNT");
  }

  const rule = ruleInput ?? DEFAULT_GLOBAL_COMMISSION_RULE;
  assertValidCommissionRuleSpec(rule);

  if (!rule.enabled || grossAmount === 0) {
    return {
      grossAmount,
      commissionAmount: 0,
      studentNetAmount: grossAmount,
      rawCommissionAmount: 0,
      appliedMinCap: false,
      appliedMaxCap: false,
      rule,
    };
  }

  const rawCommissionAmount =
    rule.type === "percentage" ? Math.round((grossAmount * rule.value) / 100) : Math.round(rule.value);

  let commissionAmount = rawCommissionAmount;
  let appliedMinCap = false;
  let appliedMaxCap = false;

  if (rule.minAmount !== null && rule.minAmount !== undefined && commissionAmount < rule.minAmount) {
    commissionAmount = rule.minAmount;
    appliedMinCap = true;
  }

  if (rule.maxAmount !== null && rule.maxAmount !== undefined && commissionAmount > rule.maxAmount) {
    commissionAmount = rule.maxAmount;
    appliedMaxCap = true;
  }

  if (commissionAmount < 0) {
    throw new CommissionValidationError("Hasil perhitungan komisi tidak boleh negatif.", "NEGATIVE_RESULT");
  }

  if (commissionAmount > grossAmount) {
    throw new CommissionValidationError(
      `Komisi (Rp${commissionAmount.toLocaleString("id-ID")}) tidak boleh melebihi harga layanan (Rp${grossAmount.toLocaleString("id-ID")}).`,
      "COMMISSION_EXCEEDS_PRICE",
    );
  }

  return {
    grossAmount,
    commissionAmount,
    studentNetAmount: grossAmount - commissionAmount,
    rawCommissionAmount,
    appliedMinCap,
    appliedMaxCap,
    rule,
  };
}

/**
 * Menyusun snapshot komisi yang disimpan permanen pada pesanan saat dibuat.
 * Perubahan tarif di kemudian hari tidak pernah mengubah snapshot ini.
 */
export function buildOrderCommissionSnapshot(
  grossAmount: number,
  rules: ReadonlyArray<CommissionRuleSpec>,
  target: { serviceId?: string | null; categoryId?: string | null },
  calculatedAt = nowISO(),
): CommissionSnapshot {
  const rule = resolveApplicableRule(rules, target);
  const result = calculateCommission(grossAmount, rule);
  return {
    grossAmount: result.grossAmount,
    ruleId: rule.id,
    ruleScope: rule.scope,
    ruleTargetId: rule.targetId,
    ruleTargetName: rule.targetName,
    ruleEnabled: rule.enabled,
    ruleType: rule.type,
    ruleValue: rule.value,
    minAmount: rule.minAmount,
    maxAmount: rule.maxAmount,
    commissionAmount: result.commissionAmount,
    studentNetAmount: result.studentNetAmount,
    calculatedAt,
  };
}

export interface ResolvedOrderCommission {
  isLegacy: boolean;
  grossAmount: number;
  commissionStatus: CommissionStatus;
  /** Nilai komisi tercatat sebelum koreksi refund (0 bila batal/ditolak atau pesanan lama). */
  baseCommissionAmount: number;
  /** Total delta koreksi refund komisi (bilangan bulat <= 0). */
  adjustmentTotal: number;
  /** Komisi bersih setelah koreksi refund (0 bila batal/ditolak atau sudah di-refund penuh). */
  effectiveCommissionAmount: number;
  /** Pendapatan bersih mahasiswa (0 bila batal/ditolak atau sudah di-refund penuh). */
  studentNetAmount: number;
  refunded: boolean;
  ruleSummary: string;
  snapshot: CommissionSnapshot | null;
}

export function formatCommissionRuleSummary(
  rule: Pick<CommissionRuleSpec, "enabled" | "type" | "value" | "minAmount" | "maxAmount">,
): string {
  if (!rule.enabled || rule.value === 0) return "Nonaktif (0%)";
  const base =
    rule.type === "percentage" ? `${rule.value}%` : `Rp${Math.round(rule.value).toLocaleString("id-ID")}`;
  const caps: string[] = [];
  if (rule.minAmount !== null && rule.minAmount !== undefined) {
    caps.push(`min Rp${rule.minAmount.toLocaleString("id-ID")}`);
  }
  if (rule.maxAmount !== null && rule.maxAmount !== undefined) {
    caps.push(`maks Rp${rule.maxAmount.toLocaleString("id-ID")}`);
  }
  return caps.length > 0 ? `${base} (${caps.join(", ")})` : base;
}

/**
 * Membaca kondisi komisi dari objek `Order`, termasuk backward compatibility:
 * pesanan lama tanpa `commissionSnapshot` selalu dianggap komisinya Rp0.
 */
export function resolveOrderCommission(order: Order): ResolvedOrderCommission {
  const isCancelledOrRejected = order.status === "cancelled" || order.status === "rejected";
  const isCompleted = order.status === "completed";
  const status: CommissionStatus =
    order.commissionStatus ?? (isCompleted ? "earned" : isCancelledOrRejected ? "cancelled" : "estimated");

  const snap = order.commissionSnapshot ?? null;
  const refunded = Boolean(order.commissionRefunded);
  const adjustmentTotal = Math.round(order.commissionAdjustmentTotal ?? 0);

  if (!snap) {
    const grossAmount = Math.round(order.totalPrice);
    return {
      isLegacy: true,
      grossAmount,
      commissionStatus: status,
      baseCommissionAmount: 0,
      adjustmentTotal: 0,
      effectiveCommissionAmount: 0,
      studentNetAmount: status === "cancelled" || refunded ? 0 : grossAmount,
      refunded,
      ruleSummary: "Pesanan lama (Komisi Rp0)",
      snapshot: null,
    };
  }

  const grossAmount = Math.round(snap.grossAmount);
  const baseCommissionAmount = status === "cancelled" ? 0 : Math.round(snap.commissionAmount);
  const effectiveCommissionAmount =
    status === "cancelled" ? 0 : Math.max(0, baseCommissionAmount + adjustmentTotal);
  const studentNetAmount =
    status === "cancelled" || refunded ? 0 : Math.max(0, grossAmount - baseCommissionAmount);

  return {
    isLegacy: false,
    grossAmount,
    commissionStatus: status,
    baseCommissionAmount,
    adjustmentTotal,
    effectiveCommissionAmount,
    studentNetAmount,
    refunded,
    ruleSummary: formatCommissionRuleSummary({
      enabled: snap.ruleEnabled,
      type: snap.ruleType,
      value: snap.ruleValue,
      minAmount: snap.minAmount,
      maxAmount: snap.maxAmount,
    }),
    snapshot: snap,
  };
}

export function pickRuleSnapshot(
  rule: Pick<CommissionRule, "enabled" | "type" | "value" | "minAmount" | "maxAmount">,
): Pick<CommissionRule, "enabled" | "type" | "value" | "minAmount" | "maxAmount"> {
  return {
    enabled: rule.enabled,
    type: rule.type,
    value: rule.value,
    minAmount: rule.minAmount ?? null,
    maxAmount: rule.maxAmount ?? null,
  };
}

export interface CommissionReportRow {
  id: string;
  orderId: string;
  orderCode: string;
  orderStatus: Order["status"];
  serviceId: string;
  serviceTitle: string;
  categoryId: string;
  categoryName: string;
  studentId: string;
  studentName: string;
  umkmName: string;
  grossAmount: number;
  commissionStatus: CommissionStatus;
  baseCommissionAmount: number;
  adjustmentTotal: number;
  effectiveCommissionAmount: number;
  studentNetAmount: number;
  refunded: boolean;
  isLegacy: boolean;
  ruleSummary: string;
  createdAt: string;
  earnedAt: string | null;
}

export interface CommissionReportResponse {
  summary: {
    estimatedTotal: number;
    estimatedCount: number;
    earnedGrossTotal: number;
    earnedCount: number;
    refundCorrectionTotal: number;
    refundCount: number;
    earnedNetTotal: number;
    cancelledCount: number;
    cancelledTotal: number;
  };
  rows: CommissionReportRow[];
  adjustments: CommissionAdjustment[];
}

export function buildCommissionReport(args: {
  orders: Order[];
  categories: Category[];
  adjustments: CommissionAdjustment[];
  filters?: {
    from?: string | null;
    to?: string | null;
    categoryId?: string | null;
    studentId?: string | null;
    status?: string | null;
  };
}): CommissionReportResponse {
  const catMap = new Map(args.categories.map((c) => [c.id, c.name]));
  const fromMs = args.filters?.from ? new Date(args.filters.from + "T00:00:00.000Z").getTime() : null;
  const toMs = args.filters?.to ? new Date(args.filters.to + "T23:59:59.999Z").getTime() : null;

  const rows: CommissionReportRow[] = [];
  for (const order of args.orders) {
    const resolved = resolveOrderCommission(order);

    if (args.filters?.categoryId && args.filters.categoryId !== "all" && order.categoryId !== args.filters.categoryId) {
      continue;
    }
    if (args.filters?.studentId && args.filters.studentId !== "all" && order.studentId !== args.filters.studentId) {
      continue;
    }
    if (args.filters?.status && args.filters.status !== "all") {
      if (args.filters.status === "refunded") {
        if (!resolved.refunded) continue;
      } else if (resolved.commissionStatus !== args.filters.status) {
        continue;
      }
    }

    const refTime = new Date(order.commissionEarnedAt ?? order.completedAt ?? order.createdAt).getTime();
    if (fromMs !== null && !Number.isNaN(fromMs) && refTime < fromMs) continue;
    if (toMs !== null && !Number.isNaN(toMs) && refTime > toMs) continue;

    rows.push({
      id: order.id,
      orderId: order.id,
      orderCode: order.code,
      orderStatus: order.status,
      serviceId: order.serviceId,
      serviceTitle: order.serviceTitle,
      categoryId: order.categoryId,
      categoryName: catMap.get(order.categoryId) ?? "Kategori",
      studentId: order.studentId,
      studentName: order.studentName,
      umkmName: order.umkmName,
      grossAmount: resolved.grossAmount,
      commissionStatus: resolved.commissionStatus,
      baseCommissionAmount: resolved.baseCommissionAmount,
      adjustmentTotal: resolved.adjustmentTotal,
      effectiveCommissionAmount: resolved.effectiveCommissionAmount,
      studentNetAmount: resolved.studentNetAmount,
      refunded: resolved.refunded,
      isLegacy: resolved.isLegacy,
      ruleSummary: resolved.ruleSummary,
      createdAt: order.createdAt,
      earnedAt: order.commissionEarnedAt ?? order.completedAt ?? null,
    });
  }

  const estimatedRows = rows.filter((r) => r.commissionStatus === "estimated");
  const earnedRows = rows.filter((r) => r.commissionStatus === "earned");
  const cancelledRows = rows.filter((r) => r.commissionStatus === "cancelled");
  const refundedRows = rows.filter((r) => r.refunded);

  const earnedGrossTotal = sum(earnedRows.map((r) => r.baseCommissionAmount));
  const refundCorrectionTotal = sum(earnedRows.map((r) => r.adjustmentTotal));
  const earnedNetTotal = Math.max(0, earnedGrossTotal + refundCorrectionTotal);

  const rowOrderIds = new Set(rows.map((r) => r.orderId));
  const filteredAdjustments = args.adjustments.filter((a) => rowOrderIds.has(a.orderId));

  return {
    summary: {
      estimatedTotal: sum(estimatedRows.map((r) => r.baseCommissionAmount)),
      estimatedCount: estimatedRows.length,
      earnedGrossTotal,
      earnedCount: earnedRows.length,
      refundCorrectionTotal,
      refundCount: refundedRows.length,
      earnedNetTotal,
      cancelledCount: cancelledRows.length,
      cancelledTotal: 0,
    },
    rows,
    adjustments: filteredAdjustments,
  };
}
