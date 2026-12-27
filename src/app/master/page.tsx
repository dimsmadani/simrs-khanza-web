"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Database,
  Save,
  Settings2,
  Stethoscope,
} from "lucide-react";
import type { Dokter, HospitalSetting, Penjab, Poliklinik } from "@/types/simrs";
import { formatRupiah } from "@/lib/format";

type TabId = "poli" | "dokter" | "penjab" | "setting";

function MasterContent() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get("tab");
  const validTabs: TabId[] = ["poli", "dokter", "penjab", "setting"];
  const [tab, setTab] = useState<TabId>(
    initialTabParam && validTabs.includes(initialTabParam as TabId)
      ? (initialTabParam as TabId)
      : "poli"
  );

  useEffect(() => {
    if (initialTabParam && validTabs.includes(initialTabParam as TabId)) {
      setTab(initialTabParam as TabId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTabParam]);

  const [poliklinik, setPoliklinik] = useState<Poliklinik[]>([]);
  const [dokter, setDokter] = useState<Dokter[]>([]);
  const [penjab, setPenjab] = useState<Penjab[]>([]);
  const [setting, setSetting] = useState<HospitalSetting | null>(null);
  const [message, setMessage] = useState("");

  const [poliForm, setPoliForm] = useState<Poliklinik>({
    kd_poli: "",
    nm_poli: "",
    registrasi: 40000,
    registrasilama: 30000,
    status: "1",
  });

  const [dokterForm, setDokterForm] = useState<Dokter>({
    kd_dokter: "",
    nm_dokter: "",
    jk: "L",
    nm_sps: "",
    no_ijn_praktek: "",
    kd_poli: "INT",
    no_telp: "",
    kuota_harian: 35,
    jam_praktek: "08:00 - 14:00",
    status: "1",
  });

  const [penjabForm, setPenjabForm] = useState<Penjab>({
    kd_pj: "",
    png_jawab: "",
    nama_perusahaan: "",
    alamat_asuransi: "",
    no_telp: "",
    status: "1",
  });

  const loadAll = useCallback(async () => {
    const res = await fetch("/api/master", { cache: "no-store" });
    if (!res.ok) return;
    const json = await res.json();
    setPoliklinik(json.poliklinik || []);
    setDokter(json.dokter || []);
    setPenjab(json.penjab || []);
    setSetting(json.setting || null);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const saveEntity = async (entity: string, payload: unknown, successText: string) => {
    setMessage("");
    const res = await fetch("/api/master", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity, payload }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || "Gagal menyimpan data");
      return false;
    }
    setMessage(successText);
    await loadAll();
    return true;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-zinc-900">
          Master data & pengaturan instansi
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Referensi tabel <span className="font-mono text-xs text-zinc-700">poliklinik</span>,{" "}
          <span className="font-mono text-xs text-zinc-700">dokter</span>,{" "}
          <span className="font-mono text-xs text-zinc-700">penjab</span>, dan{" "}
          <span className="font-mono text-xs text-zinc-700">setting</span>
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-900/8 pb-3">
        {[
          { id: "poli" as const, label: "Poliklinik & tarif", icon: Building2 },
          { id: "dokter" as const, label: "Dokter & jadwal", icon: Stethoscope },
          { id: "penjab" as const, label: "Cara bayar / penjamin", icon: CreditCard },
          { id: "setting" as const, label: "Profil RS & skema DB", icon: Settings2 },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setMessage("");
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 h-9 text-xs font-medium transition-colors duration-150 border ${
                active
                  ? "bg-[#b8005e] text-white border-[#9a004e]"
                  : "bg-white border-zinc-900/12 text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${active ? "text-white" : "text-zinc-500"}`}
                strokeWidth={1.5}
              />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {message && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-700/20 px-4 py-3 text-xs font-medium text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>{message}</span>
        </div>
      )}

      {/* TAB POLIKLINIK */}
      {tab === "poli" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await saveEntity(
                "poliklinik",
                poliForm,
                `Poliklinik ${poliForm.nm_poli} tersimpan`
              );
              if (ok) {
                setPoliForm({
                  kd_poli: "",
                  nm_poli: "",
                  registrasi: 40000,
                  registrasilama: 30000,
                  status: "1",
                });
              }
            }}
            className="lg:col-span-4 rounded-xl bg-white border border-zinc-900/10 p-5 space-y-4 h-fit"
          >
            <h2 className="text-sm font-medium text-zinc-900">Tambah atau ubah poliklinik</h2>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Kode poli</label>
              <input
                required
                maxLength={5}
                placeholder="SAR"
                value={poliForm.kd_poli}
                onChange={(e) => setPoliForm({ ...poliForm, kd_poli: e.target.value.toUpperCase() })}
                className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs uppercase focus:border-[#b8005e] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Nama poliklinik</label>
              <input
                required
                placeholder="Poli Saraf"
                value={poliForm.nm_poli}
                onChange={(e) => setPoliForm({ ...poliForm, nm_poli: e.target.value })}
                className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Tarif baru (Rp)</label>
                <input
                  type="number"
                  min={0}
                  value={poliForm.registrasi}
                  onChange={(e) => setPoliForm({ ...poliForm, registrasi: Number(e.target.value) })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs tabular-nums focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Tarif lama (Rp)</label>
                <input
                  type="number"
                  min={0}
                  value={poliForm.registrasilama}
                  onChange={(e) =>
                    setPoliForm({ ...poliForm, registrasilama: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs tabular-nums focus:border-[#b8005e] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 h-9 text-xs font-medium text-white transition-colors duration-150"
            >
              <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Simpan poliklinik</span>
            </button>
          </form>

          <div className="lg:col-span-8 rounded-xl bg-white border border-zinc-900/10 overflow-hidden">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-900/8 text-xs font-medium text-zinc-500">
                  <th className="px-4 py-3 font-medium">Kode</th>
                  <th className="px-4 py-3 font-medium">Nama poliklinik</th>
                  <th className="px-4 py-3 font-medium text-right">Tarif baru</th>
                  <th className="px-4 py-3 font-medium text-right">Tarif lama</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/6">
                {poliklinik.map((p) => (
                  <tr key={p.kd_poli} className="hover:bg-zinc-50/80 transition-colors duration-150">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-zinc-800">
                      {p.kd_poli}
                    </td>
                    <td className="px-4 py-3 font-medium text-zinc-900">{p.nm_poli}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-right text-zinc-700">
                      {formatRupiah(p.registrasi)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-right text-zinc-700">
                      {formatRupiah(p.registrasilama)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setPoliForm(p)}
                        className="text-xs font-medium text-[#b8005e] hover:underline"
                      >
                        Ubah
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB DOKTER */}
      {tab === "dokter" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await saveEntity(
                "dokter",
                dokterForm,
                `Data dokter ${dokterForm.nm_dokter} tersimpan`
              );
              if (ok) {
                setDokterForm({
                  kd_dokter: "",
                  nm_dokter: "",
                  jk: "L",
                  nm_sps: "",
                  no_ijn_praktek: "",
                  kd_poli: poliklinik[0]?.kd_poli || "INT",
                  no_telp: "",
                  kuota_harian: 35,
                  jam_praktek: "08:00 - 14:00",
                  status: "1",
                });
              }
            }}
            className="lg:col-span-4 rounded-xl bg-white border border-zinc-900/10 p-5 space-y-4 h-fit"
          >
            <h2 className="text-sm font-medium text-zinc-900">Tambah atau ubah dokter</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Kode dokter</label>
                <input
                  required
                  placeholder="D0010"
                  value={dokterForm.kd_dokter}
                  onChange={(e) =>
                    setDokterForm({ ...dokterForm, kd_dokter: e.target.value.toUpperCase() })
                  }
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs uppercase focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Poliklinik</label>
                <select
                  value={dokterForm.kd_poli}
                  onChange={(e) => setDokterForm({ ...dokterForm, kd_poli: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 bg-white px-2.5 h-9 text-xs"
                >
                  {poliklinik.map((p) => (
                    <option key={p.kd_poli} value={p.kd_poli}>{p.nm_poli}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Nama dokter & gelar</label>
              <input
                required
                placeholder="dr. Maya Sari, Sp.N"
                value={dokterForm.nm_dokter}
                onChange={(e) => setDokterForm({ ...dokterForm, nm_dokter: e.target.value })}
                className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Spesialisasi</label>
              <input
                placeholder="Spesialis Neurologi"
                value={dokterForm.nm_sps}
                onChange={(e) => setDokterForm({ ...dokterForm, nm_sps: e.target.value })}
                className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Jam praktek</label>
                <input
                  value={dokterForm.jam_praktek}
                  onChange={(e) => setDokterForm({ ...dokterForm, jam_praktek: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Kuota harian</label>
                <input
                  type="number"
                  min={1}
                  value={dokterForm.kuota_harian}
                  onChange={(e) =>
                    setDokterForm({ ...dokterForm, kuota_harian: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs tabular-nums focus:border-[#b8005e] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 h-9 text-xs font-medium text-white transition-colors duration-150"
            >
              <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Simpan dokter</span>
            </button>
          </form>

          <div className="lg:col-span-8 rounded-xl bg-white border border-zinc-900/10 overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-900/8 text-xs font-medium text-zinc-500">
                  <th className="px-4 py-3 font-medium">Kode</th>
                  <th className="px-4 py-3 font-medium">Nama dokter</th>
                  <th className="px-4 py-3 font-medium">Poliklinik</th>
                  <th className="px-4 py-3 font-medium">Jadwal & kuota</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/6">
                {dokter.map((d) => (
                  <tr key={d.kd_dokter} className="hover:bg-zinc-50/80 transition-colors duration-150">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-zinc-800">
                      {d.kd_dokter}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-zinc-900">{d.nm_dokter}</div>
                      <div className="text-xs text-zinc-500">{d.nm_sps}</div>
                    </td>
                    <td className="px-4 py-3 text-zinc-700">{d.nm_poli}</td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs tabular-nums text-zinc-800">{d.jam_praktek}</div>
                      <div className="text-xs text-zinc-500 tabular-nums">Kuota {d.kuota_harian}</div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDokterForm(d)}
                        className="text-xs font-medium text-[#b8005e] hover:underline"
                      >
                        Ubah
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB PENJAB */}
      {tab === "penjab" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await saveEntity(
                "penjab",
                penjabForm,
                `Penjamin ${penjabForm.png_jawab} tersimpan`
              );
              if (ok) {
                setPenjabForm({
                  kd_pj: "",
                  png_jawab: "",
                  nama_perusahaan: "",
                  alamat_asuransi: "",
                  no_telp: "",
                  status: "1",
                });
              }
            }}
            className="lg:col-span-4 rounded-xl bg-white border border-zinc-900/10 p-5 space-y-4 h-fit"
          >
            <h2 className="text-sm font-medium text-zinc-900">Tambah atau ubah cara bayar</h2>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Kode penjamin</label>
              <input
                required
                maxLength={3}
                placeholder="A03"
                value={penjabForm.kd_pj}
                onChange={(e) => setPenjabForm({ ...penjabForm, kd_pj: e.target.value.toUpperCase() })}
                className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs uppercase focus:border-[#b8005e] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Nama penjamin</label>
              <input
                required
                placeholder="Asuransi Allianz"
                value={penjabForm.png_jawab}
                onChange={(e) => setPenjabForm({ ...penjabForm, png_jawab: e.target.value })}
                className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Nama perusahaan</label>
              <input
                value={penjabForm.nama_perusahaan}
                onChange={(e) => setPenjabForm({ ...penjabForm, nama_perusahaan: e.target.value })}
                className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 h-9 text-xs font-medium text-white transition-colors duration-150"
            >
              <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Simpan penjamin</span>
            </button>
          </form>

          <div className="lg:col-span-8 rounded-xl bg-white border border-zinc-900/10 overflow-hidden">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-900/8 text-xs font-medium text-zinc-500">
                  <th className="px-4 py-3 font-medium">Kode</th>
                  <th className="px-4 py-3 font-medium">Penjamin / cara bayar</th>
                  <th className="px-4 py-3 font-medium">Perusahaan</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/6">
                {penjab.map((pj) => (
                  <tr key={pj.kd_pj} className="hover:bg-zinc-50/80 transition-colors duration-150">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-zinc-800">
                      {pj.kd_pj}
                    </td>
                    <td className="px-4 py-3 font-medium text-zinc-900">{pj.png_jawab}</td>
                    <td className="px-4 py-3 text-zinc-600">{pj.nama_perusahaan || "-"}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setPenjabForm(pj)}
                        className="text-xs font-medium text-[#b8005e] hover:underline"
                      >
                        Ubah
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB SETTING RS */}
      {tab === "setting" && !setting && (
        <div className="rounded-xl bg-white border border-zinc-900/10 p-8 text-center text-xs text-zinc-500">
          Memuat profil instansi rumah sakit
        </div>
      )}
      {tab === "setting" && setting && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveEntity("setting", setting, "Profil instansi rumah sakit diperbarui");
            }}
            className="lg:col-span-7 rounded-xl bg-white border border-zinc-900/10 p-6 space-y-4"
          >
            <h2 className="text-sm font-medium text-zinc-900">
              Profil instansi rumah sakit (<span className="font-mono text-xs text-zinc-600">setting</span>)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">Nama rumah sakit / klinik</label>
                <input
                  value={setting.nama_instansi}
                  onChange={(e) => setSetting({ ...setting, nama_instansi: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">Alamat lengkap</label>
                <input
                  value={setting.alamat_instansi}
                  onChange={(e) => setSetting({ ...setting, alamat_instansi: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Kabupaten / kota</label>
                <input
                  value={setting.kabupaten}
                  onChange={(e) => setSetting({ ...setting, kabupaten: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Provinsi</label>
                <input
                  value={setting.propinsi}
                  onChange={(e) => setSetting({ ...setting, propinsi: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Telepon / kontak</label>
                <input
                  value={setting.kontak}
                  onChange={(e) => setSetting({ ...setting, kontak: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Email</label>
                <input
                  value={setting.email}
                  onChange={(e) => setSetting({ ...setting, email: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Kode RS (Kemenkes)</label>
                <input
                  value={setting.kode_ppk}
                  onChange={(e) => setSetting({ ...setting, kode_ppk: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Kode PPK BPJS</label>
                <input
                  value={setting.kode_ppk_bpjs}
                  onChange={(e) => setSetting({ ...setting, kode_ppk_bpjs: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">Motto & teks display TV</label>
                <input
                  value={setting.motto}
                  onChange={(e) => setSetting({ ...setting, motto: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#b8005e] hover:bg-[#9a004e] px-4 h-9 text-xs font-medium text-white transition-colors duration-150"
            >
              <Save className="h-4 w-4" strokeWidth={1.5} />
              <span>Simpan profil rumah sakit</span>
            </button>
          </form>

          <div className="lg:col-span-5 rounded-xl bg-[#161618] border border-zinc-900 text-zinc-200 p-6 space-y-4">
            <div className="flex items-center gap-2 text-zinc-100 font-medium text-sm">
              <Database className="h-4 w-4 text-zinc-400" strokeWidth={1.5} />
              <span>Skema database selaras SIMRS Khanza</span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Berjalan di SQLite lokal (<code className="font-mono text-zinc-200">data/simrs_khanza.db</code>)
              dengan struktur tabel selaras database <code className="font-mono text-zinc-200">sik</code> SIMRS Khanza.
            </p>
            <ul className="space-y-1.5 text-xs text-zinc-300 font-mono">
              <li>pasien (no_rkm_medis, no_ktp, nm_ibu, no_peserta, ihs_number)</li>
              <li>set_no_rkm_medis (counter 6 digit RM)</li>
              <li>reg_periksa (no_rawat YYYY/MM/DD/000001, no_reg, stts_daftar)</li>
              <li>antripoli (kode_antrean, status_panggil)</li>
              <li>poliklinik, dokter, penjab, setting</li>
            </ul>
            <div className="rounded-lg bg-[#232326] border border-white/10 p-3.5 text-xs text-zinc-300">
              Skrip migrasi MySQL/MariaDB tersedia di{" "}
              <code className="font-mono text-white">database/schema_mysql.sql</code>.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MasterPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-zinc-500">
          Memuat master referensi SIMRS
        </div>
      }
    >
      <MasterContent />
    </Suspense>
  );
}
