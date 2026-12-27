export interface HospitalSetting {
  id: number;
  nama_instansi: string;
  alamat_instansi: string;
  kabupaten: string;
  propinsi: string;
  kontak: string;
  email: string;
  kode_ppk: string;
  kode_ppk_bpjs: string;
  motto: string;
}

export interface Penjab {
  kd_pj: string;
  png_jawab: string;
  nama_perusahaan: string;
  alamat_asuransi: string;
  no_telp: string;
  status: "1" | "0";
}

export interface Poliklinik {
  kd_poli: string;
  nm_poli: string;
  registrasi: number;
  registrasilama: number;
  status: "1" | "0";
}

export interface Dokter {
  kd_dokter: string;
  nm_dokter: string;
  jk: "L" | "P";
  nm_sps: string;
  no_ijn_praktek: string;
  kd_poli: string;
  nm_poli?: string;
  no_telp: string;
  kuota_harian: number;
  jam_praktek: string;
  status: "1" | "0";
}

export interface Pasien {
  no_rkm_medis: string;
  nm_pasien: string;
  no_ktp: string;
  jk: "L" | "P";
  tmp_lahir: string;
  tgl_lahir: string;
  nm_ibu: string;
  alamat: string;
  kelurahan: string;
  kecamatan: string;
  kabupaten: string;
  gol_darah: "A" | "B" | "AB" | "O" | "-";
  pekerjaan: string;
  stts_nikah: "BELUM MENIKAH" | "MENIKAH" | "JANDA" | "DUDA";
  agama: "ISLAM" | "KRISTEN" | "KATOLIK" | "HINDU" | "BUDDHA" | "KONGHUCU" | "LAINNYA";
  tgl_daftar: string;
  no_tlp: string;
  umur: string;
  pnd: string;
  keluarga: "AYAH" | "IBU" | "ISTRI" | "SUAMI" | "SAUDARA" | "DIRI SENDIRI";
  namakeluarga: string;
  kd_pj: string;
  png_jawab?: string;
  no_peserta: string;
  email: string;
  ihs_number: string;
  total_kunjungan?: number;
}

export type StatusPeriksa =
  | "Belum"
  | "Berkas Diterima"
  | "Sudah"
  | "Batal"
  | "Dirujuk"
  | "Dirawat";

export type StatusPanggil =
  | "Menunggu"
  | "Dipanggil"
  | "Dilayani"
  | "Selesai"
  | "Lewati"
  | "Batal";

export interface RegPeriksa {
  no_reg: string;
  no_rawat: string;
  tgl_registrasi: string;
  jam_reg: string;
  kd_dokter: string;
  nm_dokter?: string;
  no_rkm_medis: string;
  nm_pasien?: string;
  jk?: "L" | "P";
  tgl_lahir?: string;
  no_ktp?: string;
  no_tlp?: string;
  no_peserta?: string;
  kd_poli: string;
  nm_poli?: string;
  p_jawab: string;
  almt_pj: string;
  hubunganpj: string;
  biaya_reg: number;
  stts: StatusPeriksa;
  stts_daftar: "Baru" | "Lama";
  status_lanjut: "Ralan" | "Ranap";
  kd_pj: string;
  png_jawab?: string;
  umurdaftar: number;
  sttsumur: "Th" | "Bl" | "Hr";
  status_bayar: "Belum Bayar" | "Sudah Bayar";
  status_poli: "Baru" | "Lama";
  keluhan_awal: string;
  no_sep: string;
  kode_antrean?: string;
  status_panggil?: StatusPanggil;
  dipanggil_pada?: string | null;
}

export interface AntreanItem {
  id: number;
  no_rawat: string;
  kd_poli: string;
  nm_poli: string;
  kd_dokter: string;
  nm_dokter: string;
  no_rkm_medis: string;
  nm_pasien: string;
  jk: "L" | "P";
  kd_pj: string;
  png_jawab: string;
  no_reg: string;
  kode_antrean: string;
  status_panggil: StatusPanggil;
  stts_daftar: "Baru" | "Lama";
  tgl_registrasi: string;
  jam_reg: string;
  dipanggil_pada: string | null;
  selesai_pada: string | null;
  loket: string;
  keluhan_awal: string;
}

export interface DashboardSummary {
  tanggal: string;
  total_pasien_rm: number;
  kunjungan_hari_ini: number;
  pasien_baru_hari_ini: number;
  pasien_lama_hari_ini: number;
  menunggu_antrean: number;
  sedang_dilayani: number;
  selesai_hari_ini: number;
  batal_hari_ini: number;
  estimasi_biaya_reg: number;
  per_poli: Array<{
    kd_poli: string;
    nm_poli: string;
    total: number;
    menunggu: number;
    selesai: number;
  }>;
  per_penjab: Array<{
    kd_pj: string;
    png_jawab: string;
    total: number;
  }>;
  antrean_aktif: AntreanItem[];
  registrasi_terbaru: RegPeriksa[];
}
