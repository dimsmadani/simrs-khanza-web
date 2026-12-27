"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPlus,
  Loader2,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import type {
  Dokter,
  HospitalSetting,
  Pasien,
  Penjab,
  Poliklinik,
  RegPeriksa,
  StatusPeriksa,
} from "@/types/simrs";
import { formatRupiah, formatTanggalIndo, getTodayISO } from "@/lib/format";
import {
  DaftarBadge,
  KodeMedisTag,
  PenjabBadge,
  StatusPanggilBadge,
  StatusPeriksaBadge,
} from "@/components/Badges";
import { PasienModal } from "@/components/PasienModal";
import { PrintBuktiRegistrasiModal } from "@/components/PrintDocuments";

function PendaftaranContent() {
  const searchParams = useSearchParams();
  const rmParam = searchParams.get("rm") || "";

  const [tanggalFilter, setTanggalFilter] = useState(getTodayISO());
  const [poliFilter, setPoliFilter] = useState("ALL");
  const [penjabFilter, setPenjabFilter] = useState("ALL");
  const [searchReg, setSearchReg] = useState("");

  const [poliklinik, setPoliklinik] = useState<Poliklinik[]>([]);
  const [dokterList, setDokterList] = useState<Dokter[]>([]);
  const [penjabList, setPenjabList] = useState<Penjab[]>([]);
  const [setting, setSetting] = useState<HospitalSetting | null>(null);
  const [registrasiList, setRegistrasiList] = useState<RegPeriksa[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const [pasienQuery, setPasienQuery] = useState("");
  const [pasienResults, setPasienResults] = useState<Pasien[]>([]);
  const [showPasienDropdown, setShowPasienDropdown] = useState(false);
  const [selectedPasien, setSelectedPasien] = useState<Pasien | null>(null);
  const [nextRm, setNextRm] = useState("");
  const [showNewPasienModal, setShowNewPasienModal] = useState(false);

  const [tglReg, setTglReg] = useState(getTodayISO());
  const [kdPoli, setKdPoli] = useState("");
  const [kdDokter, setKdDokter] = useState("");
  const [kdPj, setKdPj] = useState("UMU");
  const [pJawab, setPJawab] = useState("");
  const [hubunganPj, setHubunganPj] = useState("DIRI SENDIRI");
  const [almtPj, setAlmtPj] = useState("");
  const [keluhanAwal, setKeluhanAwal] = useState("");
  const [noSep, setNoSep] = useState("");
  const [autoGenerateSep, setAutoGenerateSep] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [printReg, setPrintReg] = useState<RegPeriksa | null>(null);

  const loadMasters = useCallback(async () => {
    const res = await fetch("/api/master?active=1", { cache: "no-store" });
    if (!res.ok) return;
    const json = await res.json();
    setPoliklinik(json.poliklinik || []);
    setDokterList(json.dokter || []);
    setPenjabList(json.penjab || []);
    setSetting(json.setting || null);
    if (json.poliklinik?.length && !kdPoli) {
      const firstPoli = json.poliklinik[0].kd_poli;
      setKdPoli(firstPoli);
      const doc = (json.dokter || []).find((d: Dokter) => d.kd_poli === firstPoli);
      if (doc) setKdDokter(doc.kd_dokter);
    }
  }, [kdPoli]);

  const loadRegistrasi = useCallback(async () => {
    setLoadingList(true);
    try {
      const params = new URLSearchParams();
      params.set("tanggal", tanggalFilter);
      if (poliFilter !== "ALL") params.set("kd_poli", poliFilter);
      if (penjabFilter !== "ALL") params.set("kd_pj", penjabFilter);
      if (searchReg.trim()) params.set("q", searchReg.trim());
      const res = await fetch(`/api/registrasi?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setRegistrasiList(json.data || []);
      }
    } finally {
      setLoadingList(false);
    }
  }, [tanggalFilter, poliFilter, penjabFilter, searchReg]);

  const searchPatients = useCallback(async (q: string) => {
    const res = await fetch(`/api/pasien?q=${encodeURIComponent(q)}&limit=12`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json = await res.json();
      setPasienResults(json.data || []);
      if (json.next_rm) setNextRm(json.next_rm);
    }
  }, []);

  useEffect(() => {
    loadMasters();
    searchPatients("");
  }, [loadMasters, searchPatients]);

  useEffect(() => {
    loadRegistrasi();
  }, [loadRegistrasi]);

  useEffect(() => {
    if (!rmParam) return;
    fetch(`/api/pasien/${encodeURIComponent(rmParam)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.data) {
          selectPatient(json.data);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rmParam]);

  useEffect(() => {
    const timer = setTimeout(() => {
      searchPatients(pasienQuery);
    }, 180);
    return () => clearTimeout(timer);
  }, [pasienQuery, searchPatients]);

  const filteredDoctors = useMemo(() => {
    const list = dokterList.filter((d) => d.kd_poli === kdPoli);
    return list.length > 0 ? list : dokterList;
  }, [dokterList, kdPoli]);

  useEffect(() => {
    if (!kdPoli) return;
    const match = dokterList.find((d) => d.kd_poli === kdPoli);
    if (match && !filteredDoctors.some((d) => d.kd_dokter === kdDokter)) {
      setKdDokter(match.kd_dokter);
    }
  }, [kdPoli, dokterList, filteredDoctors, kdDokter]);

  const selectedPoliObj = useMemo(
    () => poliklinik.find((p) => p.kd_poli === kdPoli),
    [poliklinik, kdPoli]
  );

  const selectedDokterObj = useMemo(
    () => dokterList.find((d) => d.kd_dokter === kdDokter),
    [dokterList, kdDokter]
  );

  const selectPatient = (p: Pasien) => {
    setSelectedPasien(p);
    setPasienQuery(`${p.no_rkm_medis} — ${p.nm_pasien}`);
    setShowPasienDropdown(false);
    setKdPj(p.kd_pj || "UMU");
    setPJawab(p.namakeluarga || p.nm_pasien);
    setHubunganPj(p.keluarga || "DIRI SENDIRI");
    setAlmtPj(p.alamat || "-");
    setFeedback(null);
  };

  const handleSubmitRegistrasi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPasien) {
      setFeedback({ type: "error", text: "Pilih pasien terlebih dahulu atau daftarkan pasien baru" });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/registrasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          no_rkm_medis: selectedPasien.no_rkm_medis,
          kd_poli: kdPoli,
          kd_dokter: kdDokter,
          kd_pj: kdPj,
          tgl_registrasi: tglReg,
          p_jawab: pJawab,
          almt_pj: almtPj,
          hubunganpj: hubunganPj,
          keluhan_awal: keluhanAwal,
          no_sep: noSep,
          auto_generate_sep: kdPj === "BPJ" && autoGenerateSep,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error || "Gagal menyimpan registrasi" });
        return;
      }
      const created: RegPeriksa = json.data;
      setFeedback({
        type: "success",
        text: `Registrasi tersimpan — No. rawat ${created.no_rawat}, antrean ${created.kode_antrean} (${created.nm_poli})`,
      });
      setKeluhanAwal("");
      setNoSep("");
      setTanggalFilter(tglReg);
      await loadRegistrasi();
      setPrintReg(created);
    } catch {
      setFeedback({ type: "error", text: "Kesalahan jaringan saat menyimpan registrasi" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickPatch = async (
    noRawat: string,
    patch: { stts?: StatusPeriksa; status_bayar?: "Belum Bayar" | "Sudah Bayar" }
  ) => {
    const res = await fetch("/api/registrasi/update", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ no_rawat: noRawat, ...patch }),
    });
    if (res.ok) {
      await loadRegistrasi();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-zinc-900">
            Pendaftaran & registrasi poliklinik
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Menerbitkan No. rawat, antrean poli, status baru/lama, dan biaya registrasi otomatis
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewPasienModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 h-9 text-xs font-medium text-white hover:bg-zinc-800 transition-colors duration-150 self-start"
        >
          <UserPlus className="h-4 w-4" strokeWidth={1.5} />
          <span>Pasien baru (No. RM)</span>
        </button>
      </div>

      {/* Registration Form Card */}
      <div className="rounded-xl bg-white border border-zinc-900/10 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-900/8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ClipboardPlus className="h-4 w-4 text-zinc-500" strokeWidth={1.5} />
            <h2 className="text-sm font-medium text-zinc-900">Form registrasi kunjungan</h2>
          </div>
          {selectedPoliObj && (
            <div className="font-mono text-xs tabular-nums text-zinc-600">
              Tarif {selectedPoliObj.nm_poli}: baru {formatRupiah(selectedPoliObj.registrasi)} / lama{" "}
              {formatRupiah(selectedPoliObj.registrasilama)}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmitRegistrasi} className="p-5 space-y-5">
          {feedback && (
            <div
              className={`rounded-lg border px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 ${
                feedback.type === "success"
                  ? "bg-emerald-50 border-emerald-700/20 text-emerald-900"
                  : "bg-red-50 border-red-700/20 text-red-800"
              }`}
            >
              <div className="flex items-center gap-2">
                {feedback.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                )}
                <span>{feedback.text}</span>
              </div>
              <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          )}

          {/* Cari Pasien */}
          <div className="relative">
            <label className="block text-xs font-medium text-zinc-700 mb-1.5">
              Pasien (No. RM, nama, NIK, atau BPJS)
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.5}
                />
                <input
                  type="text"
                  placeholder="Cari No. RM, nama, atau NIK"
                  value={pasienQuery}
                  onFocus={() => setShowPasienDropdown(true)}
                  onChange={(e) => {
                    setPasienQuery(e.target.value);
                    setShowPasienDropdown(true);
                    if (selectedPasien) setSelectedPasien(null);
                  }}
                  className="w-full rounded-lg border border-zinc-900/15 pl-9 pr-9 h-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#b8005e] focus:outline-none transition-colors duration-150"
                />
                {pasienQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setPasienQuery("");
                      setSelectedPasien(null);
                      setShowPasienDropdown(true);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                  >
                    <X className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowNewPasienModal(true)}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-zinc-900/15 bg-zinc-50 hover:bg-zinc-100 px-3.5 h-10 text-xs font-medium text-zinc-800 transition-colors duration-150"
              >
                <UserPlus className="h-4 w-4 text-zinc-600" strokeWidth={1.5} />
                <span className="hidden sm:inline">Pasien baru</span>
              </button>
            </div>

            {showPasienDropdown && !selectedPasien && (
              <div className="absolute z-20 mt-1 w-full rounded-lg bg-white border border-zinc-900/12 shadow-[0_8px_24px_rgba(0,0,0,0.08)] max-h-64 overflow-y-auto divide-y divide-zinc-900/6">
                {pasienResults.length === 0 ? (
                  <div className="p-4 text-center text-xs text-zinc-500">
                    Pasien tidak ditemukan.{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setShowPasienDropdown(false);
                        setShowNewPasienModal(true);
                      }}
                      className="font-medium text-[#b8005e] hover:underline"
                    >
                      Daftarkan sebagai pasien baru
                    </button>
                  </div>
                ) : (
                  pasienResults.map((p) => (
                    <button
                      key={p.no_rkm_medis}
                      type="button"
                      onClick={() => selectPatient(p)}
                      className="w-full text-left px-4 py-2.5 hover:bg-zinc-50 flex items-center justify-between gap-3 transition-colors duration-150"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <KodeMedisTag code={p.no_rkm_medis} />
                          <span className="text-[13px] font-medium text-zinc-900 truncate">
                            {p.nm_pasien}
                          </span>
                          <span className="text-xs text-zinc-500">
                            {p.jk}, {p.umur}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-500 mt-1 truncate">
                          <span className="font-mono tabular-nums">NIK {p.no_ktp || "-"}</span> •{" "}
                          {p.alamat || "-"}
                        </div>
                      </div>
                      <PenjabBadge kdPj={p.kd_pj} label={p.png_jawab} />
                    </button>
                  ))
                )}
              </div>
            )}

            {selectedPasien && (
              <div className="mt-3 rounded-lg bg-zinc-50 border border-zinc-900/12 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <UserCheck className="h-4 w-4 text-emerald-700 shrink-0" strokeWidth={1.5} />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <KodeMedisTag code={selectedPasien.no_rkm_medis} active />
                      <span className="text-sm font-medium text-zinc-900">
                        {selectedPasien.nm_pasien}
                      </span>
                      <DaftarBadge
                        status={(selectedPasien.total_kunjungan || 0) > 0 ? "Lama" : "Baru"}
                      />
                    </div>
                    <div className="text-xs text-zinc-500 mt-1">
                      NIK <span className="font-mono tabular-nums">{selectedPasien.no_ktp || "-"}</span> •{" "}
                      {selectedPasien.jk === "L" ? "Laki-laki" : "Perempuan"}, {selectedPasien.umur} •{" "}
                      Riwayat <span className="font-mono tabular-nums">{selectedPasien.total_kunjungan || 0}x</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPasien(null);
                    setPasienQuery("");
                  }}
                  className="text-xs font-medium text-[#b8005e] hover:underline"
                >
                  Ganti pasien
                </button>
              </div>
            )}
          </div>

          {/* Poli, Dokter, Penjamin */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Tanggal registrasi
              </label>
              <input
                type="date"
                value={tglReg}
                onChange={(e) => setTglReg(e.target.value)}
                required
                className="w-full rounded-lg border border-zinc-900/15 px-3 h-10 font-mono text-xs tabular-nums focus:border-[#b8005e] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Poliklinik tujuan
              </label>
              <select
                value={kdPoli}
                onChange={(e) => setKdPoli(e.target.value)}
                required
                className="w-full rounded-lg border border-zinc-900/15 bg-white px-3 h-10 text-sm focus:border-[#b8005e] focus:outline-none"
              >
                {poliklinik.map((p) => (
                  <option key={p.kd_poli} value={p.kd_poli}>
                    {p.nm_poli} ({p.kd_poli})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Dokter pemeriksa
              </label>
              <select
                value={kdDokter}
                onChange={(e) => setKdDokter(e.target.value)}
                required
                className="w-full rounded-lg border border-zinc-900/15 bg-white px-3 h-10 text-sm focus:border-[#b8005e] focus:outline-none"
              >
                {filteredDoctors.map((d) => (
                  <option key={d.kd_dokter} value={d.kd_dokter}>
                    {d.nm_dokter}
                  </option>
                ))}
              </select>
              {selectedDokterObj && (
                <p className="text-xs text-zinc-500 mt-1 font-mono tabular-nums">
                  {selectedDokterObj.jam_praktek} • kuota {selectedDokterObj.kuota_harian}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Cara bayar / penjamin
              </label>
              <select
                value={kdPj}
                onChange={(e) => setKdPj(e.target.value)}
                required
                className="w-full rounded-lg border border-zinc-900/15 bg-white px-3 h-10 text-sm focus:border-[#b8005e] focus:outline-none"
              >
                {penjabList.map((pj) => (
                  <option key={pj.kd_pj} value={pj.kd_pj}>
                    {pj.png_jawab}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* PJ & Keluhan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Penanggung jawab
              </label>
              <input
                type="text"
                value={pJawab}
                onChange={(e) => setPJawab(e.target.value)}
                placeholder="Nama penanggung jawab"
                className="w-full rounded-lg border border-zinc-900/15 px-3 h-10 text-sm focus:border-[#b8005e] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">Hubungan PJ</label>
              <select
                value={hubunganPj}
                onChange={(e) => setHubunganPj(e.target.value)}
                className="w-full rounded-lg border border-zinc-900/15 bg-white px-3 h-10 text-sm focus:border-[#b8005e] focus:outline-none"
              >
                {["DIRI SENDIRI", "SUAMI", "ISTRI", "AYAH", "IBU", "SAUDARA"].map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                Keluhan awal / catatan loket
              </label>
              <input
                type="text"
                value={keluhanAwal}
                onChange={(e) => setKeluhanAwal(e.target.value)}
                placeholder="Kontrol rutin, demam, surat sehat"
                className="w-full rounded-lg border border-zinc-900/15 px-3 h-10 text-sm focus:border-[#b8005e] focus:outline-none"
              />
            </div>
          </div>

          {kdPj === "BPJ" && (
            <div className="rounded-lg bg-zinc-50 border border-zinc-900/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" strokeWidth={1.5} />
                <div>
                  <div className="text-xs font-medium text-zinc-900">
                    Bridging BPJS Kesehatan (VClaim / SEP)
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Isi No. SEP manual atau gunakan simulasi otomatis kode PPK{" "}
                    <span className="font-mono text-zinc-800">{setting?.kode_ppk_bpjs || "0114R088"}</span>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoGenerateSep}
                    onChange={(e) => setAutoGenerateSep(e.target.checked)}
                    className="rounded border-zinc-300 accent-[#b8005e]"
                  />
                  <span>Auto SEP simulasi</span>
                </label>
                {!autoGenerateSep && (
                  <input
                    type="text"
                    placeholder="No. SEP"
                    value={noSep}
                    onChange={(e) => setNoSep(e.target.value)}
                    className="rounded-lg border border-zinc-900/15 bg-white px-3 h-8 font-mono text-xs focus:border-[#b8005e] focus:outline-none"
                  />
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end pt-1">
            <button
              type="submit"
              disabled={submitting || !selectedPasien}
              className="inline-flex items-center gap-2 rounded-lg bg-[#b8005e] hover:bg-[#9a004e] px-5 h-10 text-sm font-medium text-white disabled:opacity-45 transition-colors duration-150"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
              ) : (
                <ClipboardPlus className="h-4 w-4" strokeWidth={1.5} />
              )}
              <span>Daftarkan & cetak antrean</span>
            </button>
          </div>
        </form>
      </div>

      {/* Registration Table */}
      <div className="rounded-xl bg-white border border-zinc-900/10 overflow-hidden">
        <div className="p-5 border-b border-zinc-900/8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-zinc-900">
              Daftar registrasi — {formatTanggalIndo(tanggalFilter)}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
              {registrasiList.length} kunjungan
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={tanggalFilter}
              onChange={(e) => setTanggalFilter(e.target.value)}
              className="rounded-lg border border-zinc-900/12 px-2.5 h-8 font-mono text-xs tabular-nums text-zinc-700 bg-white"
            />
            <select
              value={poliFilter}
              onChange={(e) => setPoliFilter(e.target.value)}
              className="rounded-lg border border-zinc-900/12 px-2.5 h-8 text-xs bg-white text-zinc-700"
            >
              <option value="ALL">Semua poli</option>
              {poliklinik.map((p) => (
                <option key={p.kd_poli} value={p.kd_poli}>{p.nm_poli}</option>
              ))}
            </select>
            <select
              value={penjabFilter}
              onChange={(e) => setPenjabFilter(e.target.value)}
              className="rounded-lg border border-zinc-900/12 px-2.5 h-8 text-xs bg-white text-zinc-700"
            >
              <option value="ALL">Semua penjamin</option>
              {penjabList.map((pj) => (
                <option key={pj.kd_pj} value={pj.kd_pj}>{pj.png_jawab}</option>
              ))}
            </select>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
              <input
                type="text"
                placeholder="Cari registrasi"
                value={searchReg}
                onChange={(e) => setSearchReg(e.target.value)}
                className="rounded-lg border border-zinc-900/12 pl-8 pr-3 h-8 text-xs w-44 focus:border-[#b8005e] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={loadRegistrasi}
              className="rounded-lg border border-zinc-900/12 h-8 w-8 flex items-center justify-center text-zinc-600 hover:bg-zinc-50 transition-colors duration-150"
              title="Muat ulang"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? "animate-spin" : ""}`} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-900/8 text-xs font-medium text-zinc-500">
                <th className="px-4 py-3 font-medium">Antrean</th>
                <th className="px-4 py-3 font-medium">No. rawat</th>
                <th className="px-4 py-3 font-medium">Pasien</th>
                <th className="px-4 py-3 font-medium">Poliklinik & dokter</th>
                <th className="px-4 py-3 font-medium">Penjamin & biaya</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900/6 text-[13px]">
              {registrasiList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-xs text-zinc-500">
                    Tidak ada registrasi yang cocok dengan filter
                  </td>
                </tr>
              ) : (
                registrasiList.map((reg) => (
                  <tr key={reg.no_rawat} className="hover:bg-zinc-50/80 transition-colors duration-150">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <KodeMedisTag
                        code={reg.kode_antrean || `${reg.kd_poli}-${reg.no_reg}`}
                        active={reg.status_panggil === "Dipanggil"}
                      />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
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
                      {reg.keluhan_awal && (
                        <div className="text-xs text-zinc-500 truncate max-w-[240px] mt-0.5">
                          {reg.keluhan_awal}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-zinc-800">{reg.nm_poli}</div>
                      <div className="text-xs text-zinc-500">{reg.nm_dokter}</div>
                    </td>
                    <td className="px-4 py-3">
                      <PenjabBadge kdPj={reg.kd_pj} label={reg.png_jawab} />
                      <div className="mt-1 flex items-center gap-2 font-mono text-xs tabular-nums text-zinc-700">
                        <span>{formatRupiah(reg.biaya_reg)}</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickPatch(reg.no_rawat, {
                              status_bayar:
                                reg.status_bayar === "Sudah Bayar" ? "Belum Bayar" : "Sudah Bayar",
                            })
                          }
                          className={`rounded-[5px] border px-1.5 py-0.5 font-sans text-xs transition-colors duration-150 ${
                            reg.status_bayar === "Sudah Bayar"
                              ? "border-emerald-700/20 bg-emerald-50 text-emerald-800"
                              : "border-zinc-900/12 bg-zinc-50 text-zinc-600 hover:bg-zinc-100"
                          }`}
                        >
                          {reg.status_bayar}
                        </button>
                      </div>
                      {reg.no_sep && (
                        <div className="font-mono text-xs text-zinc-500 mt-0.5">
                          SEP {reg.no_sep}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <StatusPeriksaBadge status={reg.stts} />
                        <StatusPanggilBadge status={reg.status_panggil} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <select
                          aria-label="Ubah status periksa"
                          value={reg.stts}
                          onChange={(e) =>
                            handleQuickPatch(reg.no_rawat, {
                              stts: e.target.value as StatusPeriksa,
                            })
                          }
                          className="rounded-lg border border-zinc-900/12 bg-white px-2 h-8 text-xs text-zinc-700"
                        >
                          <option value="Belum">Belum</option>
                          <option value="Berkas Diterima">Berkas Diterima</option>
                          <option value="Sudah">Sudah</option>
                          <option value="Dirujuk">Dirujuk</option>
                          <option value="Batal">Batal</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => setPrintReg(reg)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-900/12 bg-white hover:bg-zinc-50 px-2.5 h-8 text-xs font-medium text-zinc-700 transition-colors duration-150"
                          title="Cetak bukti registrasi"
                        >
                          <Printer className="h-3.5 w-3.5 text-zinc-500" strokeWidth={1.5} />
                          <span>Struk</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showNewPasienModal && (
        <PasienModal
          mode="create"
          nextRm={nextRm}
          penjabList={penjabList}
          onClose={() => setShowNewPasienModal(false)}
          onSaved={(created) => {
            setShowNewPasienModal(false);
            selectPatient(created);
            searchPatients("");
          }}
        />
      )}

      {printReg && (
        <PrintBuktiRegistrasiModal
          reg={printReg}
          setting={setting}
          onClose={() => setPrintReg(null)}
        />
      )}
    </div>
  );
}

export default function PendaftaranPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-zinc-500">
          Memuat modul pendaftaran
        </div>
      }
    >
      <PendaftaranContent />
    </Suspense>
  );
}
