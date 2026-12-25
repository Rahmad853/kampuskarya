"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { INDONESIA_PROVINCES, UMKM_BUSINESS_CATEGORIES } from "@/lib/constants";
import { errorMessage } from "@/lib/utils";
import { saveUmkmProfile } from "@/services/profile.service";
import type { Attachment } from "@/types";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, PageHeader } from "@/components/ui/Card";
import { FileUpload } from "@/components/ui/FileUpload";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { useToast } from "@/components/ui/Toast";

export default function UmkmProfilePage() {
  const { user, umkmProfile, refresh } = useAuth();
  const toast = useToast();

  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [province, setProvince] = useState("");
  const [phone, setPhone] = useState("");
  const [logoFiles, setLogoFiles] = useState<Attachment[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!umkmProfile) return;
    setBusinessName(umkmProfile.businessName);
    setOwnerName(umkmProfile.ownerName);
    setBusinessType(umkmProfile.businessType);
    setDescription(umkmProfile.description);
    setAddress(umkmProfile.address);
    setCity(umkmProfile.city);
    setProvince(umkmProfile.province ?? "");
    setPhone(umkmProfile.phone);
    setLogoFiles(umkmProfile.logoUrl ? [{ name: "logo-usaha", url: umkmProfile.logoUrl }] : []);
  }, [umkmProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await saveUmkmProfile(user, {
        businessName,
        ownerName,
        businessType,
        description,
        address,
        city,
        province,
        phone,
        logoUrl: logoFiles[0]?.url ?? null,
      });
      await refresh();
      toast.success("Profil usaha berhasil disimpan.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profil Usaha UMKM"
        description="Informasi ini ditampilkan pada pesanan Anda agar mahasiswa memahami identitas usaha."
      />

      <Card>
        <CardHeader>
          <CardTitle>Informasi Usaha</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FileUpload
              label="Logo Usaha (Opsional)"
              helper="Format JPG/PNG, maks. 5 MB"
              folder={`users/${user?.id ?? "umkm"}/logo`}
              accept="image/*"
              value={logoFiles}
              onChange={setLogoFiles}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Nama Usaha"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required
              />
              <Input
                label="Nama Pemilik / Penanggung Jawab"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                required
              />
              <Select
                label="Kategori Usaha"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                required
              >
                <option value="">Pilih Kategori Usaha</option>
                {UMKM_BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                {businessType && !UMKM_BUSINESS_CATEGORIES.includes(businessType) && (
                  <option value={businessType}>{businessType}</option>
                )}
              </Select>
              <Select
                label="Provinsi"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                required
              >
                <option value="">Pilih Provinsi</option>
                {INDONESIA_PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
              <Input
                label="Kota / Kabupaten"
                placeholder="Mis. Jakarta Selatan, Bandung, Surabaya, Makassar"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              />
              <Input
                label="Nomor WhatsApp / Telepon (Opsional)"
                placeholder="08xx-xxxx-xxxx"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Alamat Usaha (Opsional)"
                  placeholder="Jalan, kecamatan, atau detail lokasi usaha"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
            </div>

            <Textarea
              label="Deskripsi Singkat Usaha"
              placeholder="Ceritakan produk/layanan usaha Anda dan target pelanggan..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />

            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Simpan Profil Usaha
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
