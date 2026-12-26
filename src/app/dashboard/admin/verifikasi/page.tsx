"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ExternalLink, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { errorMessage, formatDate } from "@/lib/utils";
import { decideStudentVerification, listStudentVerifications, type StudentVerificationRow } from "@/services/admin.service";
import { VerificationBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, PageHeader } from "@/components/ui/Card";
import { Select, Textarea } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Modal";
import { PrivateFileLink, PrivateImage } from "@/components/ui/PrivateFileView";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";

export default function AdminStudentVerificationPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [rows, setRows] = useState<StudentVerificationRow[]>([]);
  const [filter, setFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<StudentVerificationRow | null>(null);
  const [decision, setDecision] = useState<"verified" | "rejected">("verified");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setRows(await listStudentVerifications(user));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = rows.filter((r) => (filter === "all" ? true : r.profile.verificationStatus === filter));

  const openDecision = (row: StudentVerificationRow, dec: "verified" | "rejected") => {
    setSelected(row);
    setDecision(dec);
    setNote(dec === "verified" ? "Data profil mahasiswa dan KTM sesuai." : "");
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selected) return;
    setBusy(true);
    try {
      await decideStudentVerification(user, selected.profile.id, decision, note);
      toast.success(
        decision === "verified"
          ? `${selected.profile.fullName} berhasil diverifikasi.`
          : `Pengajuan verifikasi ${selected.profile.fullName} ditolak.`,
      );
      setSelected(null);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Verifikasi Profil Mahasiswa"
        description="Periksa identitas akademik dan KTM mahasiswa sebelum menyetujui lencana Terverifikasi."
        actions={
          <Select
            aria-label="Filter status verifikasi mahasiswa"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-52"
          >
            <option value="pending">Menunggu Verifikasi</option>
            <option value="verified">Terverifikasi</option>
            <option value="rejected">Ditolak</option>
            <option value="unverified">Belum Mengajukan</option>
            <option value="all">Semua Mahasiswa</option>
          </Select>
        }
      />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        <EmptyState title="Tidak ada data pada filter ini" />
      ) : (
        <div className="space-y-4">
          {filtered.map((row) => (
            <Card key={row.profile.id}>
              <CardContent className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">{row.profile.fullName}</h2>
                    <VerificationBadge status={row.profile.verificationStatus} />
                  </div>
                  <p className="text-xs text-slate-600">
                    {row.profile.major}
                    {row.profile.faculty ? ` (${row.profile.faculty})` : ""} — {row.profile.university}
                    {row.profile.city || row.profile.province
                      ? ` • ${[row.profile.city, row.profile.province].filter(Boolean).join(", ")}`
                      : ""}
                  </p>
                  <p className="text-xs text-slate-500">
                    Email: {row.user?.email ?? "-"} • Diajukan: {formatDate(row.profile.verificationRequestedAt, true)}
                  </p>
                  {row.profile.verificationNote && (
                    <p className="text-xs text-slate-700">Catatan: {row.profile.verificationNote}</p>
                  )}
                  {row.user?.studentCardUrl && (
                    <PrivateFileLink
                      url={row.user.studentCardUrl}
                      fileName={`ktm-${row.profile.fullName}.png`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Lihat Foto KTM
                    </PrivateFileLink>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button variant="success" size="sm" onClick={() => openDecision(row, "verified")}>
                    <Check className="h-4 w-4" />
                    Setujui Verifikasi
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => openDecision(row, "rejected")}>
                    <X className="h-4 w-4" />
                    Tolak
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={decision === "verified" ? "Setujui Verifikasi Mahasiswa" : "Tolak Verifikasi Mahasiswa"}
        description={selected?.profile.fullName}
      >
        <form onSubmit={handleConfirm} className="space-y-4">
          {selected?.user?.studentCardUrl && (
            <PrivateImage
              src={selected.user.studentCardUrl}
              alt="KTM Mahasiswa"
              className="max-h-56 w-full rounded-lg border border-slate-200 object-contain bg-slate-50"
            />
          )}
          <Textarea
            label={decision === "verified" ? "Catatan Persetujuan (Opsional)" : "Alasan Penolakan (Wajib)"}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            required={decision === "rejected"}
            rows={3}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSelected(null)}>
              Batal
            </Button>
            <Button type="submit" variant={decision === "verified" ? "success" : "danger"} loading={busy}>
              {decision === "verified" ? "Konfirmasi Verifikasi" : "Tolak Pengajuan"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
