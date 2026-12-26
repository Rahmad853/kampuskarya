import { getRepo } from "@/data/runtime";
import { apiRequest, shouldUseServerApi } from "@/lib/api-client";
import { COLLECTIONS } from "@/lib/collections";
import {
  buildCommissionReport,
  calculateCommission,
  DEFAULT_GLOBAL_COMMISSION_RULE,
  makeCommissionRuleId,
  pickRuleSnapshot,
  resolveApplicableRule,
  resolveOrderCommission,
  type CommissionCalculationResult,
  type CommissionReportResponse,
  type CommissionRuleSpec,
} from "@/lib/commission";
import { nowISO, sortByDateDesc } from "@/lib/utils";
import { commissionRefundSchema, commissionRuleInputSchema, validate } from "@/lib/validators";
import type {
  AppUser,
  Category,
  CommissionAdjustment,
  CommissionEntry,
  CommissionFeeType,
  CommissionRule,
  CommissionRuleHistory,
  CommissionRuleScope,
  Order,
  Service,
} from "@/types";
import { assertActiveUser, assertRole, makeAdminLog, makeNotification } from "./helpers";

export interface CommissionRulesBundle {
  globalRule: CommissionRule;
  rules: CommissionRule[];
  histories: CommissionRuleHistory[];
}

export interface SaveCommissionRuleInput {
  scope: CommissionRuleScope;
  targetId: string | null;
  enabled: boolean;
  type: CommissionFeeType;
  value: number;
  minAmount: number | null;
  maxAmount: number | null;
  note?: string;
}

export async function getCommissionRules(
  actor: AppUser,
  includeHistory = false,
): Promise<CommissionRulesBundle> {
  assertActiveUser(actor);

  if (shouldUseServerApi()) {
    const qs = includeHistory && actor.role === "admin" ? "?includeHistory=1" : "";
    return apiRequest<CommissionRulesBundle>(`/api/commission/rules${qs}`);
  }

  const r = getRepo();
  const rules = await r.list<CommissionRule>(COLLECTIONS.commissionRules);
  const now = nowISO();
  const globalRule =
    rules.find((item) => item.scope === "global") ?? {
      ...DEFAULT_GLOBAL_COMMISSION_RULE,
      updatedBy: "system",
      updatedByName: "Default Sistem",
      createdAt: now,
      updatedAt: now,
    };

  const histories =
    includeHistory && actor.role === "admin"
      ? sortByDateDesc(await r.list<CommissionRuleHistory>(COLLECTIONS.commissionRuleHistories))
      : [];

  return { globalRule, rules, histories };
}

