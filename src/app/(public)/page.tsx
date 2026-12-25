"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FolderKanban,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { listCategories, listPublicServices } from "@/services/catalog.service";
import type { Category, ServiceListing } from "@/types";
import { Button } from "@/components/ui/Button";
import { ServiceCard } from "@/components/ui/ServiceCard";
import { LoadingState } from "@/components/ui/StateViews";

const steps = [
  {
    icon: <FolderKanban className="h-5 w-5" />,
    title: "1. Pilih Paket Harga Tetap",
    desc: "Telusuri portofolio mahasiswa terverifikasi dan pilih paket dengan harga, durasi, serta batas revisi yang jelas.",
  },
  {
    icon: <ClipboardList className="h-5 w-5" />,
    title: "2. Kirim Brief Standar",
    desc: "Isi formulir brief kerja terstruktur agar kebutuhan desain, teks, ukuran, dan tenggat langsung dipahami.",
  },
  {
    icon: <CreditCard className="h-5 w-5" />,
    title: "3. Konfirmasi & DP Simulasi",
    desc: "Mahasiswa menyetujui pesanan, UMKM mengunggah bukti DP (simulasi MVP), dan Admin memverifikasi sebelum kerja dimulai.",
  },
  {
    icon: <CheckCircle2 className="h-5 w-5" />,
    title: "4. Pantau, Revisi & Ulasan",
    desc: "Pantau progres kerja, ajukan revisi sesuai batas paket, konfirmasi selesai, lalu berikan rating dan ulasan.",
  },
];

export default function LandingPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([listCategories(true), listPublicServices()])
      .then(([cats, svcs]) => {
        setCategories(cats);
        setServices(svcs.slice(0, 6));
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-navy-100 bg-navy-50 px-3 py-1 text-xs font-semibold text-navy-800">
                <BadgeCheck className="h-4 w-4" />
                Fokus Awal UIN Alauddin Makassar &amp; UMKM Seluruh Indonesia
              </div>
              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
                Layanan Digital Terjangkau untuk UMKM dari Mahasiswa Terverifikasi
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                KampusKarya mempertemukan pelaku UMKM dengan mahasiswa kreatif melalui paket harga tetap mulai{" "}
                <strong className="text-slate-900">Rp35.000</strong>, portofolio terverifikasi, formulir brief standar,
                dan pemantauan pekerjaan yang transparan.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/katalog">
                  <Button size="lg">
                    Jelajahi Katalog Layanan
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/register?role=umkm">
                  <Button variant="secondary" size="lg">
                    Daftar sebagai UMKM
                  </Button>
                </Link>
                <Link href="/register?role=student">
                  <Button variant="ghost" size="lg">
                    Tawarkan Jasa (Mahasiswa)
                  </Button>
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-100 pt-6 sm:max-w-lg">
                <div>
                  <p className="text-lg font-bold text-navy-800">Rp35rb–150rb</p>
                  <p className="text-xs text-slate-500">Rentang paket harga tetap</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-navy-800">Brief Standar</p>
                  <p className="text-xs text-slate-500">12 poin kebutuhan jelas</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-navy-800">Revisi Terukur</p>
                  <p className="text-xs text-slate-500">Batas revisi sesuai paket</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-navy-800">Mengapa KampusKarya?</p>
                <div className="mt-4 space-y-4">
                  <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-navy-800" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Portofolio &amp; Verifikasi Jelas</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Periksa karya asli mahasiswa dan status verifikasi admin sebelum memesan. Tidak ada rating palsu.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
                    <ClipboardList className="mt-0.5 h-5 w-5 shrink-0 text-navy-800" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Bukan Pemesanan Manual di Chat</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Seluruh brief, file referensi, progres pengerjaan, dan riwayat revisi tersimpan rapi per pesanan.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
                    <Users className="mt-0.5 h-5 w-5 shrink-0 text-navy-800" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Pengalaman Proyek Nyata Mahasiswa</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Mahasiswa memperoleh proyek UMKM nyata untuk membangun portofolio, reputasi, dan penghasilan.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kategori */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Kategori Layanan Digital</h2>
            <p className="mt-1 text-sm text-slate-600">
              Pilih kategori yang paling sesuai dengan kebutuhan promosi dan identitas usaha Anda.
            </p>
          </div>
          <Link href="/katalog" className="text-sm font-semibold text-navy-800 hover:underline">
            Lihat semua layanan &rarr;
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/katalog?kategori=${cat.slug}`}
              className="rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-navy-300 hover:shadow-xs"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-800">
                <Sparkles className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-slate-900">{cat.name}</h3>
              <p className="mt-1 line-clamp-2 text-xs text-slate-600">{cat.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Layanan Unggulan */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Katalog Layanan Aktif</h2>
              <p className="mt-1 text-sm text-slate-600">
                Paket harga tetap dengan estimasi pengerjaan dan batas revisi yang transparan.
              </p>
            </div>
            <Link href="/katalog">
              <Button variant="secondary" size="sm">
                Buka Katalog Lengkap
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="mt-6">
            {loading ? (
              <LoadingState message="Memuat daftar layanan..." />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {services.map((listing) => (
                  <ServiceCard key={listing.service.id} listing={listing} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Cara Kerja */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold text-slate-900">Alur Kerja Terstruktur</h2>
          <p className="mt-1 text-sm text-slate-600">
            Dirancang agar UMKM dan mahasiswa bekerja sama secara tertib dari awal hingga selesai.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div key={s.title} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-800 text-white">
                {s.icon}
              </div>
              <h3 className="mt-4 text-sm font-bold text-slate-900">{s.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-navy-800 px-6 py-10 text-white sm:px-10 sm:py-12">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold sm:text-3xl">Siap Mulai Kolaborasi di KampusKarya?</h2>
              <p className="mt-2 text-sm text-slate-200 sm:text-base">
                Daftar gratis sebagai pelaku UMKM untuk memesan jasa digital, atau sebagai mahasiswa untuk menawarkan
                keahlian dan membangun portofolio proyek nyata.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/register?role=umkm"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-white px-5 text-sm font-semibold text-navy-900 transition-colors hover:bg-slate-100"
              >
                Daftar UMKM
              </Link>
              <Link
                href="/register?role=student"
                className="inline-flex h-10 items-center justify-center rounded-lg border border-white/40 bg-navy-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-600"
              >
                Daftar Mahasiswa
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
