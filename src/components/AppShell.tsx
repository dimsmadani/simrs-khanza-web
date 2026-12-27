"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Ambulance,
  BedDouble,
  Building2,
  ClipboardPlus,
  Database,
  FileSpreadsheet,
  FlaskConical,
  Home,
  Info,
  KeyRound,
  LayoutDashboard,
  Menu,
  MonitorPlay,
  Palette,
  Pill,
  ScanLine,
  Settings2,
  Stethoscope,
  UserCheck,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { cn } from "@/lib/format";
import type { HospitalSetting } from "@/types/simrs";
import { useSimrsTheme } from "@/components/ThemeContext";
import { KhanzaWallpaper } from "@/components/KhanzaDecor";

const MODERN_NAV_ITEMS = [
  { label: "Ringkasan", href: "/", icon: LayoutDashboard },
  { label: "Pendaftaran poli", href: "/pendaftaran", icon: ClipboardPlus },
  { label: "Data pasien (RM)", href: "/pasien", icon: Users },
  { label: "Antrean poli", href: "/antrean", icon: Volume2 },
  { label: "Master & pengaturan", href: "/master", icon: Settings2 },
];

const KHANZA_TOOLBAR_ITEMS: Array<{
  label: string;
  href?: string;
  external?: boolean;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  activeMatch?: string;
  modulePreview?: { title: string; desc: string };
}> = [
  { label: "Menu", href: "/", icon: Home, activeMatch: "/" },
  { label: "Registrasi", href: "/pendaftaran", icon: ClipboardPlus, activeMatch: "/pendaftaran" },
  { label: "Pasien RM", href: "/pasien", icon: Users, activeMatch: "/pasien" },
  { label: "Antrian", href: "/antrean", icon: Volume2, activeMatch: "/antrean" },
  { label: "Display TV", href: "/display-antrean", external: true, icon: MonitorPlay },
  {
    label: "IGD/UGD",
    icon: Ambulance,
    modulePreview: {
      title: "Modul IGD / UGD",
      desc: "Modul triase khusus IGD dapat diaktifkan pada tahap berikutnya. Saat ini kunjungan IGD tetap dapat didaftarkan lewat Registrasi dengan memilih unit IGD.",
    },
  },
  {
    label: "Rawat Jalan",
    icon: Stethoscope,
    modulePreview: {
      title: "Modul Rawat Jalan (RME / SOAP)",
      desc: "Pemeriksaan dokter, CPPT/SOAP, diagnosa ICD-10, dan tindakan poli siap ditambahkan pada tahap pengembangan berikutnya.",
    },
  },
  {
    label: "Rawat Inap",
    icon: BedDouble,
    modulePreview: {
      title: "Modul Rawat Inap",
      desc: "Manajemen kamar, mutasi bangsal, dan catatan visite dokter dapat ditambahkan sebagai modul lanjutan.",
    },
  },
  {
    label: "Farmasi",
    icon: Pill,
    modulePreview: {
      title: "Modul Farmasi & Apotek",
      desc: "Resep dokter elektronik, penjualan obat/BHP, stok gudang farmasi, dan cetak etiket siap dikembangkan berikutnya.",
    },
  },
  {
    label: "Laborat",
    icon: FlaskConical,
    modulePreview: {
      title: "Modul Laboratorium",
      desc: "Permintaan pemeriksaan lab, input hasil klinis, dan cetak hasil lab siap dikembangkan berikutnya.",
    },
  },
  {
    label: "Radiologi",
    icon: ScanLine,
    modulePreview: {
      title: "Modul Radiologi",
      desc: "Permintaan radiologi, expertise dokter spesialis, dan arsip hasil siap ditambahkan berikutnya.",
    },
  },
  { label: "Master RS", href: "/master", icon: Settings2, activeMatch: "/master" },
];

