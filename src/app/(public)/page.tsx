"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FolderKanban,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { listCategories, listPublicServices } from "@/services/catalog.service";
import type { Category, ServiceListing } from "@/types";
import { buttonClasses } from "@/components/ui/Button";
import { ServiceCard } from "@/components/ui/ServiceCard";
import { LoadingState } from "@/components/ui/StateViews";

const steps = [
  {
    icon: <FolderKanban className="h-5 w-5" />,
    title: "1. Cari Jasa & Paket Tetap",
    desc: "Telusuri layanan mahasiswa terverifikasi dari berbagai perguruan tinggi dengan harga, durasi, dan batas revisi yang jelas.",
  },
  {
    icon: <ClipboardList className="h-5 w-5" />,
    title: "2. Kirim Brief Standar",
    desc: "Isi formulir brief kerja terstruktur agar kebutuhan desain, konten, website, atau video langsung dipahami.",
  },
  {
    icon: <CreditCard className="h-5 w-5" />,
    title: "3. Konfirmasi & Pembayaran DP",
    desc: "Mahasiswa menerima pesanan, UMKM mengirim bukti pembayaran DP, dan Admin memverifikasi sebelum pengerjaan dimulai.",
  },
  {
    icon: <CheckCircle2 className="h-5 w-5" />,
    title: "4. Pantau, Revisi & Ulasan",
    desc: "Pantau progres kerja, ajukan revisi sesuai kuota paket, konfirmasi selesai, lalu berikan rating dan ulasan asli.",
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
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-navy-50/75 via-white to-white">
        <div className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-navy-100/60 blur-3xl" />
        <div className="pointer-events-none absolute top-40 -left-20 h-64 w-64 rounded-full bg-sky-100/60 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-navy-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-navy-800 shadow-xs">
                <BadgeCheck className="h-4 w-4 text-emerald-600" />
                Marketplace Jasa Digital Mahasiswa &amp; UMKM Seluruh Indonesia
              </div>
              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
                Kolaborasi Mahasiswa dan UMKM,{" "}
                <span className="bg-gradient-to-r from-navy-900 to-navy-600 bg-clip-text text-transparent">
                  Kembangkan Potensi Bersama.
                </span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                KampusKarya menghubungkan mahasiswa dari berbagai perguruan tinggi di Indonesia dengan UMKM yang
                membutuhkan layanan kreatif dan digital — mulai dari desain menu, poster promo, konten media sosial,
                katalog digital, website, hingga penulisan dengan harga tetap ramah UMKM.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/katalog" className={buttonClasses({ size: "lg" })}>
                  Jelajahi Katalog Jasa
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/register?role=student" className={buttonClasses({ variant: "secondary", size: "lg" })}>
                  Mulai Tawarkan Jasa
                </Link>
                <Link href="/register?role=umkm" className={buttonClasses({ variant: "ghost", size: "lg" })}>
                  Daftar sebagai UMKM
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-3 border-t border-slate-200/70 pt-6 sm:max-w-xl sm:gap-4">
                <div className="rounded-xl border border-slate-200/80 bg-white/80 p-3 shadow-xs">
                  <p className="text-base font-extrabold text-navy-800 sm:text-lg">Mulai Rp35rb</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Paket mikro harga tetap</p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white/80 p-3 shadow-xs">
                  <p className="text-base font-extrabold text-emerald-700 sm:text-lg">0% Biaya</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Tanpa biaya tambahan UMKM</p>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white/80 p-3 shadow-xs">
                  <p className="text-base font-extrabold text-navy-800 sm:text-lg">Terverifikasi</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Brief 12 poin &amp; batas revisi</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-navy-100 bg-white/95 p-6 shadow-md backdrop-blur-xs">
                <h2 className="text-xs font-bold uppercase tracking-wider text-navy-800">
                  Manfaat untuk Kedua Pihak
                </h2>
                <div className="mt-4 space-y-3.5">
                  <div className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 transition-colors hover:border-navy-200 hover:bg-navy-50/30">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-800 text-white">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Untuk UMKM Seluruh Indonesia</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Dapatkan layanan kreatif dan digital dengan paket harga tetap, portofolio mahasiswa yang dapat
                        diperiksa, serta alur brief dan revisi yang rapi.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 transition-colors hover:border-navy-200 hover:bg-navy-50/30">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-700 text-white">
                      <GraduationCap className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Untuk Mahasiswa Lintas Perguruan Tinggi</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Ubah keahlian desain, web, video, atau penulisan menjadi proyek UMKM nyata untuk membangun
                        portofolio profesional, reputasi, dan penghasilan.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 transition-colors hover:border-emerald-200 hover:bg-emerald-50/30">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Terverifikasi &amp; Transparan</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Mahasiswa diverifikasi KTM oleh Admin sebelum menerbitkan layanan. Rating hanya berasal dari
                        pesanan selesai tanpa ulasan palsu.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kategori Layanan */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Kategori Layanan Unggulan</h2>
            <p className="mt-1 text-sm text-slate-600">
              Temukan berbagai layanan kreatif dan digital yang dibutuhkan usaha Anda.
            </p>
          </div>
          <Link href="/katalog" className="text-sm font-semibold text-navy-800 hover:underline">
            Lihat semua layanan &rarr;
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.slice(0, 8).map((cat) => (
            <Link
              key={cat.id}
              href={`/katalog?kategori=${cat.slug}`}
              className="group rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-navy-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-800 transition-colors group-hover:bg-navy-800 group-hover:text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <ArrowRight className="h-4 w-4 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-navy-700" />
              </div>
              <h3 className="mt-3.5 text-sm font-bold text-slate-900 group-hover:text-navy-800">{cat.name}</h3>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">{cat.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Layanan Tersedia */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Layanan Mahasiswa Tersedia</h2>
              <p className="mt-1 text-sm text-slate-600">
                Ditawarkan oleh mahasiswa terverifikasi dari berbagai perguruan tinggi di Indonesia.
              </p>
            </div>
            <Link href="/katalog" className={buttonClasses({ variant: "secondary", size: "sm" })}>
              Buka Katalog Lengkap
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6">
            {loading ? (
              <LoadingState message="Memuat daftar layanan..." variant="cards" />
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
          <h2 className="text-2xl font-bold text-slate-900">Cara Kerja KampusKarya</h2>
          <p className="mt-1 text-sm text-slate-600">
            Alur pemesanan jelas dari pengajuan brief hingga penyelesaian pekerjaan dan ulasan.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, idx) => (
            <div
              key={s.title}
              className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-navy-200 hover:shadow-md"
            >
              <span className="pointer-events-none absolute top-3 right-4 text-3xl font-black text-slate-100 select-none">
                0{idx + 1}
              </span>
              <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-navy-800 text-white shadow-xs">
                {s.icon}
              </div>
              <h3 className="relative mt-4 text-sm font-bold text-slate-900">{s.title}</h3>
              <p className="relative mt-1.5 text-xs leading-relaxed text-slate-600">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Ajakan Bergabung */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-navy-800 px-6 py-10 text-white sm:px-10 sm:py-12">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-slate-100">
                <MapPin className="h-3.5 w-3.5" />
                Terbuka untuk Mahasiswa &amp; UMKM di 38 Provinsi Indonesia
              </div>
              <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
                Siap Berkolaborasi di KampusKarya?
              </h2>
              <p className="mt-2 text-sm text-slate-200 sm:text-base">
                Daftar gratis sebagai UMKM untuk memesan jasa kreatif dan digital, atau bergabung sebagai mahasiswa
                untuk menawarkan keahlian dan membangun portofolio proyek nyata.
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
                Mulai Tawarkan Jasa
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
