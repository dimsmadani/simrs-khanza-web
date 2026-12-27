"use client";

import React, { useMemo, useState } from "react";
import { Loader2, Save, UserPlus, X } from "lucide-react";
import type { Pasien, Penjab } from "@/types/simrs";
import { calculateAgeDetails } from "@/lib/format";

interface PasienModalProps {
  mode: "create" | "edit";
  initialData?: Pasien | null;
  nextRm?: string;
  penjabList: Penjab[];
  onClose: () => void;
  onSaved: (pasien: Pasien) => void;
}

export function PasienModal({
  mode,
  initialData,
  nextRm,
  penjabList,
  onClose,
  onSaved,
}: PasienModalProps) {
  const [form, setForm] = useState({
    no_rkm_medis: initialData?.no_rkm_medis || nextRm || "",
    nm_pasien: initialData?.nm_pasien || "",
    no_ktp: initialData?.no_ktp || "",
    jk: (initialData?.jk || "L") as "L" | "P",
    tmp_lahir: initialData?.tmp_lahir || "",
    tgl_lahir: initialData?.tgl_lahir || "1995-01-01",
    nm_ibu: initialData?.nm_ibu || "",
    gol_darah: (initialData?.gol_darah || "-") as Pasien["gol_darah"],
    agama: (initialData?.agama || "ISLAM") as Pasien["agama"],
    stts_nikah: (initialData?.stts_nikah || "BELUM MENIKAH") as Pasien["stts_nikah"],
    pnd: initialData?.pnd || "SMA",
    pekerjaan: initialData?.pekerjaan || "",
    no_tlp: initialData?.no_tlp || "",
    email: initialData?.email || "",
    alamat: initialData?.alamat || "",
    kelurahan: initialData?.kelurahan || "",
    kecamatan: initialData?.kecamatan || "Sangkapura",
    kabupaten: initialData?.kabupaten || "Kab. Gresik",
    kd_pj: initialData?.kd_pj || penjabList[0]?.kd_pj || "UMU",
    no_peserta: initialData?.no_peserta || "",
    ihs_number: initialData?.ihs_number || "",
    keluarga: (initialData?.keluarga || "DIRI SENDIRI") as Pasien["keluarga"],
    namakeluarga: initialData?.namakeluarga || "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const umurPreview = useMemo(
    () => (form.tgl_lahir ? calculateAgeDetails(form.tgl_lahir).umurText : "-"),
    [form.tgl_lahir]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const url = mode === "create" ? "/api/pasien" : `/api/pasien/${form.no_rkm_medis}`;
      const method = mode === "create" ? "POST" : "PATCH";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan data pasien");
        setSaving(false);
        return;
      }
      onSaved(json.data);
    } catch {
      setError("Terjadi kesalahan koneksi ke server");
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.14)] max-w-3xl w-full border border-zinc-900/12 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-900/8 bg-zinc-50">
          <div className="flex items-center gap-3">
            <UserPlus className="h-4 w-4 text-zinc-600" strokeWidth={1.5} />
            <div>
              <h2 className="text-base font-medium text-zinc-900">
                {mode === "create"
                  ? "Tambah pasien baru (No. RM)"
                  : `Edit data pasien — RM ${form.no_rkm_medis}`}
              </h2>
              <p className="text-xs text-zinc-500">
                Struktur field selaras tabel <span className="font-mono text-zinc-700">pasien</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 transition-colors duration-150"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-700/20 px-4 py-3 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <div>
            <h3 className="text-sm font-medium text-zinc-900 mb-3">Identitas utama pasien</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  No. rekam medis
                </label>
                <input
                  type="text"
                  value={form.no_rkm_medis}
                  readOnly={mode === "edit"}
                  onChange={(e) => setForm({ ...form, no_rkm_medis: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 bg-zinc-50 px-3 h-9 font-mono text-sm font-medium tabular-nums text-zinc-900 focus:border-[#b8005e] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Nama lengkap pasien
                </label>
                <input
                  type="text"
                  required
                  placeholder="BUDI SANTOSO"
                  value={form.nm_pasien}
                  onChange={(e) => setForm({ ...form, nm_pasien: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm uppercase focus:border-[#b8005e] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">NIK (16 digit)</label>
                <input
                  type="text"
                  maxLength={16}
                  placeholder="317407..."
                  value={form.no_ktp}
                  onChange={(e) => setForm({ ...form, no_ktp: e.target.value.replace(/\D/g, "") })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs tabular-nums focus:border-[#b8005e] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Jenis kelamin</label>
                <select
                  value={form.jk}
                  onChange={(e) => setForm({ ...form, jk: e.target.value as "L" | "P" })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm bg-white focus:border-[#b8005e] focus:outline-none"
                >
                  <option value="L">Laki-laki (L)</option>
                  <option value="P">Perempuan (P)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Golongan darah</label>
                <select
                  value={form.gol_darah}
                  onChange={(e) => setForm({ ...form, gol_darah: e.target.value as Pasien["gol_darah"] })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm bg-white focus:border-[#b8005e] focus:outline-none"
                >
                  <option value="-">Tidak diketahui (-)</option>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="AB">AB</option>
                  <option value="O">O</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Tempat lahir</label>
                <input
                  type="text"
                  placeholder="Jakarta"
                  value={form.tmp_lahir}
                  onChange={(e) => setForm({ ...form, tmp_lahir: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Tanggal lahir</label>
                <input
                  type="date"
                  required
                  value={form.tgl_lahir}
                  onChange={(e) => setForm({ ...form, tgl_lahir: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs tabular-nums focus:border-[#b8005e] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Umur</label>
                <div className="rounded-lg border border-zinc-900/8 bg-zinc-50 px-3 h-9 flex items-center font-mono text-xs tabular-nums text-zinc-600">
                  {umurPreview}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Nama ibu kandung</label>
                <input
                  type="text"
                  placeholder="Nama ibu kandung"
                  value={form.nm_ibu}
                  onChange={(e) => setForm({ ...form, nm_ibu: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm uppercase focus:border-[#b8005e] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Agama</label>
                <select
                  value={form.agama}
                  onChange={(e) => setForm({ ...form, agama: e.target.value as Pasien["agama"] })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm bg-white focus:border-[#b8005e] focus:outline-none"
                >
                  {["ISLAM", "KRISTEN", "KATOLIK", "HINDU", "BUDDHA", "KONGHUCU", "LAINNYA"].map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Status nikah</label>
                <select
                  value={form.stts_nikah}
                  onChange={(e) => setForm({ ...form, stts_nikah: e.target.value as Pasien["stts_nikah"] })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm bg-white focus:border-[#b8005e] focus:outline-none"
                >
                  {["BELUM MENIKAH", "MENIKAH", "JANDA", "DUDA"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Pendidikan</label>
                <select
                  value={form.pnd}
                  onChange={(e) => setForm({ ...form, pnd: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm bg-white focus:border-[#b8005e] focus:outline-none"
                >
                  {["TS", "TK", "SD", "SMP", "SMA", "D1", "D3", "S1", "S2", "S3"].map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">Pekerjaan</label>
                <input
                  type="text"
                  placeholder="Karyawan swasta"
                  value={form.pekerjaan}
                  onChange={(e) => setForm({ ...form, pekerjaan: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-900/8 pt-5">
            <h3 className="text-sm font-medium text-zinc-900 mb-3">Alamat & kontak</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">No. telepon / WA</label>
                <input
                  type="text"
                  placeholder="0812..."
                  value={form.no_tlp}
                  onChange={(e) => setForm({ ...form, no_tlp: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs tabular-nums focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">Alamat lengkap</label>
                <input
                  type="text"
                  placeholder="Jalan, nomor, RT/RW"
                  value={form.alamat}
                  onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Kelurahan / desa</label>
                <input
                  type="text"
                  value={form.kelurahan}
                  onChange={(e) => setForm({ ...form, kelurahan: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Kecamatan</label>
                <input
                  type="text"
                  value={form.kecamatan}
                  onChange={(e) => setForm({ ...form, kecamatan: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Kabupaten / kota</label>
                <input
                  type="text"
                  value={form.kabupaten}
                  onChange={(e) => setForm({ ...form, kabupaten: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm focus:border-[#b8005e] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-900/8 pt-5">
            <h3 className="text-sm font-medium text-zinc-900 mb-3">
              Penjamin, BPJS / SATUSEHAT & penanggung jawab
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Cara bayar / penjamin</label>
                <select
                  value={form.kd_pj}
                  onChange={(e) => setForm({ ...form, kd_pj: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm bg-white focus:border-[#b8005e] focus:outline-none"
                >
                  {penjabList.map((pj) => (
                    <option key={pj.kd_pj} value={pj.kd_pj}>
                      {pj.png_jawab} ({pj.kd_pj})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">No. kartu BPJS / peserta</label>
                <input
                  type="text"
                  placeholder="00014588..."
                  value={form.no_peserta}
                  onChange={(e) => setForm({ ...form, no_peserta: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs tabular-nums focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">IHS number (SATUSEHAT)</label>
                <input
                  type="text"
                  placeholder="Opsional"
                  value={form.ihs_number}
                  onChange={(e) => setForm({ ...form, ihs_number: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 font-mono text-xs focus:border-[#b8005e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Hubungan PJ</label>
                <select
                  value={form.keluarga}
                  onChange={(e) => setForm({ ...form, keluarga: e.target.value as Pasien["keluarga"] })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm bg-white focus:border-[#b8005e] focus:outline-none"
                >
                  {["DIRI SENDIRI", "SUAMI", "ISTRI", "AYAH", "IBU", "SAUDARA"].map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">Nama penanggung jawab</label>
                <input
                  type="text"
                  placeholder="Kosongkan jika sama dengan pasien"
                  value={form.namakeluarga}
                  onChange={(e) => setForm({ ...form, namakeluarga: e.target.value })}
                  className="w-full rounded-lg border border-zinc-900/15 px-3 h-9 text-sm uppercase focus:border-[#b8005e] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-zinc-900/8">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-900/12 bg-white px-4 h-9 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors duration-150"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#b8005e] hover:bg-[#9a004e] px-5 h-9 text-xs font-medium text-white disabled:opacity-50 transition-colors duration-150"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
              ) : (
                <Save className="h-4 w-4" strokeWidth={1.5} />
              )}
              <span>{mode === "create" ? "Simpan pasien baru" : "Simpan perubahan"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
