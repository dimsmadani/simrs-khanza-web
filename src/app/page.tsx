"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  ClipboardPlus,
  CreditCard,
  MonitorPlay,
  RefreshCw,
  Search,
  Settings2,
  Stethoscope,
  Users,
  Volume2,
} from "lucide-react";
import type { DashboardSummary, HospitalSetting } from "@/types/simrs";
import { formatRupiah, formatTanggalIndo, getTodayISO } from "@/lib/format";
import {
  DaftarBadge,
  KodeMedisTag,
  PenjabBadge,
  StatusPanggilBadge,
  StatusPeriksaBadge,
} from "@/components/Badges";
import { useSimrsTheme } from "@/components/ThemeContext";
import { KhanzaHospitalEmblem } from "@/components/KhanzaDecor";

interface KhanzaLauncherItem {
  id: string;
  label: string;
  sublabel: string;
  href: string;
  external?: boolean;
  category: "loket" | "antrean" | "master";
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const KHANZA_LAUNCHERS: KhanzaLauncherItem[] = [
  {
    id: "reg",
    label: "Registrasi poliklinik",
    sublabel: "Input kunjungan reg_periksa",
    href: "/pendaftaran",
    category: "loket",
    icon: ClipboardPlus,
  },
  {
    id: "pasien",
    label: "Data pasien & No. RM",
    sublabel: "Master pasien & cetak kartu",
    href: "/pasien",
    category: "loket",
    icon: Users,
  },
  {
    id: "antrean",
    label: "Kontrol antrean poli",
    sublabel: "Panggil antrean & suara loket",
    href: "/antrean",
    category: "antrean",
    icon: Volume2,
  },
  {
    id: "tv",
    label: "Display TV ruang tunggu",
    sublabel: "Layar monitor antrean",
    href: "/display-antrean",
    external: true,
    category: "antrean",
    icon: MonitorPlay,
  },
  {
    id: "poli",
    label: "Poliklinik & tarif",
    sublabel: "Unit layanan & tarif baru/lama",
    href: "/master?tab=poli",
    category: "master",
    icon: Building2,
  },
  {
    id: "dokter",
    label: "Dokter & kuota harian",
    sublabel: "Jadwal praktek & nomor SIP",
    href: "/master?tab=dokter",
    category: "master",
    icon: Stethoscope,
  },
  {
    id: "penjab",
    label: "Cara bayar / penjamin",
    sublabel: "BPJS Kesehatan, umum, asuransi",
    href: "/master?tab=penjab",
    category: "master",
    icon: CreditCard,
  },
  {
    id: "setting",
    label: "Profil instansi RS",
    sublabel: "Identitas RS & kode PPK BPJS",
    href: "/master?tab=setting",
    category: "master",
    icon: Settings2,
  },
  {
    id: "rekap",
    label: "Daftar registrasi hari ini",
    sublabel: "Filter kunjungan & struk antrean",
    href: "/pendaftaran",
    category: "loket",
    icon: ClipboardList,
  },
];

export default function DashboardPage() {
  const { theme } = useSimrsTheme();
  const [tanggal, setTanggal] = useState(getTodayISO());
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [setting, setSetting] = useState<HospitalSetting | null>(null);
  const [loading, setLoading] = useState(true);

  const [menuSearch, setMenuSearch] = useState("");
  const [menuCategory, setMenuCategory] = useState<"all" | "loket" | "antrean" | "master">("all");
  const [showLiveMonitor, setShowLiveMonitor] = useState(true);

  const loadData = useCallback(async (tgl: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/dashboard?tanggal=${encodeURIComponent(tgl)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setSummary(json.summary);
        setSetting(json.setting);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(tanggal);
  }, [tanggal, loadData]);

  const filteredLaunchers = useMemo(() => {
    return KHANZA_LAUNCHERS.filter((item) => {
      if (menuCategory !== "all" && item.category !== menuCategory) return false;
      if (menuSearch.trim()) {
        const q = menuSearch.toLowerCase();
        return (
          item.label.toLowerCase().includes(q) ||
          item.sublabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [menuCategory, menuSearch]);

  const maxPoliCount = Math.max(1, ...(summary?.per_poli.map((p) => p.total) || [1]));
  const totalPenjab = Math.max(
    1,
    summary?.per_penjab.reduce((acc, p) => acc + p.total, 0) || 1
  );

  // =========================================================================
  // HOME KHANZA KLASIK (Wallpaper Hijau + Launcher Bersih + Emblem Kiri Bawah)
  // =========================================================================
  if (theme === "khanza") {
    return (
      <div className="min-h-[calc(100vh-148px)] flex flex-col justify-between gap-8">
        <div className="space-y-6">
          {/* Bar filter kategori & pencarian */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all" as const, label: "Semua menu" },
                { id: "loket" as const, label: "Loket & pasien" },
                { id: "antrean" as const, label: "Antrean & display" },
                { id: "master" as const, label: "Master & pengaturan" },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setMenuCategory(cat.id)}
                  className={`rounded-lg px-3 h-8 text-xs font-medium transition-colors duration-150 border ${
                    menuCategory === cat.id
                      ? "bg-[#b8005e] text-white border-[#9a004e]"
                      : "bg-white/85 text-zinc-700 border-zinc-900/12 hover:bg-white"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search
                  className="h-4 w-4 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2"
                  strokeWidth={1.5}
                />
                <input
                  type="text"
                  placeholder="Cari menu"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  className="rounded-lg border border-zinc-900/12 bg-white/90 pl-8 pr-3 h-8 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-[#b8005e] focus:bg-white focus:outline-none w-48 transition-colors duration-150"
                />
              </div>
              <button
                type="button"
                onClick={() => loadData(tanggal)}
                className="rounded-lg border border-zinc-900/12 bg-white/90 h-8 w-8 flex items-center justify-center text-zinc-600 hover:bg-white transition-colors duration-150"
                title="Muat ulang"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                  strokeWidth={1.5}
                />
              </button>
            </div>
          </div>

          {/* Grid Launcher Ikon SIMRS Khanza — seragam, tenang, tanpa gradien pelangi */}
          <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {filteredLaunchers.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noopener noreferrer" : undefined}
                  className="group flex flex-col items-center text-center rounded-xl px-4 py-5 border border-transparent hover:bg-white/80 hover:border-zinc-900/10 hover:shadow-[0_2px_8px_rgba(0,0,0,0.05)] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8005e]/40"
                >
                  <div className="h-12 w-12 rounded-xl bg-white border border-zinc-900/12 shadow-[0_1px_2px_rgba(0,0,0,0.06)] flex items-center justify-center group-hover:border-[#b8005e]/35 transition-colors duration-150">
                    <Icon
                      className="h-5 w-5 text-zinc-700 group-hover:text-[#b8005e] transition-colors duration-150"
                      strokeWidth={1.5}
                    />
                  </div>
                  <div className="mt-3 text-[13px] font-medium text-zinc-900 leading-snug">
                    {item.label}
                  </div>
                  <div className="mt-1 text-xs font-normal text-zinc-600 leading-tight">
                    {item.sublabel}
                  </div>
                </Link>
              );
            })}
          </section>

          {/* Ringkasan Loket Hari Ini */}
          <section className="rounded-xl border border-zinc-900/10 bg-white/92 shadow-[0_2px_10px_rgba(0,0,0,0.04)] overflow-hidden">
            <div className="px-4 h-11 border-b border-zinc-900/8 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[13px] font-medium text-zinc-900">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                <span>Ringkasan loket — {formatTanggalIndo(tanggal)}</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="rounded-[6px] border border-zinc-900/12 bg-white px-2 h-7 font-mono text-xs tabular-nums text-zinc-700"
                />
                <button
                  type="button"
                  onClick={() => setShowLiveMonitor((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-[6px] border border-zinc-900/12 bg-zinc-50 px-2.5 h-7 text-xs font-normal text-zinc-700 hover:bg-zinc-100 transition-colors duration-150"
                >
                  <span>{showLiveMonitor ? "Sembunyikan" : "Tampilkan"}</span>
                  {showLiveMonitor ? (
                    <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </div>

            {showLiveMonitor && (
              <div className="p-4 space-y-4">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="rounded-lg border border-zinc-900/8 bg-white p-4">
                    <div className="text-xs font-normal text-zinc-500">Kunjungan hari ini</div>
                    <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-zinc-900">
                      {summary?.kunjungan_hari_ini ?? 0}
                    </div>
                    <div className="mt-2 text-xs text-zinc-500 tabular-nums">
                      Baru {summary?.pasien_baru_hari_ini ?? 0}, lama {summary?.pasien_lama_hari_ini ?? 0}
                    </div>
                  </div>

                  <div className="rounded-lg border border-zinc-900/8 bg-white p-4">
                    <div className="text-xs font-normal text-zinc-500">Menunggu antrean</div>
                    <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-zinc-900">
                      {summary?.menunggu_antrean ?? 0}
                    </div>
                    <div className="mt-2 text-xs text-zinc-500 tabular-nums">
                      {summary?.sedang_dilayani ?? 0} sedang dipanggil / dilayani
                    </div>
                  </div>

                  <div className="rounded-lg border border-zinc-900/8 bg-white p-4">
                    <div className="text-xs font-normal text-zinc-500">Selesai diperiksa</div>
                    <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-zinc-900">
                      {summary?.selesai_hari_ini ?? 0}
                    </div>
                    <div className="mt-2 font-mono text-xs text-zinc-600 tabular-nums">
                      {formatRupiah(summary?.estimasi_biaya_reg ?? 0)}
                    </div>
                  </div>

                  <div className="rounded-lg border border-zinc-900/8 bg-white p-4">
                    <div className="text-xs font-normal text-zinc-500">Total pasien RM</div>
                    <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-zinc-900">
                      {summary?.total_pasien_rm ?? 0}
                    </div>
                    <div className="mt-2 text-xs">
                      <Link
                        href="/pasien"
                        className="font-medium text-[#b8005e] hover:underline"
                      >
                        Buka master RM
                      </Link>
                    </div>
                  </div>
                </div>

                {summary && summary.antrean_aktif.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs font-normal text-zinc-500 mr-1">
                      Antrean aktif
                    </span>
                    {summary.antrean_aktif.slice(0, 6).map((a) => (
                      <Link
                        key={a.no_rawat}
                        href="/antrean"
                        className="inline-flex items-center gap-2 rounded-lg bg-zinc-50 border border-zinc-900/10 px-2.5 h-8 text-xs hover:border-zinc-900/25 transition-colors duration-150"
                      >
                        <KodeMedisTag
                          code={a.kode_antrean}
                          active={a.status_panggil === "Dipanggil"}
                        />
                        <span className="font-medium text-zinc-800 max-w-[120px] truncate">
                          {a.nm_pasien}
                        </span>
                        <span className="text-zinc-500">{a.status_panggil}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Emblem RS di Kiri Bawah */}
        <div className="pt-2 pb-1 flex flex-wrap items-end justify-between gap-4">
          <KhanzaHospitalEmblem
            namaInstansi={setting?.nama_instansi || "RSU Madani"}
          />
          <div className="text-right text-xs text-zinc-600 hidden sm:block">
            <div className="font-medium text-zinc-800">SIMRS Khanza Web</div>
            <div className="font-mono text-zinc-600">SQLite lokal • Skema sik</div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MODE MODERN (Unslopped Graphite Neutral Clinical Dashboard)
  // =========================================================================
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-tight font-medium tracking-tight text-zinc-900">
            {formatTanggalIndo(tanggal)}
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Ringkasan loket pendaftaran dan antrean {setting?.nama_instansi || "RSU Madani"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="rounded-lg bg-white border border-zinc-900/12 px-3 h-9 font-mono text-xs tabular-nums text-zinc-700"
          />
          <button
            type="button"
            onClick={() => loadData(tanggal)}
            className="inline-flex items-center justify-center rounded-lg bg-white border border-zinc-900/12 h-9 w-9 text-zinc-600 hover:bg-zinc-50 transition-colors duration-150"
            title="Muat ulang"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} strokeWidth={1.5} />
          </button>
          <Link
            href="/pendaftaran"
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 h-9 text-xs font-medium text-white hover:bg-zinc-800 transition-colors duration-150"
          >
            <ClipboardPlus className="h-4 w-4" strokeWidth={1.5} />
            <span>Registrasi baru</span>
          </Link>
        </div>
      </div>

      {/* 4 Compact Stat Cards — numbers only */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-zinc-900/8 p-5">
          <div className="text-xs font-normal text-zinc-500">Kunjungan hari ini</div>
          <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-zinc-900">
            {summary?.kunjungan_hari_ini ?? 0}
          </div>
          <div className="mt-3 text-xs text-zinc-500 tabular-nums">
            Baru {summary?.pasien_baru_hari_ini ?? 0}, lama {summary?.pasien_lama_hari_ini ?? 0}
          </div>
        </div>

        <div className="rounded-xl bg-white border border-zinc-900/8 p-5">
          <div className="text-xs font-normal text-zinc-500">Menunggu antrean</div>
          <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-zinc-900">
            {summary?.menunggu_antrean ?? 0}
          </div>
          <div className="mt-3 text-xs text-zinc-500 tabular-nums">
            {summary?.sedang_dilayani ?? 0} dipanggil / dilayani
          </div>
        </div>

        <div className="rounded-xl bg-white border border-zinc-900/8 p-5">
          <div className="text-xs font-normal text-zinc-500">Selesai diperiksa</div>
          <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-zinc-900">
            {summary?.selesai_hari_ini ?? 0}
          </div>
          <div className="mt-3 font-mono text-xs text-zinc-600 tabular-nums">
            {formatRupiah(summary?.estimasi_biaya_reg ?? 0)}
          </div>
        </div>

        <div className="rounded-xl bg-white border border-zinc-900/8 p-5">
          <div className="text-xs font-normal text-zinc-500">Total pasien RM</div>
          <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-zinc-900">
            {summary?.total_pasien_rm ?? 0}
          </div>
          <div className="mt-3 text-xs">
            <Link href="/pasien" className="font-medium text-[#b8005e] hover:underline">
              Kelola master RM
            </Link>
          </div>
        </div>
      </div>

      {/* Main Chart (8 cols) + Active Queue List (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl bg-white border border-zinc-900/8 p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-medium text-zinc-900">Distribusi poliklinik</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Jumlah kunjungan dan antrean aktif per unit
              </p>
            </div>
            <Link href="/antrean" className="text-xs font-medium text-zinc-600 hover:text-zinc-900">
              Kelola antrean
            </Link>
          </div>

          {!summary || summary.per_poli.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-900/12 py-12 text-center text-xs text-zinc-500">
              Belum ada kunjungan pada tanggal ini
            </div>
          ) : (
            <div className="space-y-4">
              {summary.per_poli.map((poli, idx) => {
                const pct = Math.round((poli.total / maxPoliCount) * 100);
                return (
                  <div key={poli.kd_poli} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-zinc-500 w-9 shrink-0">{poli.kd_poli}</span>
                        <span className="font-medium text-zinc-900 truncate">{poli.nm_poli}</span>
                      </div>
                      <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums text-zinc-500">
                        <span>antre {poli.menunggu}</span>
                        <span>selesai {poli.selesai}</span>
                        <span className="font-medium text-zinc-900 w-6 text-right">{poli.total}</span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-[4px] bg-zinc-100 overflow-hidden">
                      <div
                        className={`h-full rounded-[4px] ${
                          idx === 0 ? "bg-[#b8005e]" : "bg-zinc-400"
                        }`}
                        style={{ width: `${Math.max(pct, 6)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-zinc-900/8">
            <div className="text-xs font-normal text-zinc-500 mb-3">Komposisi penjamin</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {summary?.per_penjab.map((pj) => {
                const pct = Math.round((pj.total / totalPenjab) * 100);
                return (
                  <div
                    key={pj.kd_pj}
                    className="rounded-lg border border-zinc-900/8 bg-zinc-50/70 px-3.5 py-2.5 flex items-center justify-between"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-zinc-800 truncate">{pj.png_jawab}</div>
                      <div className="font-mono text-xs text-zinc-500 tabular-nums">{pct}%</div>
                    </div>
                    <div className="font-mono text-lg font-medium text-zinc-900 tabular-nums pl-2">
                      {pj.total}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl bg-white border border-zinc-900/8 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-medium text-zinc-900">Antrean aktif</h2>
            <Link href="/antrean" className="text-xs font-medium text-[#b8005e] hover:underline">
              Kontrol
            </Link>
          </div>
          <div className="space-y-2 flex-1">
            {!summary || summary.antrean_aktif.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-900/12 py-10 text-center text-xs text-zinc-500">
                Tidak ada antrean aktif
              </div>
            ) : (
              summary.antrean_aktif.map((item) => (
                <div
                  key={item.no_rawat}
                  className="rounded-lg border border-zinc-900/8 px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <KodeMedisTag
                        code={item.kode_antrean}
                        active={item.status_panggil === "Dipanggil"}
                      />
                      <span className="text-xs font-medium text-zinc-900 truncate">
                        {item.nm_pasien}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-500 truncate mt-1">{item.nm_poli}</div>
                  </div>
                  <StatusPanggilBadge status={item.status_panggil} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Registrasi Terbaru */}
      <div className="rounded-xl bg-white border border-zinc-900/8 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-900/8 flex items-center justify-between">
          <h2 className="text-base font-medium text-zinc-900">Registrasi terbaru</h2>
          <Link href="/pendaftaran" className="text-xs font-medium text-[#b8005e] hover:underline">
            Lihat semua
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-900/8 text-xs font-medium text-zinc-500">
                <th className="px-4 py-3 font-medium">Antrean</th>
                <th className="px-4 py-3 font-medium">No. rawat</th>
                <th className="px-4 py-3 font-medium">Pasien</th>
                <th className="px-4 py-3 font-medium">Poliklinik & dokter</th>
                <th className="px-4 py-3 font-medium">Penjamin</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900/6 text-[13px]">
              {!summary || summary.registrasi_terbaru.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-zinc-500">
                    Belum ada pendaftaran pada tanggal ini
                  </td>
                </tr>
              ) : (
                summary.registrasi_terbaru.map((reg) => (
                  <tr key={reg.no_rawat} className="hover:bg-zinc-50/80 transition-colors duration-150">
                    <td className="px-4 py-3">
                      <KodeMedisTag
                        code={reg.kode_antrean || `${reg.kd_poli}-${reg.no_reg}`}
                        active={reg.status_panggil === "Dipanggil"}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-medium tabular-nums text-zinc-800">
                        {reg.no_rawat}
                      </div>
                      <div className="font-mono text-xs tabular-nums text-zinc-500">
                        {reg.jam_reg}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-zinc-900">{reg.nm_pasien}</span>
                        <DaftarBadge status={reg.stts_daftar} />
                      </div>
                      <div className="font-mono text-xs tabular-nums text-zinc-500">
                        RM {reg.no_rkm_medis} • {reg.umurdaftar} {reg.sttsumur} ({reg.jk})
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-zinc-800">{reg.nm_poli}</div>
                      <div className="text-xs text-zinc-500">{reg.nm_dokter}</div>
                    </td>
                    <td className="px-4 py-3">
                      <PenjabBadge kdPj={reg.kd_pj} label={reg.png_jawab} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusPeriksaBadge status={reg.stts} />
                        <StatusPanggilBadge status={reg.status_panggil} />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