export async function saveCommissionRule(
  actor: AppUser,
  input: SaveCommissionRuleInput,
): Promise<{ rule: CommissionRule; history: CommissionRuleHistory }> {
  assertRole(actor, ["admin"]);

  if (shouldUseServerApi()) {
    return apiRequest<{ rule: CommissionRule; history: CommissionRuleHistory }>("/api/commission/rules", {
      method: "PUT",
      body: input,
    });
  }

  const parsed = validate(commissionRuleInputSchema, {
    ...input,
    note: input.note ?? "",
  });
  if (!parsed.ok) throw new Error(parsed.message);

  const r = getRepo();
  const data = parsed.data;
  const ruleId = makeCommissionRuleId(data.scope, data.targetId);

  let targetName = "Global (Semua Layanan)";
  if (data.scope === "category") {
    const cat = await r.get<Category>(COLLECTIONS.categories, data.targetId!);
    if (!cat) throw new Error("Kategori tujuan tidak ditemukan.");
    targetName = cat.name;
  } else if (data.scope === "service") {
    const svc = await r.get<Service>(COLLECTIONS.services, data.targetId!);
    if (!svc) throw new Error("Layanan tujuan tidak ditemukan.");
    targetName = svc.title;
    if (data.enabled) {
      const candidate: CommissionRuleSpec = {
        id: ruleId,
        scope: "service",
        targetId: svc.id,
        targetName,
        enabled: data.enabled,
        type: data.type,
        value: data.value,
        minAmount: data.minAmount,
        maxAmount: data.maxAmount,
      };
      for (const pkg of svc.packages) {
        calculateCommission(pkg.price, candidate);
      }
    }
  }

  const existing = await r.get<CommissionRule>(COLLECTIONS.commissionRules, ruleId);
  const now = nowISO();
  const rule: CommissionRule = {
    id: ruleId,
    scope: data.scope,
    targetId: data.scope === "global" ? null : data.targetId,
    targetName,
    enabled: data.enabled,
    type: data.type,
    value: data.value,
    minAmount: data.minAmount,
    maxAmount: data.maxAmount,
    updatedBy: actor.id,
    updatedByName: actor.displayName,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  calculateCommission(100_000_000, rule);

  const history: CommissionRuleHistory = {
    id: r.newId(COLLECTIONS.commissionRuleHistories),
    ruleId,
    scope: rule.scope,
    targetId: rule.targetId,
    targetName: rule.targetName,
    action: existing ? "update" : "create",
    before: existing ? pickRuleSnapshot(existing) : null,
    after: pickRuleSnapshot(rule),
    note: data.note || (existing ? "Memperbarui pengaturan komisi transaksi." : "Membuat aturan komisi transaksi."),
    changedBy: actor.id,
    changedByName: actor.displayName,
    createdAt: now,
    updatedAt: now,
  };

  const log = makeAdminLog(r, actor, {
    action: existing ? "update_commission_rule" : "create_commission_rule",
    targetType: "commission_rules",
    targetId: ruleId,
    details: `${existing ? "Memperbarui" : "Membuat"} aturan komisi [${rule.scope}] ${rule.targetName}: ${
      rule.enabled
        ? rule.type === "percentage"
          ? `${rule.value}%`
          : `Rp${rule.value.toLocaleString("id-ID")}`
        : "Nonaktif"
    }${data.note ? ` (${data.note})` : ""}.`,
  });

  await r.batch([
    { type: "set", col: COLLECTIONS.commissionRules, id: ruleId, data: rule },
    { type: "set", col: COLLECTIONS.commissionRuleHistories, id: history.id, data: history },
    { type: "set", col: COLLECTIONS.adminLogs, id: log.id, data: log },
  ]);

  return { rule, history };
}

export async function deleteCommissionRule(
  actor: AppUser,
  ruleId: string,
  note = "",
): Promise<void> {
  assertRole(actor, ["admin"]);
  if (ruleId === "global") {
    throw new Error("Aturan global tidak dapat dihapus. Nonaktifkan atau atur nilainya ke 0.");
  }

  if (shouldUseServerApi()) {
    const params = new URLSearchParams({ id: ruleId });
    if (note.trim()) params.set("note", note.trim());
    await apiRequest(`/api/commission/rules?${params.toString()}`, { method: "DELETE" });
    return;
  }

  const r = getRepo();
  const existing = await r.get<CommissionRule>(COLLECTIONS.commissionRules, ruleId);
  if (!existing) throw new Error("Aturan khusus komisi tidak ditemukan.");

  const now = nowISO();
  const history: CommissionRuleHistory = {
    id: r.newId(COLLECTIONS.commissionRuleHistories),
    ruleId: existing.id,
    scope: existing.scope,
    targetId: existing.targetId,
    targetName: existing.targetName,
    action: "delete",
    before: pickRuleSnapshot(existing),
    after: null,
    note: note.trim() || `Menghapus aturan khusus komisi (${existing.targetName}).`,
    changedBy: actor.id,
    changedByName: actor.displayName,
    createdAt: now,
    updatedAt: now,
  };

  const log = makeAdminLog(r, actor, {
    action: "delete_commission_rule",
    targetType: "commission_rules",
    targetId: existing.id,
    details: `Menghapus aturan khusus komisi [${existing.scope}] ${existing.targetName}.`,
  });

  await r.batch([
    { type: "delete", col: COLLECTIONS.commissionRules, id: existing.id },
    { type: "set", col: COLLECTIONS.commissionRuleHistories, id: history.id, data: history },
    { type: "set", col: COLLECTIONS.adminLogs, id: log.id, data: log },
  ]);
}

export async function simulateCommission(
  actor: AppUser,
  input: {
    grossAmount: number;
    categoryId?: string | null;
    serviceId?: string | null;
    draftRule?: {
      scope: CommissionRuleScope;
      targetId: string | null;
      targetName?: string;
      enabled: boolean;
      type: CommissionFeeType;
      value: number;
      minAmount?: number | null;
      maxAmount?: number | null;
    };
  },
): Promise<CommissionCalculationResult> {
  assertActiveUser(actor);

  if (shouldUseServerApi()) {
    return apiRequest<CommissionCalculationResult>("/api/commission/simulate", {
      method: "POST",
      body: input,
    });
  }

  if (input.draftRule) {
    assertRole(actor, ["admin"]);
    return calculateCommission(input.grossAmount, {
      id: "draft",
      scope: input.draftRule.scope,
      targetId: input.draftRule.targetId,
      targetName: input.draftRule.targetName ?? "Draft Simulasi",
      enabled: input.draftRule.enabled,
      type: input.draftRule.type,
      value: input.draftRule.value,
      minAmount: input.draftRule.minAmount ?? null,
      maxAmount: input.draftRule.maxAmount ?? null,
    });
  }

  const rules = await getRepo().list<CommissionRule>(COLLECTIONS.commissionRules);
  const rule = resolveApplicableRule(rules, {
    serviceId: input.serviceId ?? null,
    categoryId: input.categoryId ?? null,
  });
  return calculateCommission(input.grossAmount, rule);
}

export async function getCommissionReport(
  actor: AppUser,
  filters?: {
    from?: string;
    to?: string;
    categoryId?: string;
    studentId?: string;
    status?: string;
  },
): Promise<CommissionReportResponse> {
  assertRole(actor, ["admin"]);

  if (shouldUseServerApi()) {
    const params = new URLSearchParams();
    if (filters?.from) params.set("from", filters.from);
    if (filters?.to) params.set("to", filters.to);
    if (filters?.categoryId && filters.categoryId !== "all") params.set("categoryId", filters.categoryId);
    if (filters?.studentId && filters.studentId !== "all") params.set("studentId", filters.studentId);
    if (filters?.status && filters.status !== "all") params.set("status", filters.status);
    const qs = params.toString();
    return apiRequest<CommissionReportResponse>(`/api/admin/commission/report${qs ? `?${qs}` : ""}`);
  }

  const r = getRepo();
  const [orders, categories, adjustments] = await Promise.all([
    r.list<Order>(COLLECTIONS.orders),
    r.list<Category>(COLLECTIONS.categories),
    r.list<CommissionAdjustment>(COLLECTIONS.commissionAdjustments),
  ]);

  return buildCommissionReport({
    orders: sortByDateDesc(orders),
    categories,
    adjustments: sortByDateDesc(adjustments),
    filters,
  });
}

export async function recordCommissionRefund(
  actor: AppUser,
  input: { orderId: string; reason: string },
): Promise<{ order: Order; adjustment: CommissionAdjustment }> {
  assertRole(actor, ["admin"]);

  if (shouldUseServerApi()) {
    return apiRequest<{ order: Order; adjustment: CommissionAdjustment }>("/api/admin/commission/refund", {
      method: "POST",
      body: input,
    });
  }

  const parsed = validate(commissionRefundSchema, input);
  if (!parsed.ok) throw new Error(parsed.message);

  const r = getRepo();
  const order = await r.get<Order>(COLLECTIONS.orders, parsed.data.orderId);
  if (!order) throw new Error("Pesanan tidak ditemukan.");
  if (order.status !== "completed") {
    throw new Error("Koreksi refund hanya dapat dicatat untuk pesanan yang sudah berstatus Selesai.");
  }
  if (order.commissionRefunded) {
    throw new Error("Koreksi refund untuk pesanan ini sudah tercatat sebelumnya.");
  }

  const entry = await r.get<CommissionEntry>(COLLECTIONS.commissionEntries, order.id);
  const resolved = resolveOrderCommission(order);
  const now = nowISO();
  const commissionDelta = entry ? -Math.round(entry.commissionAmount) : -resolved.baseCommissionAmount;
  const studentNetDelta = entry ? -Math.round(entry.studentNetAmount) : -resolved.studentNetAmount;

  const adjustment: CommissionAdjustment = {
    id: r.newId(COLLECTIONS.commissionAdjustments),
    orderId: order.id,
    orderCode: order.code,
    entryId: entry?.id ?? `legacy_${order.id}`,
    studentId: order.studentId,
    studentName: order.studentName,
    categoryId: order.categoryId,
    serviceId: order.serviceId,
    serviceTitle: order.serviceTitle,
    type: "refund_correction",
    commissionDelta,
    studentNetDelta,
    reason: parsed.data.reason,
    createdBy: actor.id,
    createdByName: actor.displayName,
    createdAt: now,
    updatedAt: now,
  };

  const patch: Partial<Order> = {
    commissionRefunded: true,
    commissionAdjustmentTotal: Math.round((order.commissionAdjustmentTotal ?? 0) + commissionDelta),
    updatedAt: now,
  };

  const log = makeAdminLog(r, actor, {
    action: "commission_refund_correction",
    targetType: "commission_adjustments",
    targetId: adjustment.id,
    details: `Mencatat koreksi refund pesanan ${order.code} (koreksi komisi: Rp${commissionDelta.toLocaleString("id-ID")}). Alasan: ${adjustment.reason}`,
  });

  const notif = makeNotification(r, {
    userId: order.studentId,
    title: "Catatan Koreksi Refund Pesanan",
    message: `Admin mencatat koreksi refund untuk pesanan ${order.code}. Alasan: ${adjustment.reason}`,
    link: `/dashboard/mahasiswa/pesanan/${order.id}`,
    createdBy: actor.id,
  });

  // PENTING: Riwayat `commission_entries` tidak dihapus; hanya menambah catatan koreksi baru.
  await r.batch([
    { type: "set", col: COLLECTIONS.commissionAdjustments, id: adjustment.id, data: adjustment },
    { type: "update", col: COLLECTIONS.orders, id: order.id, data: patch },
    { type: "set", col: COLLECTIONS.adminLogs, id: log.id, data: log },
    { type: "set", col: COLLECTIONS.notifications, id: notif.id, data: notif },
  ]);

  return { order: { ...order, ...patch }, adjustment };
}

export async function listMyCommissionEntries(actor: AppUser): Promise<CommissionEntry[]> {
  assertRole(actor, ["student"]);
  const items = await getRepo().list<CommissionEntry>(COLLECTIONS.commissionEntries, {
    where: [["studentId", "==", actor.id]],
  });
  return sortByDateDesc(items);
}

export async function listMyCommissionAdjustments(actor: AppUser): Promise<CommissionAdjustment[]> {
  assertRole(actor, ["student"]);
  const items = await getRepo().list<CommissionAdjustment>(COLLECTIONS.commissionAdjustments, {
    where: [["studentId", "==", actor.id]],
  });
  return sortByDateDesc(items);
}
