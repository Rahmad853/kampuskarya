"use client";

import { useEffect, useState } from "react";
import { Plus, Save, ShieldCheck, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { INDONESIA_PROVINCES, SUGGESTED_SKILLS } from "@/lib/constants";
import { IS_DEMO } from "@/lib/env";
import { errorMessage } from "@/lib/utils";
import { saveStudentProfile, submitStudentVerification } from "@/services/profile.service";
import type { Attachment } from "@/types";
import { VerificationBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader } from "@/components/ui/Card";
import { FileUpload } from "@/components/ui/FileUpload";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { useToast } from "@/components/ui/Toast";

export default function StudentProfilePage() {
  const { user, studentProfile, refresh } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState("");
  const [university, setUniversity] = useState("");
  const [faculty, setFaculty] = useState("");
  const [major, setMajor] = useState("");
  const [semester, setSemester] = useState("");
  const [city, setCity] = useState("");
  const [province, setProvince] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState("");
  const [photoFiles, setPhotoFiles] = useState<Attachment[]>([]);
  const [ktmFiles, setKtmFiles] = useState<Attachment[]>([]);
  const [saving, setSaving] = useState(false);
  const [submittingVerif, setSubmittingVerif] = useState(false);
  const identityLocked =
    studentProfile?.verificationStatus === "verified" || studentProfile?.verificationStatus === "pending";

  useEffect(() => {
    if (!studentProfile) return;
    setFullName(studentProfile.fullName);
    setUniversity(studentProfile.university);
    setFaculty(studentProfile.faculty ?? "");
    setMajor(studentProfile.major);
    setSemester(studentProfile.semester ? String(studentProfile.semester) : "");
    setCity(studentProfile.city);
    setProvince(studentProfile.province ?? "");
    setBio(studentProfile.bio);
    setSkills(studentProfile.skills);
    setPhotoFiles(studentProfile.photoURL ? [{ name: "foto-profil", url: studentProfile.photoURL }] : []);
    if (user?.studentCardUrl) {
      setKtmFiles([{ name: "ktm-mahasiswa", url: user.studentCardUrl }]);
    }
  }, [studentProfile, user?.studentCardUrl]);

  const toggleSkill = (sk: string) => {
    setSkills((prev) => (prev.includes(sk) ? prev.filter((x) => x !== sk) : [...prev, sk]));
  };

  const addCustomSkill = () => {
    const clean = customSkill.trim();
    if (!clean) return;
    if (!skills.includes(clean)) setSkills((prev) => [...prev, clean]);
    setCustomSkill("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await saveStudentProfile(user, {
        fullName,
        university,
        faculty,
        major,
        semester: semester ? Number(semester) : null,
        city,
        province,
        bio,
        skills,
        photoURL: photoFiles[0]?.url ?? null,
      });
      await refresh();
      toast.success("Profil mahasiswa berhasil disimpan.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleRequestVerification = async () => {
    if (!user) return;
    if (!ktmFiles[0]?.url) {
      toast.error("Unggah foto Kartu Tanda Mahasiswa (KTM) terlebih dahulu.");
      return;
    }
    setSubmittingVerif(true);
    try {
      await submitStudentVerification(user, ktmFiles[0].url);
      await refresh();
      toast.success("Pengajuan verifikasi berhasil dikirim ke Admin!");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmittingVerif(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profil Mahasiswa & Verifikasi"
        description="Lengkapi biodata, keahlian, dan ajukan verifikasi KTM untuk menampilkan lencana Terverifikasi."
        actions={studentProfile && <VerificationBadge status={studentProfile.verificationStatus} />}
      />

      <Card>
        <CardHeader>
          <CardTitle>Data Diri &amp; Akademik</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <FileUpload
              label="Foto Profil (Opsional)"
              helper="JPG, PNG, atau WebP (maks. 2 MB)"
              purpose="student_avatar"
              value={photoFiles}
              onChange={setPhotoFiles}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Nama Lengkap"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={identityLocked}
                helper={
                  identityLocked
                    ? "Dikunci saat verifikasi KTM sedang diproses atau sudah terverifikasi."
                    : undefined
                }
                required
              />
              <Input
                label="Asal Perguruan Tinggi"
                placeholder="Contoh: Universitas Indonesia / UGM / ITB / Unhas"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                disabled={identityLocked}
                helper={
                  identityLocked
                    ? "Dikunci sesuai KTM terverifikasi. Hubungi Admin jika perlu koreksi."
                    : undefined
                }
                required
              />
              <Input
                label="Fakultas (Opsional)"
                placeholder="Contoh: Fakultas Ilmu Komputer"
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
              />
              <Input
                label="Program Studi"
                placeholder="Contoh: Teknik Informatika / DKV"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                required
              />
              <Select label="Provinsi" value={province} onChange={(e) => setProvince(e.target.value)} required>
                <option value="">Pilih Provinsi</option>
                {INDONESIA_PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Kota / Kabupaten"
                  placeholder="Mis. Bandung"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
                <Input
                  label="Semester"
                  type="number"
                  min={1}
                  max={14}
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                />
              </div>
            </div>

            <Textarea
              label="Bio & Pengalaman Singkat"
              placeholder="Ceritakan keahlian desain/digital Anda dan jenis proyek yang biasa dikerjakan..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              required
            />

            <fieldset className="space-y-2">
              <legend className="block text-sm font-medium text-slate-800">
                Keahlian <span className="text-red-600">*</span>
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_SKILLS.map((sk) => {
                  const selected = skills.includes(sk);
                  return (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => toggleSkill(sk)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        selected
                          ? "border-navy-800 bg-navy-800 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {sk}
                    </button>
                  );
                })}
              </div>
              {skills.filter((s) => !SUGGESTED_SKILLS.includes(s)).length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {skills
                    .filter((s) => !SUGGESTED_SKILLS.includes(s))
                    .map((sk) => (
                      <span
                        key={sk}
                        className="inline-flex items-center gap-1 rounded-full bg-navy-50 px-3 py-1 text-xs font-semibold text-navy-800"
                      >
                        {sk}
                        <button type="button" onClick={() => toggleSkill(sk)} aria-label={`Hapus ${sk}`}>
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                </div>
              )}
              <div className="flex gap-2 pt-1 sm:max-w-sm">
                <Input
                  aria-label="Tambah keahlian lain"
                  placeholder="Tambah keahlian lain..."
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                />
                <Button type="button" variant="secondary" onClick={addCustomSkill}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Tambah
                </Button>
              </div>
            </fieldset>

            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Simpan Profil
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Panel Verifikasi Mahasiswa */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-navy-800" />
                Verifikasi Identitas Mahasiswa
              </CardTitle>
              <CardDescription>
                KTM hanya dapat dilihat oleh Anda dan Admin untuk proses verifikasi.
              </CardDescription>
            </div>
            {studentProfile && <VerificationBadge status={studentProfile.verificationStatus} />}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {studentProfile?.verificationNote && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <strong>Catatan Admin:</strong> {studentProfile.verificationNote}
            </div>
          )}

          {studentProfile?.verificationStatus === "verified" ? (
            <p className="text-sm font-medium text-emerald-800">
              Profil mahasiswa Anda sudah terverifikasi. Lencana Terverifikasi tampil otomatis di seluruh layanan Anda.
            </p>
          ) : (
            <>
              <FileUpload
                label="Unggah Foto KTM / Bukti Mahasiswa Aktif"
                helper={
                  studentProfile?.verificationStatus === "pending"
                    ? "Pengajuan verifikasi sedang ditinjau Admin. Dokumen KTM dikunci sementara."
                    : "JPG, PNG, WebP, atau PDF (maks. 4,5 MB). Disimpan privat — hanya Anda & Admin yang berhak melihat."
                }
                purpose="student_ktm"
                required
                disabled={studentProfile?.verificationStatus === "pending"}
                value={ktmFiles}
                onChange={setKtmFiles}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  loading={submittingVerif}
                  disabled={studentProfile?.verificationStatus === "pending"}
                  onClick={() => void handleRequestVerification()}
                >
                  {studentProfile?.verificationStatus === "pending"
                    ? "Menunggu Verifikasi Admin"
                    : "Ajukan Verifikasi Mahasiswa"}
                </Button>
                {IS_DEMO && studentProfile?.verificationStatus !== "pending" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setKtmFiles([{ name: "contoh-ktm-demo.svg", url: "/demo/ktm-simulasi.svg", contentType: "image/svg+xml" }])
                    }
                  >
                    Pakai Contoh KTM (DEMO)
                  </Button>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
