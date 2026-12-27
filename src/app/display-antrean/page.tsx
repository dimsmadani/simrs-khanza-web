"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Maximize2, Stethoscope, Volume2, VolumeX } from "lucide-react";
import type { AntreanItem, HospitalSetting } from "@/types/simrs";
import { getTodayISO } from "@/lib/format";

export default function DisplayAntreanTVPage() {
  const [items, setItems] = useState<AntreanItem[]>([]);
  const [setting, setSetting] = useState<HospitalSetting | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [clock, setClock] = useState("");
  const [dateLabel, setDateLabel] = useState("");
  const lastSpokenRef = useRef<string>("");

  const loadQueue = useCallback(async () => {
    try {
      const res = await fetch(`/api/antrean?tanggal=${encodeURIComponent(getTodayISO())}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setItems(json.data || []);
        setSetting(json.setting || null);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    loadQueue();
    const interval = setInterval(loadQueue, 5000);
    return () => clearInterval(interval);
  }, [loadQueue]);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClock(
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
      setDateLabel(
        now.toLocaleDateString("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      );
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  const latestCalled = useMemo(() => {
    const called = items
      .filter((i) => i.status_panggil === "Dipanggil")
      .sort((a, b) => (b.dipanggil_pada || "").localeCompare(a.dipanggil_pada || ""));
    return called[0] || null;
  }, [items]);

  useEffect(() => {
    if (!soundOn || !latestCalled) return;
    const key = `${latestCalled.no_rawat}:${latestCalled.dipanggil_pada}`;
    if (lastSpokenRef.current === key) return;
    lastSpokenRef.current = key;

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const spelled = latestCalled.kode_antrean.replace("-", " ").split("").join(" ");
      const utter = new SpeechSynthesisUtterance(
        `Nomor antrean, ${spelled}, silakan menuju ke ${latestCalled.nm_poli}.`
      );
      utter.lang = "id-ID";
      utter.rate = 0.9;
      window.speechSynthesis.speak(utter);
    }
  }, [soundOn, latestCalled]);

  const poliCards = useMemo(() => {
    const map = new Map<
      string,
      {
        kd_poli: string;
        nm_poli: string;
        nm_dokter: string;
        activeCode: string;
        activeStatus: string;
        waitingCount: number;
      }
    >();

    for (const item of items) {
      const existing = map.get(item.kd_poli) || {
        kd_poli: item.kd_poli,
        nm_poli: item.nm_poli,
        nm_dokter: item.nm_dokter,
        activeCode: "—",
        activeStatus: "Menunggu",
        waitingCount: 0,
      };

      if (item.status_panggil === "Menunggu") {
        existing.waitingCount += 1;
      }
      if (item.status_panggil === "Dipanggil") {
        existing.activeCode = item.kode_antrean;
        existing.activeStatus = "Dipanggil";
        existing.nm_dokter = item.nm_dokter;
      } else if (item.status_panggil === "Dilayani" && existing.activeStatus !== "Dipanggil") {
        existing.activeCode = item.kode_antrean;
        existing.activeStatus = "Dilayani";
        existing.nm_dokter = item.nm_dokter;
      }
      map.set(item.kd_poli, existing);
    }

    return Array.from(map.values());
  }, [items]);

  const toggleFullscreen = () => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="min-h-screen bg-[#111113] text-zinc-100 flex flex-col">
      {/* Header */}
      <header className="px-6 lg:px-10 py-5 bg-[#161618] border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-11 w-11 rounded-lg bg-[#b8005e] flex items-center justify-center shrink-0">
            <Stethoscope className="h-5 w-5 text-white" strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="text-xl lg:text-2xl font-medium tracking-tight text-white">
              {setting?.nama_instansi || "RSU Madani"}
            </h1>
            <p className="text-xs lg:text-sm text-zinc-400">
              {setting?.alamat_instansi || "Kec. Sangkapura, Pulau Bawean"} • {setting?.kontak || "(021) 720-8899"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="font-mono text-2xl font-medium tabular-nums text-white leading-none">
              {clock || "--:--:--"} <span className="text-xs text-zinc-400">WIB</span>
            </div>
            <div className="text-xs text-zinc-400 mt-1">{dateLabel}</div>
          </div>

          <div className="flex items-center gap-2 border-l border-white/10 pl-4">
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              className={`rounded-lg px-3 h-9 text-xs font-medium flex items-center gap-2 border transition-colors duration-150 ${
                soundOn
                  ? "bg-white text-zinc-950 border-white"
                  : "bg-[#232326] text-zinc-300 border-white/10 hover:bg-[#2c2c30]"
              }`}
            >
              {soundOn ? <Volume2 className="h-4 w-4" strokeWidth={1.5} /> : <VolumeX className="h-4 w-4" strokeWidth={1.5} />}
              <span>{soundOn ? "Audio aktif" : "Audio nonaktif"}</span>
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="rounded-lg bg-[#232326] border border-white/10 h-9 w-9 flex items-center justify-center text-zinc-300 hover:bg-[#2c2c30] transition-colors duration-150"
              title="Layar penuh"
            >
              <Maximize2 className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <Link
              href="/antrean"
              className="rounded-lg bg-[#232326] border border-white/10 h-9 w-9 flex items-center justify-center text-zinc-300 hover:bg-[#2c2c30] transition-colors duration-150"
              title="Kembali ke kontrol antrean"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Split Stage */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 lg:p-10">
        <section className="lg:col-span-6 rounded-2xl bg-[#18181b] border border-white/10 p-8 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-[6px] bg-[#b8005e] px-3 py-1 text-xs font-medium text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              <span>Sedang dipanggil</span>
            </span>
            <span className="font-mono text-xs text-zinc-500">Sinkron 5 detik</span>
          </div>

          {latestCalled ? (
            <div className="my-auto py-8 text-center">
              <div className="text-sm text-zinc-400">Nomor antrean</div>
              <div className="mt-3 font-mono text-7xl sm:text-8xl xl:text-[112px] leading-none font-medium tracking-[-0.03em] tabular-nums text-white">
                {latestCalled.kode_antrean}
              </div>
              <div className="mt-8 inline-block rounded-xl bg-[#232326] border border-white/10 px-6 py-4">
                <div className="text-2xl font-medium text-white">{latestCalled.nm_poli}</div>
                <div className="text-sm text-zinc-400 mt-1">{latestCalled.nm_dokter}</div>
              </div>
              <div className="mt-5 text-base text-zinc-300">
                Pasien <span className="font-medium text-white">{latestCalled.nm_pasien}</span>
              </div>
            </div>
          ) : (
            <div className="my-auto py-16 text-center">
              <div className="text-xl font-medium text-zinc-300">Menunggu panggilan berikutnya</div>
              <p className="text-sm text-zinc-500 mt-2">
                Perhatikan layar monitor untuk nomor antrean poliklinik Anda
              </p>
            </div>
          )}

          <div className="border-t border-white/8 pt-4 flex items-center justify-between text-xs text-zinc-500">
            <span>SIMRS Khanza Web</span>
            <span>Siapkan kartu berobat atau SEP Anda</span>
          </div>
        </section>

        <section className="lg:col-span-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-white">Status antrean per poliklinik</h2>
            <span className="font-mono text-xs tabular-nums text-zinc-400">
              {poliCards.length} poliklinik aktif
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 content-start">
            {poliCards.length === 0 ? (
              <div className="sm:col-span-2 rounded-xl bg-[#18181b] border border-white/10 p-10 text-center text-sm text-zinc-500">
                Belum ada antrean terdaftar hari ini
              </div>
            ) : (
              poliCards.map((poli) => {
                const isCalling = poli.activeStatus === "Dipanggil";
                return (
                  <div
                    key={poli.kd_poli}
                    className={`rounded-xl p-5 border ${
                      isCalling
                        ? "bg-[#1f181d] border-[#b8005e]/70"
                        : "bg-[#18181b] border-white/10"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white truncate">
                          {poli.nm_poli}
                        </div>
                        <div className="text-xs text-zinc-400 truncate mt-0.5">
                          {poli.nm_dokter}
                        </div>
                      </div>
                      <span
                        className={`rounded-[6px] px-2 py-0.5 text-xs font-medium shrink-0 ${
                          isCalling
                            ? "bg-[#b8005e] text-white"
                            : "bg-[#232326] text-zinc-400"
                        }`}
                      >
                        {poli.activeStatus}
                      </span>
                    </div>

                    <div className="mt-5 flex items-end justify-between">
                      <div className="font-mono text-4xl font-medium tabular-nums text-white leading-none">
                        {poli.activeCode}
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-zinc-500">Sisa menunggu</div>
                        <div className="font-mono text-base font-medium tabular-nums text-zinc-200 mt-0.5">
                          {poli.waitingCount} pasien
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>

      <footer className="bg-[#161618] border-t border-white/10 px-6 lg:px-10 py-3 flex items-center justify-between text-xs text-zinc-400">
        <div className="truncate">
          {setting?.motto || "Melayani dengan sepenuh hati, cepat, akurat, dan terintegrasi"} —
          Harap membawa KTP dan kartu BPJS Kesehatan saat mendaftar
        </div>
        <span className="shrink-0 ml-4 font-mono text-zinc-300">
          PPK {setting?.kode_ppk_bpjs || "0114R088"}
        </span>
      </footer>
    </div>
  );
}
