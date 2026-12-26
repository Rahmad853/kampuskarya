"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, RotateCcw, Save, ShieldCheck, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resetDemoData } from "@/data/demo/demo-backend";
import { canUsePasswordChange } from "@/lib/auth-policy";
import { IS_DEMO } from "@/lib/env";
import { ROLE_LABEL } from "@/lib/constants";
import { errorMessage } from "@/lib/utils";
import { changeUserPassword, updateDisplayName } from "@/services/auth.service";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/FormControls";
import { ConfirmModal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

export function AccountSettingsView() {
  const { user, authProviders, emailVerified, refresh } = useAuth();
  const router = useRouter();
  const toast = useToast();

  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  const [confirmReset, setConfirmReset] = useState(false);

  if (!user) return null;

  const hasPasswordProvider = authProviders.length === 0 || canUsePasswordChange(authProviders);
  const hasGoogleProvider = authProviders.includes("google.com");

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingName(true);
    try {
      await updateDisplayName(user.id, displayName);
      await refresh();
      toast.success("Nama akun berhasil diperbarui.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      await changeUserPassword({ currentPassword, newPassword, confirmPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Kata sandi berhasil diperbarui.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingPass(false);
    }
  };

  const handleResetDemo = () => {
    resetDemoData();
    setConfirmReset(false);
    toast.info("Data DEMO berhasil dikembalikan ke kondisi awal.");
    router.push("/login");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Akun"
        description="Kelola informasi dasar akun dan keamanan kata sandi Anda."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-4 w-4 text-navy-800" />
              Informasi Akun
            </CardTitle>
            <CardDescription>Email, metode login, dan peran akun Anda saat ini.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveName} className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {emailVerified && (
                  <Badge tone="success">
                    <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                    Email Terverifikasi
                  </Badge>
                )}
                {hasGoogleProvider && <Badge tone="navy">Terhubung dengan Google</Badge>}
                {hasPasswordProvider && <Badge tone="neutral">Email &amp; Kata Sandi</Badge>}
              </div>
              <Input label="Email" value={user.email} disabled />
              <Input label="Peran Akun" value={ROLE_LABEL[user.role]} disabled />
              <Input
                label="Nama Tampilan"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
              <Button type="submit" loading={savingName}>
                <Save className="h-4 w-4" />
                Simpan Perubahan
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-navy-800" />
              Ubah Kata Sandi
            </CardTitle>
            <CardDescription>
              {hasPasswordProvider
                ? "Gunakan kata sandi minimal 8 karakter."
                : "Keamanan kata sandi akun Anda dikelola langsung melalui Google."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {hasPasswordProvider ? (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <Input
                  label="Kata Sandi Saat Ini"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
                <Input
                  label="Kata Sandi Baru"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <Input
                  label="Konfirmasi Kata Sandi Baru"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <Button type="submit" variant="secondary" loading={savingPass}>
                  Perbarui Kata Sandi
                </Button>
              </form>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-navy-800" aria-hidden="true" />
                  <div className="space-y-1.5">
                    <p className="font-semibold text-slate-900">Login melalui Akun Google</p>
                    <p className="text-xs leading-relaxed text-slate-600">
                      Akun KampusKarya ini terdaftar menggunakan autentikasi Google. Untuk mengganti kata sandi atau
                      mengatur verifikasi 2 langkah, lakukan langsung di pengaturan keamanan Akun Google Anda.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {IS_DEMO && (
        <Card className="border-amber-200 bg-amber-50/40">
          <CardHeader>
            <CardTitle>Mode DEMO Lokal</CardTitle>
            <CardDescription>
              Aplikasi saat ini berjalan menggunakan data contoh lokal di browser (tanpa koneksi Firebase).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-600">
              Jika ingin mengulang skenario pengujian dari awal, Anda dapat mereset seluruh data contoh ke kondisi
              semula.
            </p>
            <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
              <RotateCcw className="h-4 w-4" />
              Reset Data DEMO
            </Button>
          </CardContent>
        </Card>
      )}

      <ConfirmModal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={handleResetDemo}
        title="Reset seluruh data DEMO?"
        message="Semua perubahan pesanan, layanan, dan akun baru di browser ini akan dikembalikan ke data contoh awal dan Anda akan keluar dari sesi."
        confirmLabel="Ya, Reset Data DEMO"
        variant="danger"
      />
    </div>
  );
}
