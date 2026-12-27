"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ClipboardPlus,
  CreditCard,
  Edit3,
  Eye,
  History,
  Printer,
  RefreshCw,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import type { HospitalSetting, Pasien, Penjab, RegPeriksa } from "@/types/simrs";
import { formatTanggalIndo } from "@/lib/format";
import { KodeMedisTag, PenjabBadge, StatusPeriksaBadge } from "@/components/Badges";
import { PasienModal } from "@/components/PasienModal";
import { PrintKartuPasienModal } from "@/components/PrintDocuments";

export default function PasienPage() {
  const [pasienList, setPasienList] = useState<Pasien[]>([]);
  const [penjabList, setPenjabList] = useState<Penjab[]>([]);
  const [setting, setSetting] = useState<HospitalSetting | null>(null);
  const [nextRm, setNextRm] = useState("000001");

  const [query, setQuery] = useState("");
  const [kdPjFilter, setKdPjFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingPasien, setEditingPasien] = useState<Pasien | null>(null);
  const [printPasien, setPrintPasien] = useState<Pasien | null>(null);

  const [detailPasien, setDetailPasien] = useState<Pasien | null>(null);
  const [detailRiwayat, setDetailRiwayat] = useState<RegPeriksa[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (kdPjFilter !== "ALL") params.set("kd_pj", kdPjFilter);
      params.set("limit", "150");

      const [pasienRes, masterRes] = await Promise.all([
        fetch(`/api/pasien?${params.toString()}`, { cache: "no-store" }),
        fetch("/api/master", { cache: "no-store" }),
      ]);

      if (pasienRes.ok) {
        const pj = await pasienRes.json();
        setPasienList(pj.data || []);
        if (pj.next_rm) setNextRm(pj.next_rm);
      }
      if (masterRes.ok) {
        const mj = await masterRes.json();
        setPenjabList(mj.penjab || []);
        setSetting(mj.setting || null);
      }
    } finally {
      setLoading(false);
    }
  }, [query, kdPjFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadData]);

  const openDetail = async (pasien: Pasien) => {
    setDetailPasien(pasien);
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/pasien/${encodeURIComponent(pasien.no_rkm_medis)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setDetailPasien(json.data);
        setDetailRiwayat(json.riwayat || []);
      }
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-zinc-900">
            Data pasien & nomor rekam medis
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Nomor RM berikutnya{" "}
            <span className="font-mono font-medium tabular-nums text-zinc-900">{nextRm}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingPasien(null);
            setModalMode("create");
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-[#b8005e] hover:bg-[#9a004e] px-4 h-9 text-xs font-medium text-white transition-colors duration-150 self-start"
        >
          <UserPlus className="h-4 w-4" strokeWidth={1.5} />
          <span>Tambah pasien baru</span>
        </button>
      </div>

      {/* Filters & Table */}
      <div className="rounded-xl bg-white border border-zinc-900/10 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-zinc-900/8 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2"
              strokeWidth={1.5}
            />
            <input
              type="text"
              placeholder="Cari No. RM, nama, NIK, atau BPJS"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-lg border border-zinc-900/15 pl-9 pr-3 h-9 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#b8005e] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={kdPjFilter}
              onChange={(e) => setKdPjFilter(e.target.value)}
              className="rounded-lg border border-zinc-900/12 bg-white px-3 h-9 text-xs text-zinc-700"
            >
              <option value="ALL">Semua penjamin</option>
              {penjabList.map((pj) => (
                <option key={pj.kd_pj} value={pj.kd_pj}>
                  {pj.png_jawab}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={loadData}
              className="rounded-lg border border-zinc-900/12 h-9 w-9 flex items-center justify-center text-zinc-600 hover:bg-zinc-50 transition-colors duration-150"
              title="Muat ulang"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-900/8 text-xs font-medium text-zinc-500">
                <th className="px-4 py-3 font-medium">No. RM</th>
                <th className="px-4 py-3 font-medium">Identitas pasien</th>
                <th className="px-4 py-3 font-medium">Kontak & alamat</th>
                <th className="px-4 py-3 font-medium">Penjamin & BPJS</th>
                <th className="px-4 py-3 font-medium text-right">Kunjungan</th>
                <th className="px-4 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900/6 text-[13px]">
              {pasienList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-zinc-500">
                    Tidak ada data pasien yang sesuai pencarian
                  </td>
                </tr>
              ) : (
                pasienList.map((p) => (
                  <tr key={p.no_rkm_medis} className="hover:bg-zinc-50/80 transition-colors duration-150">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <KodeMedisTag code={p.no_rkm_medis} />
                      <div className="text-xs text-zinc-400 mt-1 tabular-nums">
                        {formatTanggalIndo(p.tgl_daftar)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-zinc-900">{p.nm_pasien}</div>
                      <div className="text-xs text-zinc-500">
                        {p.jk === "L" ? "Laki-laki" : "Perempuan"} • {formatTanggalIndo(p.tgl_lahir)} (
                        {p.umur})
                      </div>
                      <div className="font-mono text-xs tabular-nums text-zinc-400">
                        NIK {p.no_ktp || "-"}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs tabular-nums text-zinc-700">
                        {p.no_tlp || "-"}
                      </div>
                      <div className="text-xs text-zinc-500 max-w-[240px] truncate mt-0.5">
                        {p.alamat || "-"}
                        {p.kabupaten ? `, ${p.kabupaten}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <PenjabBadge kdPj={p.kd_pj} label={p.png_jawab} />
                      {p.no_peserta && (
                        <div className="font-mono text-xs tabular-nums text-zinc-500 mt-1">
                          {p.no_peserta}
                        </div>
                      )}
                      {p.ihs_number && (
                        <div className="font-mono text-xs text-zinc-400 mt-0.5">
                          IHS {p.ihs_number}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right font-mono text-xs tabular-nums text-zinc-700">
                      {p.total_kunjungan || 0}x
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/pendaftaran?rm=${encodeURIComponent(p.no_rkm_medis)}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 px-2.5 h-8 text-xs font-medium text-white transition-colors duration-150"
                          title="Daftarkan ke poliklinik"
                        >
                          <ClipboardPlus className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>Daftar</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => openDetail(p)}
                          className="rounded-lg border border-zinc-900/12 bg-white hover:bg-zinc-50 h-8 w-8 inline-flex items-center justify-center text-zinc-600 transition-colors duration-150"
                          title="Detail & riwayat kunjungan"
                        >
                          <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPasien(p);
                            setModalMode("edit");
                          }}
                          className="rounded-lg border border-zinc-900/12 bg-white hover:bg-zinc-50 h-8 w-8 inline-flex items-center justify-center text-zinc-600 transition-colors duration-150"
                          title="Edit data pasien"
                        >
                          <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPrintPasien(p)}
                          className="rounded-lg border border-zinc-900/12 bg-white hover:bg-zinc-50 h-8 w-8 inline-flex items-center justify-center text-zinc-600 transition-colors duration-150"
                          title="Cetak kartu berobat"
                        >
                          <Printer className="h-3.5 w-3.5" strokeWidth={1.5} />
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

      {modalMode && (
        <PasienModal
          mode={modalMode}
          initialData={editingPasien}
          nextRm={nextRm}
          penjabList={penjabList}
          onClose={() => setModalMode(null)}
          onSaved={() => {
            setModalMode(null);
            loadData();
          }}
        />
      )}

      {printPasien && (
        <PrintKartuPasienModal
          pasien={printPasien}
          setting={setting}
          onClose={() => setPrintPasien(null)}
        />
      )}

      {/* Detail & Riwayat Modal */}
      {detailPasien && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4">
          <div className="bg-white rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.14)] max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-zinc-900/12">
            <div className="px-6 py-4 border-b border-zinc-900/8 bg-zinc-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <KodeMedisTag code={detailPasien.no_rkm_medis} active />
                <div>
                  <h2 className="text-base font-medium text-zinc-900">{detailPasien.nm_pasien}</h2>
                  <p className="text-xs text-zinc-500">Profil rekam medis dan riwayat kunjungan</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailPasien(null)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 transition-colors duration-150"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs bg-zinc-50 rounded-lg p-4 border border-zinc-900/8">
                <div>
                  <span className="text-zinc-500 block">NIK</span>
                  <span className="font-mono font-medium tabular-nums text-zinc-900 mt-0.5 block">
                    {detailPasien.no_ktp || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Tempat & tgl lahir</span>
                  <span className="font-medium text-zinc-900 mt-0.5 block">
                    {detailPasien.tmp_lahir || "-"}, {formatTanggalIndo(detailPasien.tgl_lahir)} (
                    {detailPasien.umur})
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Ibu kandung</span>
                  <span className="font-medium text-zinc-900 mt-0.5 block">
                    {detailPasien.nm_ibu || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Golongan darah & JK</span>
                  <span className="font-medium text-zinc-900 mt-0.5 block">
                    {detailPasien.gol_darah} • {detailPasien.jk === "L" ? "Laki-laki" : "Perempuan"}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Penjamin</span>
                  <span className="font-medium text-zinc-900 mt-0.5 block">
                    {detailPasien.png_jawab}{" "}
                    {detailPasien.no_peserta ? `(${detailPasien.no_peserta})` : ""}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block">ID IHS SATUSEHAT</span>
                  <span className="font-mono font-medium text-zinc-800 mt-0.5 block">
                    {detailPasien.ihs_number || "Belum terhubung"}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-3">
                  <span className="text-zinc-500 block">Alamat & penanggung jawab</span>
                  <span className="text-zinc-700 mt-0.5 block">
                    {detailPasien.alamat}, {detailPasien.kelurahan}, {detailPasien.kecamatan},{" "}
                    {detailPasien.kabupaten} — PJ{" "}
                    <span className="font-medium text-zinc-900">{detailPasien.namakeluarga}</span> (
                    {detailPasien.keluarga})
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-zinc-900 flex items-center gap-2 mb-3">
                  <History className="h-4 w-4 text-zinc-500" strokeWidth={1.5} />
                  <span>Riwayat kunjungan ({detailRiwayat.length})</span>
                </h3>
                {loadingDetail ? (
                  <div className="text-xs text-zinc-500 py-4">Memuat riwayat</div>
                ) : detailRiwayat.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-zinc-900/12 p-6 text-center text-xs text-zinc-500">
                    Belum memiliki riwayat kunjungan poliklinik
                  </div>
                ) : (
                  <div className="space-y-2">
                    {detailRiwayat.map((r) => (
                      <div
                        key={r.no_rawat}
                        className="rounded-lg border border-zinc-900/8 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-medium tabular-nums text-zinc-900">
                              {r.no_rawat}
                            </span>
                            <span className="text-zinc-300">•</span>
                            <span className="font-medium text-zinc-800">{r.nm_poli}</span>
                          </div>
                          <div className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                            {formatTanggalIndo(r.tgl_registrasi)} {r.jam_reg} • {r.nm_dokter} •{" "}
                            {r.png_jawab}
                          </div>
                          {r.keluhan_awal && (
                            <div className="text-xs text-zinc-600 mt-1">{r.keluhan_awal}</div>
                          )}
                        </div>
                        <StatusPeriksaBadge status={r.stts} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-zinc-900/8 bg-zinc-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  const p = detailPasien;
                  setDetailPasien(null);
                  setPrintPasien(p);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-900/12 bg-white px-3.5 h-8 text-xs font-medium text-zinc-700 hover:bg-zinc-100 transition-colors duration-150"
              >
                <CreditCard className="h-3.5 w-3.5 text-zinc-500" strokeWidth={1.5} />
                <span>Cetak kartu RM</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDetailPasien(null)}
                  className="rounded-lg border border-zinc-900/12 bg-white px-3.5 h-8 text-xs font-medium text-zinc-700 hover:bg-zinc-100 transition-colors duration-150"
                >
                  Tutup
                </button>
                <Link
                  href={`/pendaftaran?rm=${encodeURIComponent(detailPasien.no_rkm_medis)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#b8005e] hover:bg-[#9a004e] px-3.5 h-8 text-xs font-medium text-white transition-colors duration-150"
                >
                  <ClipboardPlus className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Daftarkan ke poli</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
