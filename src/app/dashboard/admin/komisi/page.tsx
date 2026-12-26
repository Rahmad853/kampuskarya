"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calculator,
  Download,
  Edit2,
  History,
  Info,
  Percent,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  COMMISSION_SCOPE_LABEL,
  COMMISSION_STATUS_META,
  COMMISSION_TYPE_LABEL,
} from "@/lib/constants";
import {
  formatCommissionRuleSummary,
  type CommissionCalculationResult,
  type CommissionReportResponse,
  type CommissionReportRow,
} from "@/lib/commission";
import { downloadText, errorMessage, formatDate, formatRupiah, toCSV } from "@/lib/utils";
import { listAllServicesAdmin, listStudentVerifications } from "@/services/admin.service";
import { listCategories } from "@/services/catalog.service";
import {
  deleteCommissionRule,
  getCommissionReport,
  getCommissionRules,
  recordCommissionRefund,
  saveCommissionRule,
  type SaveCommissionRuleInput,
} from "@/services/commission.service";
import { simulateCommission } from "@/services/commission.service";
import type {
  Category,
  CommissionFeeType,
  CommissionRule,
  CommissionRuleHistory,
  CommissionRuleScope,
  Service,
  StudentProfile,
} from "@/types";
import { Badge, CommissionStatusBadge, OrderStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader, StatCard } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { ConfirmModal, Modal } from "@/components/ui/Modal";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, type Column } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";

type TabKey = "settings" | "simulator" | "report" | "history";

function parseOptionalInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