function getKhanzaWindowTitle(pathname: string): string {
  if (pathname.startsWith("/pendaftaran")) return "Registrasi & pendaftaran poliklinik — reg_periksa";
  if (pathname.startsWith("/pasien")) return "Master data pasien & rekam medis — pasien";
  if (pathname.startsWith("/antrean")) return "Kontrol pemanggilan antrean poliklinik — antripoli";
  if (pathname.startsWith("/master")) return "Master referensi & pengaturan instansi";
  return "SIMRS Khanza Web";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const { theme, toggleTheme } = useSimrsTheme();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [setting, setSetting] = useState<HospitalSetting | null>(null);
  const [clockText, setClockText] = useState("");
  const [dateShort, setDateShort] = useState("");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [infoDialog, setInfoDialog] = useState<{ title: string; desc: string } | null>(null);

  const isDisplayTV = pathname.startsWith("/display-antrean");

  useEffect(() => {
    if (isDisplayTV) return;
    fetch("/api/master")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.setting) {
          setSetting(data.setting);
        }
      })
      .catch(() => {});
  }, [isDisplayTV, pathname]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      );
      const dd = String(now.getDate()).padStart(2, "0");
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const yyyy = now.getFullYear();
      const hh = String(now.getHours()).padStart(2, "0");
      const mi = String(now.getMinutes()).padStart(2, "0");
      setDateShort(`${dd}/${mm}/${yyyy} ${hh}:${mi}`);
    };
    updateClock();
    const timer = setInterval(updateClock, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  }, [pathname]);

  if (isDisplayTV) {
    return <>{children}</>;
  }

  const hospitalName = setting?.nama_instansi || "RSU Madani";

  // =========================================================================
  // TEMA KLASIK SIMRS KHANZA (Pink/Magenta + Wallpaper Hijau, Tipografi Unslopped)
  // =========================================================================
  if (theme === "khanza") {
    const isHome = pathname === "/";

    return (
      <div
        className="min-h-screen flex flex-col text-zinc-900 relative"
        onClick={() => openMenu && setOpenMenu(null)}
      >
        <KhanzaWallpaper />

        {/* 1. TOP MAGENTA MENUBAR */}
        <header className="no-print sticky top-0 z-40">
          <div
            className="flex items-center justify-between px-3 h-8 text-white text-xs font-medium select-none"
            style={{
              background: "linear-gradient(180deg, #e00d7b 0%, #c40064 100%)",
              borderBottom: "1px solid #9a004e",
            }}
          >
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {/* Program */}
              <div className="relative" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === "program" ? null : "program")}
                  className="inline-flex items-center gap-1.5 px-2.5 h-6 rounded-[4px] hover:bg-white/15 transition-colors duration-150 whitespace-nowrap"
                >
                  <KeyRound className="h-3.5 w-3.5 text-white/85" strokeWidth={1.5} />
                  <span>Program</span>
                </button>
                {openMenu === "program" && (
                  <div className="absolute left-0 top-full mt-1 w-56 rounded-lg bg-white text-zinc-800 shadow-[0_8px_24px_rgba(0,0,0,0.08)] border border-zinc-900/12 py-1 z-50 text-[13px]">
                    <Link
                      href="/"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2.5 px-3 h-8 hover:bg-zinc-100 font-normal transition-colors duration-150"
                    >
                      <Home className="h-4 w-4 text-zinc-500" strokeWidth={1.5} />
                      <span>Menu utama</span>
                    </Link>
                    <Link
                      href="/master"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2.5 px-3 h-8 hover:bg-zinc-100 font-normal transition-colors duration-150"
                    >
                      <Settings2 className="h-4 w-4 text-zinc-500" strokeWidth={1.5} />
                      <span>Pengaturan instansi</span>
                    </Link>
                    <div className="my-1 border-t border-zinc-900/8" />
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        toggleTheme();
                      }}
                      className="w-full text-left flex items-center gap-2.5 px-3 h-8 hover:bg-zinc-100 font-normal text-zinc-700 transition-colors duration-150"
                    >
                      <Palette className="h-4 w-4 text-zinc-500" strokeWidth={1.5} />
                      <span>Mode sidebar modern</span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setInfoDialog({
                    title: "Presensi pegawai",
                    desc: "Modul absensi shift perawat, dokter, dan administrasi kepegawaian dapat ditambahkan pada tahap berikutnya.",
                  });
                }}
                className="inline-flex items-center gap-1.5 px-2.5 h-6 rounded-[4px] hover:bg-white/15 transition-colors duration-150 whitespace-nowrap"
              >
                <UserCheck className="h-3.5 w-3.5 text-white/85" strokeWidth={1.5} />
                <span className="hidden sm:inline">Presensi Pegawai</span>
              </button>

              {/* Informasi */}
              <div className="relative" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === "info" ? null : "info")}
                  className="inline-flex items-center gap-1.5 px-2.5 h-6 rounded-[4px] hover:bg-white/15 transition-colors duration-150 whitespace-nowrap"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-white/85" strokeWidth={1.5} />
                  <span>Informasi</span>
                </button>
                {openMenu === "info" && (
                  <div className="absolute left-0 top-full mt-1 w-56 rounded-lg bg-white text-zinc-800 shadow-[0_8px_24px_rgba(0,0,0,0.08)] border border-zinc-900/12 py-1 z-50 text-[13px]">
                    <Link
                      href="/pendaftaran"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2.5 px-3 h-8 hover:bg-zinc-100 font-normal transition-colors duration-150"
                    >
                      <ClipboardPlus className="h-4 w-4 text-zinc-500" strokeWidth={1.5} />
                      <span>Kunjungan hari ini</span>
                    </Link>
                    <Link
                      href="/master?tab=dokter"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2.5 px-3 h-8 hover:bg-zinc-100 font-normal transition-colors duration-150"
                    >
                      <Stethoscope className="h-4 w-4 text-zinc-500" strokeWidth={1.5} />
                      <span>Jadwal & kuota dokter</span>
                    </Link>
                    <Link
                      href="/master?tab=poli"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2.5 px-3 h-8 hover:bg-zinc-100 font-normal transition-colors duration-150"
                    >
                      <Building2 className="h-4 w-4 text-zinc-500" strokeWidth={1.5} />
                      <span>Tarif poliklinik</span>
                    </Link>
                  </div>
                )}
              </div>

              {/* Anjungan & Antrian */}
              <div className="relative" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === "antrian" ? null : "antrian")}
                  className="inline-flex items-center gap-1.5 px-2.5 h-6 rounded-[4px] hover:bg-white/15 transition-colors duration-150 whitespace-nowrap"
                >
                  <MonitorPlay className="h-3.5 w-3.5 text-white/85" strokeWidth={1.5} />
                  <span>Anjungan & Antrian</span>
                </button>
                {openMenu === "antrian" && (
                  <div className="absolute left-0 top-full mt-1 w-56 rounded-lg bg-white text-zinc-800 shadow-[0_8px_24px_rgba(0,0,0,0.08)] border border-zinc-900/12 py-1 z-50 text-[13px]">
                    <Link
                      href="/antrean"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2.5 px-3 h-8 hover:bg-zinc-100 font-normal transition-colors duration-150"
                    >
                      <Volume2 className="h-4 w-4 text-zinc-500" strokeWidth={1.5} />
                      <span>Kontrol pemanggilan poli</span>
                    </Link>
                    <Link
                      href="/display-antrean"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2.5 px-3 h-8 hover:bg-zinc-100 font-normal transition-colors duration-150"
                    >
                      <MonitorPlay className="h-4 w-4 text-zinc-500" strokeWidth={1.5} />
                      <span>Layar display ruang tunggu</span>
                    </Link>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setInfoDialog({
                    title: "Tentang SIMRS Khanza Web",
                    desc: `${hospitalName} — Edisi web dengan struktur tabel selaras SIMRS Khanza (pasien, reg_periksa, antripoli, poliklinik, dokter, penjab, setting) berjalan di SQLite lokal dan siap migrasi ke MySQL.`,
                  });
                }}
                className="inline-flex items-center gap-1.5 px-2.5 h-6 rounded-[4px] hover:bg-white/15 transition-colors duration-150 whitespace-nowrap"
              >
                <Info className="h-3.5 w-3.5 text-white/85" strokeWidth={1.5} />
                <span className="hidden md:inline">Tentang Program</span>
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0 pl-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 rounded-[4px] bg-white/12 hover:bg-white/22 px-2 h-6 text-xs font-normal text-white transition-colors duration-150"
              >
                <Palette className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span className="hidden sm:inline">Mode Modern</span>
              </button>
            </div>
          </div>

          {/* 2. SOFT-PINK ICON TOOLBAR */}
          <div
            className="flex items-center gap-1 px-2.5 h-10 overflow-x-auto no-scrollbar border-b border-pink-300/80"
            style={{
              background: "linear-gradient(180deg, #fff6f9 0%, #fce3ed 52%, #f8c6d8 100%)",
            }}
          >
            {KHANZA_TOOLBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.activeMatch === "/"
                  ? pathname === "/"
                  : item.activeMatch
                    ? pathname.startsWith(item.activeMatch)
                    : false;

              const baseClass = cn(
                "inline-flex items-center gap-1.5 px-2.5 h-7 rounded-[6px] text-[13px] whitespace-nowrap transition-colors duration-150 border shrink-0",
                isActive
                  ? "bg-white border-pink-400/70 text-[#9a004e] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                  : "border-transparent text-zinc-800 font-normal hover:bg-white/65 hover:border-pink-300/60"
              );

              if (item.href) {
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    className={baseClass}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isActive ? "text-[#b8005e]" : "text-zinc-600"
                      )}
                      strokeWidth={1.5}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              }

              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => item.modulePreview && setInfoDialog(item.modulePreview)}
                  className={cn(baseClass, "text-zinc-600 hover:text-zinc-900")}
                >
                  <Icon className="h-4 w-4 shrink-0 text-zinc-500" strokeWidth={1.5} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* 3. MAIN WORKSPACE CANVAS */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 pb-12">
          {isHome ? (
            children
          ) : (
            <div className="rounded-xl border border-pink-300/80 bg-white shadow-[0_8px_24px_rgba(0,0,0,0.06)] overflow-hidden">
              <div
                className="no-print flex items-center justify-between px-4 h-9 border-b border-pink-300/70"
                style={{
                  background: "linear-gradient(180deg, #fff2f7 0%, #f9d1e0 100%)",
                }}
              >
                <div className="flex items-center gap-2 text-[13px] font-medium text-zinc-900">
                  <span className="h-2 w-2 rounded-full bg-[#b8005e] shrink-0" />
                  <span>{getKhanzaWindowTitle(pathname)}</span>
                </div>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 rounded-[6px] bg-white/85 hover:bg-white border border-pink-300/80 px-2.5 h-6 text-xs font-medium text-zinc-800 transition-colors duration-150"
                >
                  <X className="h-3.5 w-3.5 text-zinc-600" strokeWidth={1.5} />
                  <span>Tutup</span>
                </Link>
              </div>
              <div className="p-5 sm:p-6 bg-[#fafafa]">{children}</div>
            </div>
          )}
        </main>

        {/* 4. BOTTOM SOFT-PINK STATUS BAR */}
        <footer
          className="no-print fixed bottom-0 inset-x-0 z-30 h-7 px-3 flex items-center justify-between text-xs font-normal text-zinc-800 border-t border-pink-300/80 select-none"
          style={{
            background: "linear-gradient(180deg, #fff5f9 0%, #f8cbdc 100%)",
          }}
        >
          <div className="flex items-center divide-x divide-pink-300/80 overflow-x-auto no-scrollbar">
            <span className="pr-3 font-medium text-zinc-900 whitespace-nowrap">Admin</span>
            <span className="px-3 whitespace-nowrap">Admin Utama</span>
            <span className="px-3 font-mono tabular-nums whitespace-nowrap">{dateShort || "-"} WIB</span>
            <span className="px-3 font-mono hidden sm:inline whitespace-nowrap">localhost:3000</span>
            <span className="px-3 hidden md:inline text-zinc-700 whitespace-nowrap">
              {hospitalName}
            </span>
          </div>
          <div className="shrink-0 pl-2 hidden lg:flex items-center gap-1.5 font-mono text-zinc-700">
            <Database className="h-3.5 w-3.5 text-zinc-600" strokeWidth={1.5} />
            <span>PPK {setting?.kode_ppk_bpjs || "0114R088"}</span>
          </div>
        </footer>

        {/* Module Info Modal */}
        {infoDialog && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4"
            onClick={() => setInfoDialog(null)}
          >
            <div
              className="bg-white rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.14)] border border-pink-300/80 max-w-md w-full overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="px-4 h-9 flex items-center justify-between text-white text-[13px] font-medium"
                style={{
                  background: "linear-gradient(180deg, #e00d7b 0%, #c40064 100%)",
                }}
              >
                <span>{infoDialog.title}</span>
                <button
                  type="button"
                  onClick={() => setInfoDialog(null)}
                  className="rounded p-1 hover:bg-white/15 transition-colors duration-150"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
              <div className="p-5 text-sm text-zinc-600 leading-relaxed space-y-5">
                <p>{infoDialog.desc}</p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setInfoDialog(null)}
                    className="rounded-lg border border-zinc-900/12 bg-white px-3.5 h-8 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors duration-150"
                  >
                    Tutup
                  </button>
                  <Link
                    href="/pendaftaran"
                    onClick={() => setInfoDialog(null)}
                    className="inline-flex items-center rounded-lg bg-[#b8005e] px-3.5 h-8 text-xs font-medium text-white hover:bg-[#9a004e] transition-colors duration-150"
                  >
                    Buka registrasi poli
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // TEMA MODERN SIDEBAR (Unslopped Graphite Neutral)
  // =========================================================================
  return (
    <div className="min-h-screen flex bg-[#fafafa] text-zinc-900">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-zinc-950/35 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          "no-print fixed inset-y-0 left-0 z-50 w-60 bg-[#111113] text-zinc-200 flex flex-col border-r border-white/8 transition-transform duration-200 lg:static lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between px-4 h-14 border-b border-white/8">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <span className="h-6 w-6 rounded-[6px] bg-[#b8005e] flex items-center justify-center shrink-0">
              <Stethoscope className="h-3.5 w-3.5 text-white" strokeWidth={1.75} />
            </span>
            <span className="font-medium text-sm text-zinc-100 truncate">
              SIMRS Khanza
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-zinc-400 hover:bg-white/8 hover:text-zinc-100"
            aria-label="Tutup navigasi"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <div className="px-2.5 pb-2 text-xs font-normal text-zinc-500">
            Front-office & RM
          </div>
          <div className="space-y-1">
            {MODERN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 h-9 text-sm transition-colors duration-150",
                    active
                      ? "bg-[#232326] text-zinc-100 font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                      : "text-zinc-400 font-normal hover:bg-white/5 hover:text-zinc-200"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-zinc-100" : "text-zinc-500"
                    )}
                    strokeWidth={1.5}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="mt-6 px-2.5 pb-2 text-xs font-normal text-zinc-500">
            Layar publik
          </div>
          <Link
            href="/display-antrean"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 rounded-lg px-2.5 h-9 text-sm font-normal text-zinc-400 hover:bg-white/5 hover:text-zinc-200 transition-colors duration-150"
          >
            <MonitorPlay className="h-4 w-4 shrink-0 text-zinc-500" strokeWidth={1.5} />
            <span>Display TV antrean</span>
          </Link>
        </nav>

        <div className="p-3 border-t border-white/8">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#232326] hover:bg-[#2c2c30] border border-white/10 px-3 h-9 text-xs font-medium text-zinc-200 transition-colors duration-150"
          >
            <Palette className="h-4 w-4 text-zinc-400" strokeWidth={1.5} />
            <span>Kembali ke Khanza Pink</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 h-14 bg-white border-b border-zinc-900/8 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-zinc-600 hover:bg-zinc-100"
              aria-label="Buka navigasi"
            >
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <span className="text-sm font-medium text-zinc-900 truncate">{hospitalName}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {clockText && (
              <span className="hidden md:inline font-mono text-xs tabular-nums text-zinc-500">
                {clockText} WIB
              </span>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-900/12 bg-zinc-50 px-3 h-8 text-xs font-medium text-zinc-700 hover:bg-zinc-100 transition-colors duration-150"
            >
              <Palette className="h-3.5 w-3.5 text-zinc-500" strokeWidth={1.5} />
              <span>Tema Khanza Pink</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
