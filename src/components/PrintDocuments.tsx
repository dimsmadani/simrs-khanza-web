"use client";

import React from "react";
import { Printer, Stethoscope, X } from "lucide-react";
import type { HospitalSetting, Pasien, RegPeriksa } from "@/types/simrs";
import { formatRupiah, formatTanggalIndo } from "@/lib/format";

function SimpleBarcode({ value }: { value: string }) {
  const digits = value.replace(/[^0-9A-Z]/gi, "") || "000001";
  const bars: number[] = [];
  for (let i = 0; i < digits.length; i++) {
    const code = digits.charCodeAt(i);
    bars.push((code % 3) + 1, 1, ((code >> 1) % 2) + 1, 1, ((code >> 2) % 3) + 1, 2);
  }
  let x = 4;
  return (
    <svg
      viewBox={`0 0 ${Math.max(160, bars.reduce((a, b) => a + b * 2, 8))} 36`}
      className="h-9 w-full max-w-[210px]"
    >
      {bars.map((w, idx) => {
        const curX = x;
        x += w * 2;
        if (idx % 2 === 1) return null;
        return <rect key={idx} x={curX} y={2} width={w * 2} height={32} fill="#18181b" />;
      })}
    </svg>
  );
}

export function PrintKartuPasienModal({
  pasien,
  setting,
  onClose,
}: {
  pasien: Pasien;
  setting?: HospitalSetting | null;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/55 p-4">
      <div className="bg-white rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.16)] max-w-lg w-full overflow-hidden border border-zinc-900/12">
        <div className="no-print flex items-center justify-between px-5 py-3.5 border-b border-zinc-900/8 bg-zinc-50">
          <div>
            <h3 className="text-sm font-medium text-zinc-900">Cetak kartu berobat (No. RM)</h3>
            <p className="text-xs text-zinc-500">Kartu identitas rekam medis pasien</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 transition-colors duration-150"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-6 flex justify-center bg-zinc-100/80">
          <div
            id="simrs-print-area"
            className="w-full max-w-[420px] rounded-xl overflow-hidden bg-white border border-zinc-900/15 shadow-sm"
          >
            <div className="bg-[#b8005e] px-5 py-3.5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <Stethoscope className="h-4 w-4 text-white" strokeWidth={1.75} />
                </div>
                <div>
                  <div className="text-sm font-medium leading-tight">
                    {setting?.nama_instansi || "RSU Madani"}
                  </div>
                  <div className="text-xs text-white/80">
                    {setting?.alamat_instansi || "Kec. Sangkapura, Pulau Bawean"}
                  </div>
                </div>
              </div>
              <span className="text-xs font-medium bg-white/15 px-2 py-0.5 rounded-[5px]">
                Kartu pasien
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-zinc-500">No. rekam medis</div>
                  <div className="font-mono text-2xl font-medium tracking-wide tabular-nums text-zinc-900 mt-0.5">
                    {pasien.no_rkm_medis}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-zinc-500">Penjamin</div>
                  <div className="text-xs font-medium text-zinc-900 mt-0.5">
                    {pasien.png_jawab || pasien.kd_pj}
                  </div>
                  {pasien.no_peserta && (
                    <div className="font-mono text-xs tabular-nums text-zinc-500">
                      {pasien.no_peserta}
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-dashed border-zinc-300 pt-3 grid grid-cols-2 gap-y-2.5 text-xs">
                <div className="col-span-2">
                  <span className="text-zinc-500 block">Nama lengkap</span>
                  <span className="font-medium text-sm text-zinc-900">{pasien.nm_pasien}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Tanggal lahir & JK</span>
                  <span className="font-normal text-zinc-800">
                    {formatTanggalIndo(pasien.tgl_lahir)} ({pasien.jk === "L" ? "Laki-laki" : "Perempuan"})
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block">NIK</span>
                  <span className="font-mono tabular-nums text-zinc-800">
                    {pasien.no_ktp || "-"}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-zinc-500 block">Alamat</span>
                  <span className="text-zinc-700">{pasien.alamat || "-"}</span>
                </div>
              </div>

              <div className="border-t border-zinc-200 pt-3 flex items-center justify-between gap-3">
                <SimpleBarcode value={pasien.no_rkm_medis} />
                <div className="text-right text-xs text-zinc-400 leading-tight">
                  <div>Harap dibawa</div>
                  <div>saat berobat</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="no-print flex items-center justify-end gap-2 px-5 py-3.5 border-t border-zinc-900/8 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-900/12 px-4 h-9 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors duration-150"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#b8005e] hover:bg-[#9a004e] px-4 h-9 text-xs font-medium text-white transition-colors duration-150"
          >
            <Printer className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Cetak kartu</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function PrintBuktiRegistrasiModal({
  reg,
  setting,
  onClose,
}: {
  reg: RegPeriksa;
  setting?: HospitalSetting | null;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/55 p-4">
      <div className="bg-white rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.16)] max-w-md w-full overflow-hidden border border-zinc-900/12">
        <div className="no-print flex items-center justify-between px-5 py-3.5 border-b border-zinc-900/8 bg-zinc-50">
          <div>
            <h3 className="text-sm font-medium text-zinc-900">Bukti registrasi & struk antrean</h3>
            <p className="text-xs text-zinc-500">Siap dicetak untuk pasien atau loket poli</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 transition-colors duration-150"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-6 flex justify-center bg-zinc-100/80">
          <div
            id="simrs-print-area"
            className="w-full max-w-[340px] bg-white border border-zinc-900/15 rounded-xl p-5 shadow-sm text-zinc-900"
          >
            <div className="text-center border-b border-dashed border-zinc-300 pb-3">
              <div className="font-medium text-sm">
                {setting?.nama_instansi || "RSU Madani"}
              </div>
              <div className="text-xs text-zinc-500 mt-0.5">
                {setting?.alamat_instansi || "Kec. Sangkapura, Pulau Bawean"}
              </div>
              <div className="font-mono text-xs text-zinc-500">
                {setting?.kontak || "(021) 720-8899"}
              </div>
            </div>

            <div className="py-4 text-center border-b border-dashed border-zinc-300">
              <div className="text-xs text-zinc-500">Nomor antrean poli</div>
              <div className="font-mono text-4xl font-medium tracking-tight tabular-nums text-zinc-900 mt-1">
                {reg.kode_antrean || `${reg.kd_poli}-${reg.no_reg}`}
              </div>
              <div className="text-sm font-medium text-zinc-900 mt-1.5">{reg.nm_poli}</div>
              <div className="text-xs text-zinc-500">{reg.nm_dokter}</div>
            </div>

            <div className="py-3 space-y-1.5 text-xs border-b border-dashed border-zinc-300">
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">No. rawat</span>
                <span className="font-mono font-medium tabular-nums">{reg.no_rawat}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Tanggal / jam</span>
                <span className="font-mono tabular-nums">
                  {formatTanggalIndo(reg.tgl_registrasi)} {reg.jam_reg}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">No. RM</span>
                <span className="font-mono font-medium tabular-nums">{reg.no_rkm_medis}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Nama pasien</span>
                <span className="font-medium text-right">{reg.nm_pasien}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Status daftar</span>
                <span className="tabular-nums">
                  Pasien {reg.stts_daftar} ({reg.umurdaftar} {reg.sttsumur})
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Penjamin</span>
                <span className="font-medium">{reg.png_jawab}</span>
              </div>
              {reg.no_sep && (
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500">No. SEP</span>
                  <span className="font-mono font-medium tabular-nums">{reg.no_sep}</span>
                </div>
              )}
              <div className="flex justify-between gap-2 pt-1.5 border-t border-zinc-100">
                <span className="text-zinc-600 font-medium">Biaya registrasi</span>
                <span className="font-mono font-medium tabular-nums">
                  {formatRupiah(reg.biaya_reg)}
                </span>
              </div>
            </div>

            <div className="pt-3 flex flex-col items-center gap-2">
              <SimpleBarcode value={reg.no_rawat} />
              <div className="text-xs text-zinc-400 text-center">
                Silakan menunggu panggilan di ruang tunggu {reg.nm_poli}
              </div>
            </div>
          </div>
        </div>

        <div className="no-print flex items-center justify-end gap-2 px-5 py-3.5 border-t border-zinc-900/8 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-900/12 px-4 h-9 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors duration-150"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#b8005e] hover:bg-[#9a004e] px-4 h-9 text-xs font-medium text-white transition-colors duration-150"
          >
            <Printer className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Cetak struk</span>
          </button>
        </div>
      </div>
    </div>
  );
}
