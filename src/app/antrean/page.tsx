"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FastForward,
  MonitorPlay,
  Play,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { AntreanItem, Poliklinik } from "@/types/simrs";
import { formatTanggalIndo, getTodayISO } from "@/lib/format";
import {
  DaftarBadge,
  KodeMedisTag,
  PenjabBadge,
  StatusPanggilBadge,
} from "@/components/Badges";

function speakAntrean(item: AntreanItem) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const spelledCode = item.kode_antrean
      .replace("-", " ")
      .split("")
      .join(" ")
      .replace(/\s+/g, " ");
    const msg = new SpeechSynthesisUtterance(
      `Nomor antrean, ${spelledCode}, atas nama ${item.nm_pasien.toLowerCase()}, silakan menuju ke ${item.nm_poli}.`
    );
    msg.lang = "id-ID";
    msg.rate = 0.92;
    msg.pitch = 1;
    window.speechSynthesis.speak(msg);
  } catch {
    // ignore unsupported speech synthesis
  }
}

export default function AntreanPage() {
  const [tanggal, setTanggal] = useState(getTodayISO());
  const [selectedPoli, setSelectedPoli] = useState("ALL");
  const [poliklinik, setPoliklinik] = useState<Poliklinik[]>([]);
  const [items, setItems] = useState<AntreanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string>("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [antriRes, masterRes] = await Promise.all([
        fetch(`/api/antrean?tanggal=${encodeURIComponent(tanggal)}`, { cache: "no-store" }),
        fetch("/api/master?active=1", { cache: "no-store" }),
      ]);
      if (antriRes.ok) {
        const aj = await antriRes.json();
        setItems(aj.data || []);
      }
      if (masterRes.ok) {
        const mj = await masterRes.json();
        setPoliklinik(mj.poliklinik || []);
      }
    } finally {
      setLoading(false);
    }
  }, [tanggal]);

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 10000);
    return () => clearInterval(timer);
  }, [loadData]);

  const poliStats = useMemo(() => {
    const map: Record<string, { waiting: number; total: number }> = {};
    for (const item of items) {
      if (!map[item.kd_poli]) map[item.kd_poli] = { waiting: 0, total: 0 };
      map[item.kd_poli].total += 1;
      if (item.status_panggil === "Menunggu") map[item.kd_poli].waiting += 1;
    }
    return map;
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedPoli === "ALL") return items;
    return items.filter((i) => i.kd_poli === selectedPoli);
  }, [items, selectedPoli]);

  const currentlyCalled = useMemo(
    () =>
      filteredItems
        .filter((i) => i.status_panggil === "Dipanggil")
        .sort((a, b) => (b.dipanggil_pada || "").localeCompare(a.dipanggil_pada || "")),
    [filteredItems]
  );

  const inService = useMemo(
    () => filteredItems.filter((i) => i.status_panggil === "Dilayani"),
    [filteredItems]
  );

  const waitingList = useMemo(
    () =>
      filteredItems
        .filter((i) => i.status_panggil === "Menunggu")
        .sort((a, b) => Number(a.no_reg) - Number(b.no_reg)),
    [filteredItems]
  );

  const otherList = useMemo(
    () =>
      filteredItems.filter((i) =>
        ["Lewati", "Selesai", "Batal"].includes(i.status_panggil)
      ),
    [filteredItems]
  );

  const triggerAction = async (
    noRawat: string,
    action: "panggil" | "layani" | "selesai" | "lewati" | "menunggu" | "batal"
  ) => {
    setBusyKey(`${noRawat}:${action}`);
    setNotice("");
    try {
      const res = await fetch("/api/antrean", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ no_rawat: noRawat, action }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        if (action === "panggil" && voiceEnabled) {
          speakAntrean(json.data);
        }
        await loadData();
      } else {
        setNotice(json.error || "Gagal memproses aksi antrean");
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleCallNext = async () => {
    const targetPoli = selectedPoli !== "ALL" ? selectedPoli : waitingList[0]?.kd_poli;
    if (!targetPoli) {
      setNotice("Tidak ada antrean dengan status Menunggu saat ini");
      return;
    }

    setBusyKey("NEXT");
    setNotice("");
    try {
      const res = await fetch("/api/antrean", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "panggil_berikutnya",
          kd_poli: targetPoli,
          tanggal,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        if (voiceEnabled) speakAntrean(json.data);
        setNotice(`Memanggil ${json.data.kode_antrean} — ${json.data.nm_pasien} (${json.data.nm_poli})`);
        await loadData();
      } else {
        setNotice(json.error || "Tidak ada pasien menunggu");
      }
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-zinc-900">
            Kontrol antrean poliklinik
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Pemanggilan loket untuk {formatTanggalIndo(tanggal)}, tersinkron otomatis ke display ruang tunggu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="rounded-lg border border-zinc-900/12 bg-white px-3 h-9 font-mono text-xs tabular-nums text-zinc-700"
          />
          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 h-9 text-xs font-medium transition-colors duration-150 ${
              voiceEnabled
                ? "bg-white border-zinc-900/20 text-zinc-900"
                : "bg-zinc-100 border-zinc-900/10 text-zinc-500"
            }`}
          >
            {voiceEnabled ? (
              <Volume2 className="h-4 w-4 text-zinc-700" strokeWidth={1.5} />
            ) : (
              <VolumeX className="h-4 w-4 text-zinc-500" strokeWidth={1.5} />
            )}
            <span>Suara {voiceEnabled ? "aktif" : "nonaktif"}</span>
          </button>
          <button
            type="button"
            onClick={loadData}
            className="rounded-lg border border-zinc-900/12 bg-white h-9 w-9 flex items-center justify-center text-zinc-600 hover:bg-zinc-50 transition-colors duration-150"
            title="Muat ulang"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} strokeWidth={1.5} />
          </button>
          <Link
            href="/display-antrean"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 h-9 text-xs font-medium text-white hover:bg-zinc-800 transition-colors duration-150"
          >
            <MonitorPlay className="h-4 w-4 text-zinc-300" strokeWidth={1.5} />
            <span>Buka display TV</span>
          </Link>
        </div>
      </div>

      {/* Poli Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedPoli("ALL")}
          className={`inline-flex items-center gap-2 rounded-lg px-3 h-8 text-xs font-medium transition-colors duration-150 border ${
            selectedPoli === "ALL"
              ? "bg-[#b8005e] text-white border-[#9a004e]"
              : "bg-white text-zinc-700 border-zinc-900/12 hover:bg-zinc-50"
          }`}
        >
          <span>Semua poliklinik</span>
          <span
            className={`font-mono tabular-nums ${
              selectedPoli === "ALL" ? "text-white/80" : "text-zinc-500"
            }`}
          >
            {items.filter((i) => i.status_panggil === "Menunggu").length}
          </span>
        </button>
        {poliklinik.map((p) => {
          const stat = poliStats[p.kd_poli] || { waiting: 0, total: 0 };
          if (stat.total === 0 && selectedPoli !== p.kd_poli) return null;
          const active = selectedPoli === p.kd_poli;
          return (
            <button
              key={p.kd_poli}
              type="button"
              onClick={() => setSelectedPoli(p.kd_poli)}
              className={`inline-flex items-center gap-2 rounded-lg px-3 h-8 text-xs font-medium transition-colors duration-150 border ${
                active
                  ? "bg-[#b8005e] text-white border-[#9a004e]"
                  : "bg-white text-zinc-700 border-zinc-900/12 hover:bg-zinc-50"
              }`}
            >
              <span>{p.nm_poli}</span>
              <span
                className={`font-mono tabular-nums ${
                  active ? "text-white/80" : "text-zinc-500"
                }`}
              >
                {stat.waiting}
              </span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="rounded-lg bg-zinc-100 border border-zinc-900/10 px-4 py-2.5 text-xs font-medium text-zinc-800">
          {notice}
        </div>
      )}

      {/* Main Split: Active Call Instrument (5 cols) + Queue Lists (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Call Panel — calm dark graphite surface */}
        <div className="lg:col-span-5 rounded-xl bg-[#161618] border border-zinc-900 text-zinc-100 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-300">
                <span className="h-2 w-2 rounded-full bg-[#e00d7b]" />
                <span>Sedang dipanggil</span>
              </div>
              <span className="font-mono text-xs tabular-nums text-zinc-400">
                Menunggu {waitingList.length}
              </span>
            </div>

            {currentlyCalled.length > 0 ? (
              <div className="mt-6">
                <div className="font-mono text-5xl font-medium tracking-[-0.02em] tabular-nums text-white">
                  {currentlyCalled[0].kode_antrean}
                </div>
                <div className="mt-3 text-lg font-medium text-zinc-100">
                  {currentlyCalled[0].nm_pasien}
                </div>
                <div className="text-sm text-zinc-400 mt-1">
                  {currentlyCalled[0].nm_poli} — {currentlyCalled[0].nm_dokter}
                </div>
                <div className="font-mono text-xs text-zinc-500 mt-1 tabular-nums">
                  RM {currentlyCalled[0].no_rkm_medis} • {currentlyCalled[0].no_rawat}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => speakAntrean(currentlyCalled[0])}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#232326] border border-white/10 px-3 h-9 text-xs font-medium text-zinc-100 hover:bg-[#2c2c30] transition-colors duration-150"
                  >
                    <Volume2 className="h-4 w-4 text-zinc-400" strokeWidth={1.5} />
                    <span>Panggil ulang</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerAction(currentlyCalled[0].no_rawat, "layani")}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#232326] border border-white/10 px-3 h-9 text-xs font-medium text-zinc-100 hover:bg-[#2c2c30] transition-colors duration-150"
                  >
                    <Play className="h-4 w-4 text-zinc-400" strokeWidth={1.5} />
                    <span>Mulai periksa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerAction(currentlyCalled[0].no_rawat, "selesai")}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#232326] border border-white/10 px-3 h-9 text-xs font-medium text-emerald-400 hover:bg-[#2c2c30] transition-colors duration-150"
                  >
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                    <span>Tandai selesai</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerAction(currentlyCalled[0].no_rawat, "lewati")}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#232326] border border-white/10 px-3 h-9 text-xs font-medium text-zinc-200 hover:bg-[#2c2c30] transition-colors duration-150"
                  >
                    <SkipForward className="h-4 w-4 text-zinc-400" strokeWidth={1.5} />
                    <span>Lewati</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="my-10 rounded-lg border border-white/10 bg-[#1e1e21] px-4 py-8 text-center">
                <div className="text-sm font-medium text-zinc-200">
                  Belum ada antrean yang dipanggil
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  Gunakan tombol di bawah untuk memanggil nomor berikutnya
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleCallNext}
            disabled={waitingList.length === 0 || busyKey === "NEXT"}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#b8005e] hover:bg-[#9a004e] px-4 h-11 text-sm font-medium text-white disabled:opacity-40 transition-colors duration-150"
          >
            <FastForward className="h-4 w-4" strokeWidth={1.5} />
            <span className="truncate">
              {waitingList.length > 0
                ? `Panggil berikutnya (${waitingList[0].kode_antrean} — ${waitingList[0].nm_pasien})`
                : "Antrean menunggu kosong"}
            </span>
          </button>
        </div>

        {/* Right Column: In Service + Waiting List */}
        <div className="lg:col-span-7 space-y-4">
          {inService.length > 0 && (
            <div className="rounded-xl bg-white border border-zinc-900/10 overflow-hidden">
              <div className="px-5 py-3 border-b border-zinc-900/8 flex items-center justify-between">
                <h2 className="text-sm font-medium text-zinc-900">Sedang dilayani di poli</h2>
                <span className="font-mono text-xs tabular-nums text-zinc-500">
                  {inService.length} pasien
                </span>
              </div>
              <div className="divide-y divide-zinc-900/6">
                {inService.map((item) => (
                  <div
                    key={item.no_rawat}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <KodeMedisTag code={item.kode_antrean} />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-zinc-900 truncate">
                          {item.nm_pasien}
                        </div>
                        <div className="text-xs text-zinc-500 truncate">
                          {item.nm_poli} • {item.nm_dokter}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => triggerAction(item.no_rawat, "selesai")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-900/12 bg-zinc-50 hover:bg-zinc-100 px-3 h-8 text-xs font-medium text-zinc-800 transition-colors duration-150"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" strokeWidth={1.5} />
                      <span>Selesai</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl bg-white border border-zinc-900/10 overflow-hidden">
            <div className="px-5 py-3 border-b border-zinc-900/8 flex items-center justify-between">
              <h2 className="text-sm font-medium text-zinc-900">Daftar tunggu antrean</h2>
              <span className="font-mono text-xs tabular-nums text-zinc-500">
                {waitingList.length} menunggu
              </span>
            </div>
            <div className="divide-y divide-zinc-900/6">
              {waitingList.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-500">
                  Semua pasien pada filter ini sudah dipanggil atau selesai
                </div>
              ) : (
                waitingList.map((item) => (
                  <div
                    key={item.no_rawat}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-zinc-50/80 transition-colors duration-150"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <KodeMedisTag code={item.kode_antrean} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-zinc-900 truncate">
                            {item.nm_pasien}
                          </span>
                          <DaftarBadge status={item.stts_daftar} />
                          <PenjabBadge kdPj={item.kd_pj} label={item.png_jawab} />
                        </div>
                        <div className="text-xs text-zinc-500 mt-0.5">
                          <span className="font-mono tabular-nums">RM {item.no_rkm_medis}</span> •{" "}
                          {item.nm_poli} • {item.nm_dokter}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => triggerAction(item.no_rawat, "panggil")}
                        disabled={busyKey === `${item.no_rawat}:panggil`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 px-3 h-8 text-xs font-medium text-white transition-colors duration-150"
                      >
                        <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Panggil</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerAction(item.no_rawat, "lewati")}
                        className="rounded-lg border border-zinc-900/12 bg-white hover:bg-zinc-50 px-3 h-8 text-xs font-normal text-zinc-600 transition-colors duration-150"
                      >
                        Lewati
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* History */}
      {otherList.length > 0 && (
        <div className="rounded-xl bg-white border border-zinc-900/10 overflow-hidden">
          <div className="px-5 py-3 border-b border-zinc-900/8 flex items-center justify-between">
            <h2 className="text-sm font-medium text-zinc-900">Selesai & dilewati</h2>
            <span className="font-mono text-xs tabular-nums text-zinc-500">
              {otherList.length} kunjungan
            </span>
          </div>
          <div className="divide-y divide-zinc-900/6">
            {otherList.map((item) => (
              <div
                key={item.no_rawat}
                className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <KodeMedisTag code={item.kode_antrean} />
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-zinc-800 truncate">
                      {item.nm_pasien}
                    </div>
                    <div className="text-xs text-zinc-500 truncate">
                      {item.nm_poli} • {item.nm_dokter} •{" "}
                      <span className="font-mono tabular-nums">RM {item.no_rkm_medis}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPanggilBadge status={item.status_panggil} />
                  {item.status_panggil === "Lewati" && (
                    <button
                      type="button"
                      onClick={() => triggerAction(item.no_rawat, "panggil")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-900/12 bg-white hover:bg-zinc-50 px-2.5 h-7 text-xs font-medium text-zinc-700 transition-colors duration-150"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-zinc-500" strokeWidth={1.5} />
                      <span>Panggil kembali</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