export default function AdminCommissionPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState<TabKey>("settings");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [globalRule, setGlobalRule] = useState<CommissionRule | null>(null);
  const [rules, setRules] = useState<CommissionRule[]>([]);
  const [histories, setHistories] = useState<CommissionRuleHistory[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);

  // Form Pengaturan Global
  const [gEnabled, setGEnabled] = useState(false);
  const [gType, setGType] = useState<CommissionFeeType>("percentage");
  const [gValue, setGValue] = useState("0");
  const [gMin, setGMin] = useState("");
  const [gMax, setGMax] = useState("");
  const [gNote, setGNote] = useState("");

  // Modal Override Kategori / Layanan
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<CommissionRule | null>(null);
  const [oScope, setOScope] = useState<"category" | "service">("category");
  const [oTargetId, setOTargetId] = useState("");
  const [oEnabled, setOEnabled] = useState(true);
  const [oType, setOType] = useState<CommissionFeeType>("percentage");
  const [oValue, setOValue] = useState("0");
  const [oMin, setOMin] = useState("");
  const [oMax, setOMax] = useState("");
  const [oNote, setONote] = useState("");

  // Konfirmasi Simpan / Hapus
  const [pendingSave, setPendingSave] = useState<{
    input: SaveCommissionRuleInput;
    label: string;
    onSuccess?: () => void;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CommissionRule | null>(null);
  const [deleteNote, setDeleteNote] = useState("");
  const [deleting, setDeleting] = useState(false);

  // Simulasi Perhitungan (server-side)
  const [simMode, setSimMode] = useState<"active" | "draft">("active");
  const [simPrice, setSimPrice] = useState("100000");
  const [simCategoryId, setSimCategoryId] = useState("");
  const [simServiceId, setSimServiceId] = useState("");
  const [simResult, setSimResult] = useState<CommissionCalculationResult | null>(null);
  const [simError, setSimError] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);

  // Laporan Komisi
  const [report, setReport] = useState<CommissionReportResponse | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportFrom, setReportFrom] = useState("");
  const [reportTo, setReportTo] = useState("");
  const [reportCategory, setReportCategory] = useState("all");
  const [reportStudent, setReportStudent] = useState("all");
  const [reportStatus, setReportStatus] = useState("all");

  // Koreksi Refund
  const [refundTarget, setRefundTarget] = useState<CommissionReportRow | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [refundBusy, setRefundBusy] = useState(false);

  const loadBase = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [bundle, cats, svcs, stus] = await Promise.all([
        getCommissionRules(user, true),
        listCategories(false),
        listAllServicesAdmin(user),
        listStudentVerifications(user),
      ]);
      setGlobalRule(bundle.globalRule);
      setRules(bundle.rules);
      setHistories(bundle.histories);
      setCategories(cats);
      setServices(svcs.map((item) => item.service));
      setStudents(stus.map((item) => item.profile));

      setGEnabled(bundle.globalRule.enabled);
      setGType(bundle.globalRule.type);
      setGValue(String(bundle.globalRule.value));
      setGMin(bundle.globalRule.minAmount != null ? String(bundle.globalRule.minAmount) : "");
      setGMax(bundle.globalRule.maxAmount != null ? String(bundle.globalRule.maxAmount) : "");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  const loadReport = useCallback(async () => {
    if (!user) return;
    setReportLoading(true);
    try {
      const res = await getCommissionReport(user, {
        from: reportFrom || undefined,
        to: reportTo || undefined,
        categoryId: reportCategory,
        studentId: reportStudent,
        status: reportStatus,
      });
      setReport(res);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setReportLoading(false);
    }
  }, [user, reportFrom, reportTo, reportCategory, reportStudent, reportStatus, toast]);

  useEffect(() => {
    void loadBase();
  }, [loadBase]);

  useEffect(() => {
    if (tab === "report" && user) {
      void loadReport();
    }
  }, [tab, user, loadReport]);

  const overrideRules = useMemo(
    () =>
      rules
        .filter((r) => r.scope !== "global")
        .sort((a, b) => {
          if (a.scope !== b.scope) return a.scope === "service" ? -1 : 1;
          return a.targetName.localeCompare(b.targetName);
        }),
    [rules],
  );

  const requestSaveGlobal = (e: React.FormEvent) => {
    e.preventDefault();
    const input: SaveCommissionRuleInput = {
      scope: "global",
      targetId: null,
      enabled: gEnabled,
      type: gType,
      value: Number(gValue),
      minAmount: parseOptionalInt(gMin),
      maxAmount: parseOptionalInt(gMax),
      note: gNote.trim(),
    };
    setPendingSave({
      input,
      label: `Aturan Global (${formatCommissionRuleSummary(input)})`,
      onSuccess: () => setGNote(""),
    });
  };

  const openNewOverride = (scope: "category" | "service") => {
    setEditingRule(null);
    setOScope(scope);
    setOTargetId(scope === "category" ? (categories[0]?.id ?? "") : (services[0]?.id ?? ""));
    setOEnabled(true);
    setOType("percentage");
    setOValue("0");
    setOMin("");
    setOMax("");
    setONote("");
    setOverrideModalOpen(true);
  };

  const openEditOverride = (rule: CommissionRule) => {
    if (rule.scope === "global") return;
    setEditingRule(rule);
    setOScope(rule.scope);
    setOTargetId(rule.targetId ?? "");
    setOEnabled(rule.enabled);
    setOType(rule.type);
    setOValue(String(rule.value));
    setOMin(rule.minAmount != null ? String(rule.minAmount) : "");
    setOMax(rule.maxAmount != null ? String(rule.maxAmount) : "");
    setONote("");
    setOverrideModalOpen(true);
  };

  const requestSaveOverride = (e: React.FormEvent) => {
    e.preventDefault();
    const targetName =
      oScope === "category"
        ? (categories.find((c) => c.id === oTargetId)?.name ?? oTargetId)
        : (services.find((s) => s.id === oTargetId)?.title ?? oTargetId);
    const input: SaveCommissionRuleInput = {
      scope: oScope,
      targetId: oTargetId,
      enabled: oEnabled,
      type: oType,
      value: Number(oValue),
      minAmount: parseOptionalInt(oMin),
      maxAmount: parseOptionalInt(oMax),
      note: oNote.trim(),
    };
    setPendingSave({
      input,
      label: `Aturan ${COMMISSION_SCOPE_LABEL[oScope]} "${targetName}" (${formatCommissionRuleSummary(input)})`,
      onSuccess: () => setOverrideModalOpen(false),
    });
  };

  const confirmSaveRule = async () => {
    if (!user || !pendingSave) return;
    setSaving(true);
    try {
      await saveCommissionRule(user, pendingSave.input);
      toast.success("Pengaturan komisi transaksi berhasil disimpan dan dicatat ke riwayat.");
      pendingSave.onSuccess?.();
      setPendingSave(null);
      await loadBase();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteRule = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCommissionRule(user, deleteTarget.id, deleteNote);
      toast.info(`Aturan khusus "${deleteTarget.targetName}" dihapus.`);
      setDeleteTarget(null);
      setDeleteNote("");
      await loadBase();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleRunSimulation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSimulating(true);
    setSimError(null);
    try {
      const selectedSvc = services.find((s) => s.id === simServiceId) ?? null;
      const effectiveCatId = selectedSvc?.categoryId ?? (simCategoryId || null);
      const res = await simulateCommission(user, {
        grossAmount: Math.trunc(Number(simPrice)),
        categoryId: effectiveCatId,
        serviceId: simServiceId || null,
        draftRule:
          simMode === "draft"
            ? {
                scope: "global",
                targetId: null,
                targetName: "Draft Form Global",
                enabled: gEnabled,
                type: gType,
                value: Number(gValue),
                minAmount: parseOptionalInt(gMin),
                maxAmount: parseOptionalInt(gMax),
              }
            : undefined,
      });
      setSimResult(res);
    } catch (err) {
      setSimResult(null);
      setSimError(errorMessage(err));
    } finally {
      setSimulating(false);
    }
  };

  const handleConfirmRefund = async () => {
    if (!user || !refundTarget) return;
    setRefundBusy(true);
    try {
      await recordCommissionRefund(user, {
        orderId: refundTarget.orderId,
        reason: refundReason,
      });
      toast.success(`Catatan koreksi refund untuk pesanan ${refundTarget.orderCode} berhasil disimpan.`);
      setRefundTarget(null);
      setRefundReason("");
      await loadReport();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRefundBusy(false);
    }
  };

  const handleExportReportCSV = () => {
    if (!report || report.rows.length === 0) return;
    const csv = toCSV(
      report.rows.map((r) => ({
        Kode_Pesanan: r.orderCode,
        Tanggal_Pesanan: formatDate(r.createdAt, true),
        Tanggal_Diperoleh: r.earnedAt ? formatDate(r.earnedAt, true) : "-",
        Kategori: r.categoryName,
        Layanan: r.serviceTitle,
        Mahasiswa: r.studentName,
        UMKM: r.umkmName,
        Harga_Layanan_IDR: r.grossAmount,
        Status_Komisi: r.refunded ? "Dikoreksi Refund" : COMMISSION_STATUS_META[r.commissionStatus].label,
        Tarif_Snapshot: r.ruleSummary,
        Komisi_Awal_IDR: r.baseCommissionAmount,
        Koreksi_Refund_IDR: r.adjustmentTotal,
        Komisi_Bersih_IDR: r.effectiveCommissionAmount,
        Pendapatan_Bersih_Mahasiswa_IDR: r.studentNetAmount,
      })),
    );
    downloadText("laporan-komisi-transaksi-kampuskarya.csv", csv);
  };

  const overrideCols: Column<CommissionRule>[] = [
    {
      key: "scope",
      header: "Prioritas",
      render: (r) => (
        <Badge tone={r.scope === "service" ? "navy" : "info"}>
          {r.scope === "service" ? "1. Layanan" : "2. Kategori"}
        </Badge>
      ),
    },
    {
      key: "target",
      header: "Target",
      render: (r) => <span className="font-semibold text-slate-900">{r.targetName}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <Badge tone={r.enabled ? "success" : "neutral"}>{r.enabled ? "Aktif" : "Nonaktif (Rp0)"}</Badge>,
    },
    {
      key: "rate",
      header: "Tarif",
      render: (r) => <span className="text-xs font-medium text-slate-700">{formatCommissionRuleSummary(r)}</span>,
    },
    {
      key: "updated",
      header: "Diubah",
      render: (r) => (
        <div className="text-xs text-slate-600">
          <p>{formatDate(r.updatedAt, true)}</p>
          <p className="text-[11px]">{r.updatedByName}</p>
        </div>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      className: "text-right",
      render: (r) => (
        <div className="flex justify-end gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => openEditOverride(r)}>
            <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
            Ubah
          </Button>
          <Button
            variant="danger"
            size="sm"
            aria-label={`Hapus aturan ${r.targetName}`}
            onClick={() => setDeleteTarget(r)}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  const reportCols: Column<CommissionReportRow>[] = [
    {
      key: "order",
      header: "Pesanan",
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.orderCode}</p>
          <p className="line-clamp-1 text-xs text-slate-600">{r.serviceTitle}</p>
          <p className="text-[11px] text-slate-500">{r.categoryName}</p>
        </div>
      ),
    },
    {
      key: "student",
      header: "Mahasiswa",
      render: (r) => (
        <div className="text-xs">
          <p className="font-medium text-slate-900">{r.studentName}</p>
          <p className="text-[11px] text-slate-500">UMKM: {r.umkmName}</p>
        </div>
      ),
    },
    {
      key: "gross",
      header: "Harga & Tarif",
      render: (r) => (
        <div className="text-xs">
          <p className="font-bold text-slate-900">{formatRupiah(r.grossAmount)}</p>
          <p className="text-[11px] text-slate-600">{r.ruleSummary}</p>
        </div>
      ),
    },
    {
      key: "commission",
      header: "Komisi & Bersih",
      render: (r) => (
        <div className="text-xs">
          <p className="font-bold text-navy-800">
            Komisi: {formatRupiah(r.effectiveCommissionAmount)}
            {r.adjustmentTotal < 0 && (
              <span className="ml-1 text-[11px] font-medium text-red-700">
                (koreksi {formatRupiah(r.adjustmentTotal)})
              </span>
            )}
          </p>
          <p className="text-[11px] text-emerald-800">Bersih Mhs: {formatRupiah(r.studentNetAmount)}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <div className="flex flex-col items-start gap-1">
          <CommissionStatusBadge status={r.commissionStatus} refunded={r.refunded} />
          <OrderStatusBadge status={r.orderStatus} />
        </div>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      className: "text-right",
      render: (r) =>
        r.orderStatus === "completed" && !r.refunded ? (
          <Button variant="secondary" size="sm" onClick={() => setRefundTarget(r)}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Koreksi Refund
          </Button>
        ) : (
          <span className="text-xs text-slate-500">{r.refunded ? "Terkoreksi" : "-"}</span>
        ),
    },
  ];

  const historyCols: Column<CommissionRuleHistory>[] = [
    {
      key: "date",
      header: "Waktu",
      render: (h) => <span className="text-xs text-slate-700">{formatDate(h.createdAt, true)}</span>,
    },
    {
      key: "admin",
      header: "Admin",
      render: (h) => <span className="text-xs font-semibold text-slate-900">{h.changedByName}</span>,
    },
    {
      key: "scope",
      header: "Aturan",
      render: (h) => (
        <div className="text-xs">
          <Badge tone={h.scope === "service" ? "navy" : h.scope === "category" ? "info" : "neutral"}>
            {COMMISSION_SCOPE_LABEL[h.scope]}
          </Badge>
          <p className="mt-1 font-medium text-slate-800">{h.targetName}</p>
        </div>
      ),
    },
    {
      key: "change",
      header: "Perubahan",
      render: (h) => (
        <div className="text-xs text-slate-700">
          <p>
            <span className="text-slate-500">Sebelum:</span>{" "}
            {h.before ? formatCommissionRuleSummary(h.before) : "(Baru)"}
          </p>
          <p>
            <span className="text-slate-500">Sesudah:</span>{" "}
            <strong>{h.after ? formatCommissionRuleSummary(h.after) : "(Dihapus)"}</strong>
          </p>
        </div>
      ),
    },
    {
      key: "note",
      header: "Catatan",
      render: (h) => <span className="text-xs text-slate-600">{h.note || "-"}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Komisi Transaksi"
        description="Atur skema komisi berbasis keberhasilan (success-based fee) yang hanya dipotong dari pendapatan mahasiswa saat pesanan selesai."
      />

      <div className="flex items-start gap-3 rounded-xl border border-navy-200 bg-navy-50/60 p-4 text-xs text-slate-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-800" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold text-navy-900">
            Hanya Komisi Transaksi — Tanpa Pajak &amp; Tanpa Biaya Admin
          </p>
          <p>
            UMKM membayar tepat sesuai harga layanan tanpa tambahan apa pun. Komisi dipotong dari pendapatan mahasiswa
            hanya bila pesanan selesai. Prioritas aturan: <strong>Layanan &gt; Kategori &gt; Global</strong>. Perubahan
            tarif hanya berlaku untuk pesanan baru dan tidak mengubah pesanan lama.
          </p>
        </div>
      </div>

      {/* Tabs responsif */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Menu Komisi Transaksi">
        {(
          [
            { key: "settings", label: "Pengaturan & Aturan", icon: <Sliders className="h-4 w-4" aria-hidden="true" /> },
            { key: "simulator", label: "Simulasi Perhitungan", icon: <Calculator className="h-4 w-4" aria-hidden="true" /> },
            { key: "report", label: "Laporan Komisi", icon: <Percent className="h-4 w-4" aria-hidden="true" /> },
            { key: "history", label: `Riwayat Perubahan (${histories.length})`, icon: <History className="h-4 w-4" aria-hidden="true" /> },
          ] as Array<{ key: TabKey; label: string; icon: React.ReactNode }>
        ).map((item) => (
          <Button
            key={item.key}
            role="tab"
            aria-selected={tab === item.key}
            variant={tab === item.key ? "primary" : "secondary"}
            size="sm"
            onClick={() => setTab(item.key)}
          >
            {item.icon}
            {item.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <LoadingState message="Memuat pengaturan komisi transaksi..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadBase()} />
      ) : tab === "settings" ? (
        <div className="space-y-6">
          {/* Pengaturan Global */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Pengaturan Komisi Global (Prioritas 3 — Default)</CardTitle>
                  <CardDescription>
                    Berlaku untuk seluruh layanan yang tidak memiliki aturan khusus kategori atau layanan. Nilai awal 0
                    dan nonaktif.
                  </CardDescription>
                </div>
                <Badge tone={globalRule?.enabled ? "success" : "neutral"}>
                  {globalRule?.enabled ? `Aktif: ${formatCommissionRuleSummary(globalRule)}` : "Nonaktif (0%)"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={requestSaveGlobal} className="space-y-4">
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Aktifkan Komisi Transaksi Global</p>
                    <p className="text-xs text-slate-600">
                      Jika nonaktif, komisi global bernilai Rp0 (kecuali ada aturan khusus kategori/layanan yang aktif).
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-800">
                    <input
                      type="checkbox"
                      checked={gEnabled}
                      onChange={(e) => setGEnabled(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-navy-800 focus:ring-navy-700"
                    />
                    {gEnabled ? "Aktif" : "Nonaktif"}
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Select
                    label="Jenis Komisi"
                    value={gType}
                    onChange={(e) => setGType(e.target.value as CommissionFeeType)}
                  >
                    <option value="percentage">{COMMISSION_TYPE_LABEL.percentage}</option>
                    <option value="fixed">{COMMISSION_TYPE_LABEL.fixed}</option>
                  </Select>
                  <Input
                    label={gType === "percentage" ? "Persentase (0–100%)" : "Nominal Tetap (Rp)"}
                    type="number"
                    min={0}
                    max={gType === "percentage" ? 100 : 100000000}
                    step={gType === "percentage" ? "0.5" : "1000"}
                    value={gValue}
                    onChange={(e) => setGValue(e.target.value)}
                    required
                  />
                  <Input
                    label="Komisi Minimum (Rp, opsional)"
                    type="number"
                    min={0}
                    step={500}
                    placeholder="Kosongkan jika tanpa batas"
                    value={gMin}
                    onChange={(e) => setGMin(e.target.value)}
                  />
                  <Input
                    label="Komisi Maksimum (Rp, opsional)"
                    type="number"
                    min={0}
                    step={500}
                    placeholder="Kosongkan jika tanpa batas"
                    value={gMax}
                    onChange={(e) => setGMax(e.target.value)}
                  />
                </div>

                <Input
                  label="Catatan Perubahan (Opsional)"
                  placeholder="Contoh: Aktivasi komisi perkenalan 5% untuk pesanan selesai"
                  value={gNote}
                  onChange={(e) => setGNote(e.target.value)}
                />

                <div className="flex justify-end">
                  <Button type="submit">
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Simpan Pengaturan Global
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Override per Kategori & Layanan */}
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Aturan Khusus per Kategori &amp; Layanan</CardTitle>
                <CardDescription>
                  Urutan prioritas: <strong>1. Layanan</strong> → <strong>2. Kategori</strong> →{" "}
                  <strong>3. Global</strong>. Aturan khusus juga dapat dinonaktifkan untuk membebaskan komisi (Rp0).
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => openNewOverride("category")}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Aturan Kategori
                </Button>
                <Button size="sm" onClick={() => openNewOverride("service")}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Aturan Layanan
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={overrideCols}
                rows={overrideRules}
                empty="Belum ada aturan khusus per kategori atau layanan. Semua layanan mengikuti pengaturan global."
              />
            </CardContent>
          </Card>
        </div>
      ) : tab === "simulator" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Simulasi Perhitungan Komisi (Server)</CardTitle>
              <CardDescription>
                Uji hasil pemotongan komisi dan pendapatan bersih mahasiswa menggunakan fungsi perhitungan tunggal.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRunSimulation} className="space-y-4">
                <Select
                  label="Sumber Tarif Simulasi"
                  value={simMode}
                  onChange={(e) => setSimMode(e.target.value as "active" | "draft")}
                >
                  <option value="active">Gunakan Aturan Tersimpan (Prioritas Layanan &gt; Kategori &gt; Global)</option>
                  <option value="draft">Uji Draft Form Global Saat Ini (Belum Disimpan)</option>
                </Select>

                <Input
                  label="Harga Layanan (Rp)"
                  type="number"
                  min={0}
                  step={5000}
                  value={simPrice}
                  onChange={(e) => setSimPrice(e.target.value)}
                  required
                />

                {simMode === "active" && (
                  <>
                    <Select
                      label="Kategori (Opsional)"
                      value={simCategoryId}
                      onChange={(e) => {
                        setSimCategoryId(e.target.value);
                        setSimServiceId("");
                      }}
                    >
                      <option value="">(Gunakan Global / Tidak Pilih Kategori)</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </Select>

                    <Select
                      label="Layanan Spesifik (Opsional — Prioritas Tertinggi)"
                      value={simServiceId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setSimServiceId(nextId);
                        const matched = services.find((s) => s.id === nextId);
                        if (matched) setSimCategoryId(matched.categoryId);
                      }}
                    >
                      <option value="">(Tidak Pilih Layanan Spesifik)</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </Select>
                  </>
                )}

                <Button type="submit" loading={simulating} className="w-full">
                  <Calculator className="h-4 w-4" aria-hidden="true" />
                  Hitung Simulasi
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Hasil Simulasi</CardTitle>
              <CardDescription>Perhitungan bulat dalam Rupiah — tanpa pajak &amp; tanpa biaya admin.</CardDescription>
            </CardHeader>
            <CardContent>
              {simError ? (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                  {simError}
                </div>
              ) : !simResult ? (
                <p className="text-sm text-slate-600">
                  Isi harga layanan di sebelah kiri lalu klik <strong>Hitung Simulasi</strong> untuk melihat rincian.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                    <p className="text-slate-600">Aturan yang Berlaku:</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge tone="navy">{COMMISSION_SCOPE_LABEL[simResult.rule.scope]}</Badge>
                      <span className="font-semibold text-slate-900">{simResult.rule.targetName}</span>
                      <span className="text-slate-600">• {formatCommissionRuleSummary(simResult.rule)}</span>
                    </div>
                  </div>

                  <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between px-4 py-3 text-sm">
                      <dt className="text-slate-600">Dibayar oleh UMKM (Harga Layanan)</dt>
                      <dd className="font-bold text-slate-900">{formatRupiah(simResult.grossAmount)}</dd>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3 text-sm">
                      <dt className="text-slate-600">
                        Komisi Transaksi (Saat Pesanan Selesai)
                        {simResult.appliedMinCap && <span className="ml-1 text-xs text-navy-700">(batas min)</span>}
                        {simResult.appliedMaxCap && <span className="ml-1 text-xs text-navy-700">(batas maks)</span>}
                      </dt>
                      <dd className="font-bold text-navy-800">- {formatRupiah(simResult.commissionAmount)}</dd>
                    </div>
                    <div className="flex items-center justify-between bg-emerald-50/70 px-4 py-3.5 text-sm">
                      <dt className="font-semibold text-emerald-950">Pendapatan Bersih Mahasiswa</dt>
                      <dd className="text-base font-extrabold text-emerald-800">
                        {formatRupiah(simResult.studentNetAmount)}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : tab === "report" ? (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Filter Laporan Komisi</CardTitle>
                <CardDescription>Filter berdasarkan periode tanggal, kategori layanan, mahasiswa, dan status komisi.</CardDescription>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleExportReportCSV}
                disabled={!report || report.rows.length === 0}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Ekspor CSV
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <Input
                  label="Dari Tanggal"
                  type="date"
                  value={reportFrom}
                  onChange={(e) => setReportFrom(e.target.value)}
                />
                <Input
                  label="Sampai Tanggal"
                  type="date"
                  value={reportTo}
                  onChange={(e) => setReportTo(e.target.value)}
                />
                <Select label="Kategori" value={reportCategory} onChange={(e) => setReportCategory(e.target.value)}>
                  <option value="all">Semua Kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Select label="Mahasiswa" value={reportStudent} onChange={(e) => setReportStudent(e.target.value)}>
                  <option value="all">Semua Mahasiswa</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </Select>
                <Select label="Status Komisi" value={reportStatus} onChange={(e) => setReportStatus(e.target.value)}>
                  <option value="all">Semua Status</option>
                  <option value="estimated">Estimasi</option>
                  <option value="earned">Diperoleh</option>
                  <option value="cancelled">Batal</option>
                  <option value="refunded">Dikoreksi Refund</option>
                </Select>
              </div>
            </CardContent>
          </Card>

          {reportLoading || !report ? (
            <LoadingState message="Memuat laporan komisi transaksi..." />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Komisi Estimasi"
                  value={formatRupiah(report.summary.estimatedTotal)}
                  hint={`${report.summary.estimatedCount} pesanan berjalan/revisi`}
                />
                <StatCard
                  label="Komisi Diperoleh (Bersih)"
                  value={formatRupiah(report.summary.earnedNetTotal)}
                  hint={`Bruto ${formatRupiah(report.summary.earnedGrossTotal)} (${report.summary.earnedCount} selesai)`}
                />
                <StatCard
                  label="Koreksi Refund"
                  value={formatRupiah(report.summary.refundCorrectionTotal)}
                  hint={`${report.summary.refundCount} catatan koreksi refund`}
                />
                <StatCard
                  label="Komisi Batal"
                  value={formatRupiah(0)}
                  hint={`${report.summary.cancelledCount} pesanan batal/ditolak`}
                />
              </div>

              <DataTable
                columns={reportCols}
                rows={report.rows}
                empty="Belum ada data pesanan yang cocok dengan filter laporan komisi."
              />

              {report.adjustments.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Riwayat Catatan Koreksi Refund ({report.adjustments.length})</CardTitle>
                    <CardDescription>
                      Catatan koreksi permanen (append-only) tanpa menghapus catatan komisi awal.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="divide-y divide-slate-100">
                    {report.adjustments.map((adj) => (
                      <div key={adj.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0 text-xs">
                        <div>
                          <p className="font-semibold text-slate-900">
                            {adj.orderCode} — {adj.studentName}
                          </p>
                          <p className="text-slate-600">Alasan: {adj.reason}</p>
                          <p className="text-[11px] text-slate-500">
                            Dicatat oleh {adj.createdByName} • {formatDate(adj.createdAt, true)}
                          </p>
                        </div>
                        <div className="text-right">
                          <Badge tone="danger">Koreksi Komisi {formatRupiah(adj.commissionDelta)}</Badge>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      ) : (
        <DataTable
          columns={historyCols}
          rows={histories}
          empty="Belum ada riwayat perubahan pengaturan komisi transaksi."
        />
      )}

      {/* Modal Tambah/Edit Aturan Khusus Kategori/Layanan */}
      <Modal
        open={overrideModalOpen}
        onClose={() => setOverrideModalOpen(false)}
        title={
          editingRule
            ? `Ubah Aturan Khusus ${COMMISSION_SCOPE_LABEL[oScope]}`
            : `Tambah Aturan Khusus ${COMMISSION_SCOPE_LABEL[oScope]}`
        }
        description="Aturan khusus mengalahkan aturan dengan prioritas di bawahnya (Layanan > Kategori > Global)."
        size="lg"
      >
        <form onSubmit={requestSaveOverride} className="space-y-4">
          {oScope === "category" ? (
            <Select
              label="Pilih Kategori"
              value={oTargetId}
              onChange={(e) => setOTargetId(e.target.value)}
              disabled={Boolean(editingRule)}
              required
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          ) : (
            <Select
              label="Pilih Layanan"
              value={oTargetId}
              onChange={(e) => setOTargetId(e.target.value)}
              disabled={Boolean(editingRule)}
              required
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </Select>
          )}

          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <span className="text-sm font-medium text-slate-800">Status Aturan Khusus</span>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={oEnabled}
                onChange={(e) => setOEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-navy-800"
              />
              {oEnabled ? "Aktif" : "Nonaktif (Bebas Komisi Rp0)"}
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Jenis Komisi"
              value={oType}
              onChange={(e) => setOType(e.target.value as CommissionFeeType)}
            >
              <option value="percentage">{COMMISSION_TYPE_LABEL.percentage}</option>
              <option value="fixed">{COMMISSION_TYPE_LABEL.fixed}</option>
            </Select>
            <Input
              label={oType === "percentage" ? "Persentase (0–100%)" : "Nominal Tetap (Rp)"}
              type="number"
              min={0}
              max={oType === "percentage" ? 100 : 100000000}
              step={oType === "percentage" ? "0.5" : "1000"}
              value={oValue}
              onChange={(e) => setOValue(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Minimum (Rp, opsional)"
              type="number"
              min={0}
              step={500}
              value={oMin}
              onChange={(e) => setOMin(e.target.value)}
            />
            <Input
              label="Maksimum (Rp, opsional)"
              type="number"
              min={0}
              step={500}
              value={oMax}
              onChange={(e) => setOMax(e.target.value)}
            />
          </div>

          <Input
            label="Catatan Perubahan (Opsional)"
            placeholder="Alasan pembuatan atau perubahan aturan khusus..."
            value={oNote}
            onChange={(e) => setONote(e.target.value)}
          />

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOverrideModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Lanjut Konfirmasi Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* Konfirmasi Simpan Pengaturan */}
      <ConfirmModal
        open={Boolean(pendingSave)}
        onClose={() => setPendingSave(null)}
        onConfirm={() => void confirmSaveRule()}
        title="Konfirmasi Simpan Pengaturan Komisi?"
        message={`Anda akan menyimpan: ${pendingSave?.label ?? ""}. Perubahan ini hanya berlaku untuk pesanan baru dan tidak mengubah pesanan lama.`}
        confirmLabel="Ya, Simpan Pengaturan"
        variant="primary"
        loading={saving}
      />

      {/* Konfirmasi Hapus Aturan Khusus */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDeleteRule()}
        title="Hapus Aturan Khusus Komisi?"
        message={`Aturan khusus untuk "${deleteTarget?.targetName ?? ""}" akan dihapus dan kembali mengikuti aturan prioritas di bawahnya.`}
        confirmLabel="Ya, Hapus Aturan"
        variant="danger"
        loading={deleting}
      >
        <Input
          label="Catatan Penghapusan (Opsional)"
          value={deleteNote}
          onChange={(e) => setDeleteNote(e.target.value)}
          placeholder="Contoh: Masa promo kategori berakhir"
        />
      </ConfirmModal>

      {/* Konfirmasi Catat Koreksi Refund */}
      <ConfirmModal
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        onConfirm={() => void handleConfirmRefund()}
        title="Catat Koreksi Refund Komisi?"
        message={`Membuat catatan koreksi refund untuk pesanan ${refundTarget?.orderCode ?? ""} (komisi tercatat: ${formatRupiah(refundTarget?.baseCommissionAmount ?? 0)}). Riwayat transaksi asli tetap dipertahankan.`}
        confirmLabel="Simpan Catatan Koreksi"
        variant="danger"
        loading={refundBusy}
      >
        <Textarea
          label="Alasan Koreksi Refund"
          placeholder="Jelaskan alasan refund setelah pesanan selesai..."
          value={refundReason}
          onChange={(e) => setRefundReason(e.target.value)}
          rows={3}
          required
        />
      </ConfirmModal>
    </div>
  );
}
