import fs from "node:fs";
import path from "node:path";
import {
  calculateAgeDetails,
  formatNoRM,
  generateSimulatedSEP,
  getCurrentTimeISO,
  getTodayISO,
} from "@/lib/format";
import type {
  AntreanItem,
  DashboardSummary,
  Dokter,
  HospitalSetting,
  Pasien,
  Penjab,
  Poliklinik,
  RegPeriksa,
  StatusPanggil,
  StatusPeriksa,
} from "@/types/simrs";

interface SqliteStatement {
  all: (...params: unknown[]) => Record<string, unknown>[];
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  run: (...params: unknown[]) => { changes: number | bigint; lastInsertRowid: number | bigint };
}

interface SqliteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
}

declare global {
  // eslint-disable-next-line no-var
  var __simrsKhanzaDb: SqliteDatabase | undefined;
}

function loadNodeSqlite(): { DatabaseSync: new (dbPath: string) => SqliteDatabase } {
  const proc = process as NodeJS.Process & {
    getBuiltinModule?: (id: string) => unknown;
  };
  if (typeof proc.getBuiltinModule === "function") {
    const mod = proc.getBuiltinModule("node:sqlite") as
      | { DatabaseSync: new (dbPath: string) => SqliteDatabase }
      | undefined;
    if (mod?.DatabaseSync) {
      return mod;
    }
  }
  throw new Error("Modul bawaan Node.js 'node:sqlite' tidak tersedia. Pastikan menggunakan Node.js v22.5+.");
}

function getDbFilePath(): string {
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, "simrs_khanza.db");
}

function initSchema(db: SqliteDatabase): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS setting (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      nama_instansi TEXT NOT NULL,
      alamat_instansi TEXT NOT NULL,
      kabupaten TEXT NOT NULL,
      propinsi TEXT NOT NULL,
      kontak TEXT NOT NULL,
      email TEXT NOT NULL,
      kode_ppk TEXT NOT NULL,
      kode_ppk_bpjs TEXT NOT NULL,
      motto TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS set_no_rkm_medis (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      no_rkm_medis TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS penjab (
      kd_pj TEXT PRIMARY KEY,
      png_jawab TEXT NOT NULL,
      nama_perusahaan TEXT DEFAULT '',
      alamat_asuransi TEXT DEFAULT '',
      no_telp TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT '1'
    );

    CREATE TABLE IF NOT EXISTS poliklinik (
      kd_poli TEXT PRIMARY KEY,
      nm_poli TEXT NOT NULL,
      registrasi REAL NOT NULL DEFAULT 0,
      registrasilama REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT '1'
    );

    CREATE TABLE IF NOT EXISTS dokter (
      kd_dokter TEXT PRIMARY KEY,
      nm_dokter TEXT NOT NULL,
      jk TEXT NOT NULL DEFAULT 'L',
      nm_sps TEXT DEFAULT '',
      no_ijn_praktek TEXT DEFAULT '',
      kd_poli TEXT NOT NULL,
      no_telp TEXT DEFAULT '',
      kuota_harian INTEGER NOT NULL DEFAULT 40,
      jam_praktek TEXT DEFAULT '08:00 - 14:00',
      status TEXT NOT NULL DEFAULT '1',
      FOREIGN KEY (kd_poli) REFERENCES poliklinik(kd_poli)
    );

    CREATE TABLE IF NOT EXISTS pasien (
      no_rkm_medis TEXT PRIMARY KEY,
      nm_pasien TEXT NOT NULL,
      no_ktp TEXT DEFAULT '',
      jk TEXT NOT NULL,
      tmp_lahir TEXT DEFAULT '',
      tgl_lahir TEXT NOT NULL,
      nm_ibu TEXT DEFAULT '-',
      alamat TEXT DEFAULT '',
      kelurahan TEXT DEFAULT '',
      kecamatan TEXT DEFAULT '',
      kabupaten TEXT DEFAULT '',
      gol_darah TEXT NOT NULL DEFAULT '-',
      pekerjaan TEXT DEFAULT '',
      stts_nikah TEXT NOT NULL DEFAULT 'BELUM MENIKAH',
      agama TEXT NOT NULL DEFAULT 'ISLAM',
      tgl_daftar TEXT NOT NULL,
      no_tlp TEXT DEFAULT '',
      umur TEXT DEFAULT '',
      pnd TEXT DEFAULT '-',
      keluarga TEXT DEFAULT 'DIRI SENDIRI',
      namakeluarga TEXT DEFAULT '',
      kd_pj TEXT NOT NULL,
      no_peserta TEXT DEFAULT '',
      email TEXT DEFAULT '',
      ihs_number TEXT DEFAULT '',
      FOREIGN KEY (kd_pj) REFERENCES penjab(kd_pj)
    );

    CREATE INDEX IF NOT EXISTS idx_pasien_nama ON pasien(nm_pasien);
    CREATE INDEX IF NOT EXISTS idx_pasien_ktp ON pasien(no_ktp);
    CREATE INDEX IF NOT EXISTS idx_pasien_peserta ON pasien(no_peserta);

    CREATE TABLE IF NOT EXISTS reg_periksa (
      no_reg TEXT NOT NULL,
      no_rawat TEXT PRIMARY KEY,
      tgl_registrasi TEXT NOT NULL,
      jam_reg TEXT NOT NULL,
      kd_dokter TEXT NOT NULL,
      no_rkm_medis TEXT NOT NULL,
      kd_poli TEXT NOT NULL,
      p_jawab TEXT DEFAULT '',
      almt_pj TEXT DEFAULT '',
      hubunganpj TEXT DEFAULT '',
      biaya_reg REAL NOT NULL DEFAULT 0,
      stts TEXT NOT NULL DEFAULT 'Belum',
      stts_daftar TEXT NOT NULL DEFAULT 'Baru',
      status_lanjut TEXT NOT NULL DEFAULT 'Ralan',
      kd_pj TEXT NOT NULL,
      umurdaftar INTEGER NOT NULL DEFAULT 0,
      sttsumur TEXT NOT NULL DEFAULT 'Th',
      status_bayar TEXT NOT NULL DEFAULT 'Belum Bayar',
      status_poli TEXT NOT NULL DEFAULT 'Baru',
      keluhan_awal TEXT DEFAULT '',
      no_sep TEXT DEFAULT '',
      FOREIGN KEY (no_rkm_medis) REFERENCES pasien(no_rkm_medis),
      FOREIGN KEY (kd_poli) REFERENCES poliklinik(kd_poli),
      FOREIGN KEY (kd_dokter) REFERENCES dokter(kd_dokter),
      FOREIGN KEY (kd_pj) REFERENCES penjab(kd_pj)
    );

    CREATE INDEX IF NOT EXISTS idx_reg_tanggal ON reg_periksa(tgl_registrasi);
    CREATE INDEX IF NOT EXISTS idx_reg_rm ON reg_periksa(no_rkm_medis);
    CREATE INDEX IF NOT EXISTS idx_reg_poli_dokter ON reg_periksa(tgl_registrasi, kd_poli, kd_dokter);

    CREATE TABLE IF NOT EXISTS antripoli (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      no_rawat TEXT NOT NULL UNIQUE,
      kd_poli TEXT NOT NULL,
      kd_dokter TEXT NOT NULL,
      no_reg TEXT NOT NULL,
      kode_antrean TEXT NOT NULL,
      status_panggil TEXT NOT NULL DEFAULT 'Menunggu',
      dipanggil_pada TEXT NULL,
      selesai_pada TEXT NULL,
      loket TEXT DEFAULT '',
      FOREIGN KEY (no_rawat) REFERENCES reg_periksa(no_rawat) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_antri_poli_status ON antripoli(kd_poli, status_panggil);
  `);
}

function getRelativeDateISO(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function seedIfEmpty(db: SqliteDatabase): void {
  const hasSetting = db.prepare("SELECT COUNT(*) as cnt FROM setting").get();
  if (Number(hasSetting?.cnt ?? 0) > 0) {
    return;
  }

  const today = getTodayISO();
  const yesterday = getRelativeDateISO(-1);
  const lastWeek = getRelativeDateISO(-7);
  const [tYear, tMonth, tDay] = today.split("-");
  const [yYear, yMonth, yDay] = yesterday.split("-");

  db.exec("BEGIN TRANSACTION");
  try {
    db.prepare(
      `INSERT INTO setting (id, nama_instansi, alamat_instansi, kabupaten, propinsi, kontak, email, kode_ppk, kode_ppk_bpjs, motto)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      "RSU Madani",
      "Kec. Sangkapura, Pulau Bawean",
      "Kab. Gresik",
      "Jawa Timur",
      "(021) 720-8899 / 0811-8899-2026",
      "info@rsumadani.id",
      "3171045",
      "0114R088",
      "Melayani dengan Sepenuh Hati, Cepat, Akurat, dan Terintegrasi"
    );

    const penjabRows: Penjab[] = [
      { kd_pj: "UMU", png_jawab: "Umum / Pribadi", nama_perusahaan: "Pembayaran Mandiri", alamat_asuransi: "-", no_telp: "-", status: "1" },
      { kd_pj: "BPJ", png_jawab: "BPJS Kesehatan (JKN)", nama_perusahaan: "BPJS Kesehatan RI", alamat_asuransi: "Jl. Letjen Suprapto Kav. 20, Jakarta Pusat", no_telp: "165", status: "1" },
      { kd_pj: "A01", png_jawab: "Mandiri Inhealth", nama_perusahaan: "PT Asuransi Jiwa Inhealth Indonesia", alamat_asuransi: "Menara Palma, Jakarta Selatan", no_telp: "14072", status: "1" },
      { kd_pj: "A02", png_jawab: "Asuransi Prudential", nama_perusahaan: "PT Prudential Life Assurance", alamat_asuransi: "Prudential Tower, Jakarta", no_telp: "1500085", status: "1" },
      { kd_pj: "JSR", png_jawab: "Jasa Raharja", nama_perusahaan: "PT Jasa Raharja (Persero)", alamat_asuransi: "Jl. HR Rasuna Said Kav. C-2, Jakarta", no_telp: "1500020", status: "1" },
    ];
    const insertPenjab = db.prepare(
      `INSERT INTO penjab (kd_pj, png_jawab, nama_perusahaan, alamat_asuransi, no_telp, status) VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const p of penjabRows) {
      insertPenjab.run(p.kd_pj, p.png_jawab, p.nama_perusahaan, p.alamat_asuransi, p.no_telp, p.status);
    }

    const poliRows: Poliklinik[] = [
      { kd_poli: "INT", nm_poli: "Poli Penyakit Dalam", registrasi: 45000, registrasilama: 35000, status: "1" },
      { kd_poli: "ANA", nm_poli: "Poli Anak", registrasi: 45000, registrasilama: 35000, status: "1" },
      { kd_poli: "OBG", nm_poli: "Poli Kandungan (Obgyn)", registrasi: 50000, registrasilama: 40000, status: "1" },
      { kd_poli: "BED", nm_poli: "Poli Bedah Umum", registrasi: 50000, registrasilama: 40000, status: "1" },
      { kd_poli: "GIG", nm_poli: "Poli Gigi & Mulut", registrasi: 35000, registrasilama: 25000, status: "1" },
      { kd_poli: "MAT", nm_poli: "Poli Mata", registrasi: 45000, registrasilama: 35000, status: "1" },
      { kd_poli: "UMM", nm_poli: "Poli Umum", registrasi: 25000, registrasilama: 20000, status: "1" },
      { kd_poli: "IGD", nm_poli: "Instalasi Gawat Darurat (IGD)", registrasi: 60000, registrasilama: 60000, status: "1" },
    ];
    const insertPoli = db.prepare(
      `INSERT INTO poliklinik (kd_poli, nm_poli, registrasi, registrasilama, status) VALUES (?, ?, ?, ?, ?)`
    );
    for (const p of poliRows) {
      insertPoli.run(p.kd_poli, p.nm_poli, p.registrasi, p.registrasilama, p.status);
    }

    const dokterRows: Dokter[] = [
      { kd_dokter: "D0001", nm_dokter: "dr. Ahmad Fauzi, Sp.PD", jk: "L", nm_sps: "Spesialis Penyakit Dalam", no_ijn_praktek: "503/SIP.D/0114/2023", kd_poli: "INT", no_telp: "0812-8800-1001", kuota_harian: 35, jam_praktek: "08:00 - 14:00", status: "1" },
      { kd_dokter: "D0002", nm_dokter: "dr. Ratna Wulandari, Sp.PD", jk: "P", nm_sps: "Spesialis Penyakit Dalam", no_ijn_praktek: "503/SIP.D/0118/2023", kd_poli: "INT", no_telp: "0812-8800-1002", kuota_harian: 30, jam_praktek: "14:00 - 19:00", status: "1" },
      { kd_dokter: "D0003", nm_dokter: "dr. Siti Nurhaliza, Sp.A", jk: "P", nm_sps: "Spesialis Anak", no_ijn_praktek: "503/SIP.D/0201/2024", kd_poli: "ANA", no_telp: "0812-8800-1003", kuota_harian: 40, jam_praktek: "08:00 - 13:00", status: "1" },
      { kd_dokter: "D0004", nm_dokter: "dr. Hendra Wijaya, Sp.OG", jk: "L", nm_sps: "Spesialis Obstetri & Ginekologi", no_ijn_praktek: "503/SIP.D/0244/2023", kd_poli: "OBG", no_telp: "0812-8800-1004", kuota_harian: 30, jam_praktek: "09:00 - 15:00", status: "1" },
      { kd_dokter: "D0005", nm_dokter: "dr. Budi Santoso, Sp.B", jk: "L", nm_sps: "Spesialis Bedah Umum", no_ijn_praktek: "503/SIP.D/0310/2022", kd_poli: "BED", no_telp: "0812-8800-1005", kuota_harian: 25, jam_praktek: "08:30 - 14:00", status: "1" },
      { kd_dokter: "D0006", nm_dokter: "drg. Nadia Kusuma", jk: "P", nm_sps: "Dokter Gigi", no_ijn_praktek: "503/SIP.DG/0412/2024", kd_poli: "GIG", no_telp: "0812-8800-1006", kuota_harian: 25, jam_praktek: "08:00 - 15:00", status: "1" },
      { kd_dokter: "D0007", nm_dokter: "dr. Dimas Pratama, Sp.M", jk: "L", nm_sps: "Spesialis Mata", no_ijn_praktek: "503/SIP.D/0515/2023", kd_poli: "MAT", no_telp: "0812-8800-1007", kuota_harian: 30, jam_praktek: "09:00 - 14:30", status: "1" },
      { kd_dokter: "D0008", nm_dokter: "dr. Rina Marlina", jk: "P", nm_sps: "Dokter Umum", no_ijn_praktek: "503/SIP.DU/0620/2024", kd_poli: "UMM", no_telp: "0812-8800-1008", kuota_harian: 50, jam_praktek: "07:30 - 15:00", status: "1" },
      { kd_dokter: "D0009", nm_dokter: "dr. Reza Mahendra", jk: "L", nm_sps: "Dokter Jaga IGD", no_ijn_praktek: "503/SIP.DU/0709/2024", kd_poli: "IGD", no_telp: "0812-8800-1009", kuota_harian: 99, jam_praktek: "24 Jam (Shift)", status: "1" },
    ];
    const insertDokter = db.prepare(
      `INSERT INTO dokter (kd_dokter, nm_dokter, jk, nm_sps, no_ijn_praktek, kd_poli, no_telp, kuota_harian, jam_praktek, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const d of dokterRows) {
      insertDokter.run(d.kd_dokter, d.nm_dokter, d.jk, d.nm_sps, d.no_ijn_praktek, d.kd_poli, d.no_telp, d.kuota_harian, d.jam_praktek, d.status);
    }

    const pasienSeed: Array<Omit<Pasien, "umur" | "png_jawab" | "total_kunjungan">> = [
      { no_rkm_medis: "000001", nm_pasien: "BUDI SANTOSO", no_ktp: "3174071504850001", jk: "L", tmp_lahir: "Jakarta", tgl_lahir: "1985-04-15", nm_ibu: "SITI AMINAH", alamat: "Jl. Radio Dalam Raya No. 14 RT 03/05", kelurahan: "Gandaria Utara", kecamatan: "Kebayoran Baru", kabupaten: "Jakarta Selatan", gol_darah: "O", pekerjaan: "Karyawan Swasta", stts_nikah: "MENIKAH", agama: "ISLAM", tgl_daftar: lastWeek, no_tlp: "081290011223", pnd: "S1", keluarga: "ISTRI", namakeluarga: "DEWI LESTARI", kd_pj: "BPJ", no_peserta: "0001458821001", email: "budi.santoso@mail.id", ihs_number: "P02478375538" },
      { no_rkm_medis: "000002", nm_pasien: "SITI RAHMAWATI", no_ktp: "3174065208920004", jk: "P", tmp_lahir: "Bandung", tgl_lahir: "1992-08-12", nm_ibu: "NURHAYATI", alamat: "Jl. Panglima Polim IV No. 22", kelurahan: "Melawai", kecamatan: "Kebayoran Baru", kabupaten: "Jakarta Selatan", gol_darah: "A", pekerjaan: "Ibu Rumah Tangga", stts_nikah: "MENIKAH", agama: "ISLAM", tgl_daftar: lastWeek, no_tlp: "081387761120", pnd: "D3", keluarga: "SUAMI", namakeluarga: "AGUS SETIAWAN", kd_pj: "BPJ", no_peserta: "0001458821002", email: "siti.rahma@mail.id", ihs_number: "P02478375539" },
      { no_rkm_medis: "000003", nm_pasien: "MUHAMMAD RAYHAN", no_ktp: "3174071103210002", jk: "L", tmp_lahir: "Jakarta", tgl_lahir: "2021-03-11", nm_ibu: "ANISA PUTRI", alamat: "Jl. Cipete Raya No. 7B", kelurahan: "Cipete Selatan", kecamatan: "Cilandak", kabupaten: "Jakarta Selatan", gol_darah: "B", pekerjaan: "Belum Bekerja", stts_nikah: "BELUM MENIKAH", agama: "ISLAM", tgl_daftar: lastWeek, no_tlp: "081511234509", pnd: "TK", keluarga: "IBU", namakeluarga: "ANISA PUTRI", kd_pj: "UMU", no_peserta: "", email: "anisa.putri@mail.id", ihs_number: "P02478375540" },
      { no_rkm_medis: "000004", nm_pasien: "DEWI ANGGRAINI", no_ktp: "3275014911880007", jk: "P", tmp_lahir: "Semarang", tgl_lahir: "1988-11-09", nm_ibu: "SUMIYATI", alamat: "Jl. Kemang Timur No. 45", kelurahan: "Bangka", kecamatan: "Mampang Prapatan", kabupaten: "Jakarta Selatan", gol_darah: "AB", pekerjaan: "Pegawai Negeri", stts_nikah: "MENIKAH", agama: "ISLAM", tgl_daftar: yesterday, no_tlp: "081788231100", pnd: "S1", keluarga: "SUAMI", namakeluarga: "HENDRI SAPUTRA", kd_pj: "A01", no_peserta: "INH-88201944", email: "dewi.anggraini@mail.id", ihs_number: "P02478375541" },
      { no_rkm_medis: "000005", nm_pasien: "HENDRA GUNAWAN", no_ktp: "3174042306700003", jk: "L", tmp_lahir: "Surabaya", tgl_lahir: "1970-06-23", nm_ibu: "SRIWATI", alamat: "Jl. Fatmawati No. 102", kelurahan: "Pondok Labu", kecamatan: "Cilandak", kabupaten: "Jakarta Selatan", gol_darah: "O", pekerjaan: "Wiraswasta", stts_nikah: "MENIKAH", agama: "KRISTEN", tgl_daftar: lastWeek, no_tlp: "08119283746", pnd: "SMA", keluarga: "ISTRI", namakeluarga: "MARIA YULIANA", kd_pj: "BPJ", no_peserta: "0001458821005", email: "", ihs_number: "P02478375542" },
      { no_rkm_medis: "000006", nm_pasien: "PUTRI AYU LESTARI", no_ktp: "3174086401970008", jk: "P", tmp_lahir: "Yogyakarta", tgl_lahir: "1997-01-24", nm_ibu: "ENDANG SULISTYOWATI", alamat: "Jl. Senopati No. 19", kelurahan: "Senayan", kecamatan: "Kebayoran Baru", kabupaten: "Jakarta Selatan", gol_darah: "A", pekerjaan: "Desainer Grafis", stts_nikah: "BELUM MENIKAH", agama: "ISLAM", tgl_daftar: today, no_tlp: "085699123401", pnd: "S1", keluarga: "DIRI SENDIRI", namakeluarga: "PUTRI AYU LESTARI", kd_pj: "UMU", no_peserta: "", email: "putri.ayu@mail.id", ihs_number: "P02478375543" },
      { no_rkm_medis: "000007", nm_pasien: "AGUS SALIM", no_ktp: "3174051809620001", jk: "L", tmp_lahir: "Padang", tgl_lahir: "1962-09-18", nm_ibu: "ROHANI", alamat: "Jl. Wolter Monginsidi No. 51", kelurahan: "Petogogan", kecamatan: "Kebayoran Baru", kabupaten: "Jakarta Selatan", gol_darah: "B", pekerjaan: "Pensiunan", stts_nikah: "MENIKAH", agama: "ISLAM", tgl_daftar: lastWeek, no_tlp: "081210982231", pnd: "SMA", keluarga: "ISTRI", namakeluarga: "YUSNITA", kd_pj: "BPJ", no_peserta: "0001458821007", email: "", ihs_number: "P02478375544" },
      { no_rkm_medis: "000008", nm_pasien: "CLARA VERONIKA", no_ktp: "3174015505950006", jk: "P", tmp_lahir: "Medan", tgl_lahir: "1995-05-15", nm_ibu: "LINDA NAINGGOLAN", alamat: "Jl. Dharmawangsa VI No. 8", kelurahan: "Pulo", kecamatan: "Kebayoran Baru", kabupaten: "Jakarta Selatan", gol_darah: "O", pekerjaan: "Akuntan", stts_nikah: "MENIKAH", agama: "KATOLIK", tgl_daftar: today, no_tlp: "081900234455", pnd: "S1", keluarga: "SUAMI", namakeluarga: "DANIEL HUTABARAT", kd_pj: "A02", no_peserta: "PRU-99310022", email: "clara.v@mail.id", ihs_number: "P02478375545" },
      { no_rkm_medis: "000009", nm_pasien: "RIZKY PRATAMA", no_ktp: "3174070707000005", jk: "L", tmp_lahir: "Depok", tgl_lahir: "2000-07-07", nm_ibu: "YANTI KUSMIATI", alamat: "Jl. Antasari No. 33", kelurahan: "Cipete Utara", kecamatan: "Kebayoran Baru", kabupaten: "Jakarta Selatan", gol_darah: "A", pekerjaan: "Mahasiswa", stts_nikah: "BELUM MENIKAH", agama: "ISLAM", tgl_daftar: today, no_tlp: "087855661209", pnd: "SMA", keluarga: "AYAH", namakeluarga: "DARMAWAN", kd_pj: "UMU", no_peserta: "", email: "rizky.pratama@mail.id", ihs_number: "" },
      { no_rkm_medis: "000010", nm_pasien: "ALISYA KHUMAIRA", no_ktp: "3174076209230001", jk: "P", tmp_lahir: "Jakarta", tgl_lahir: "2023-09-22", nm_ibu: "FITRIA HANDAYANI", alamat: "Jl. Blok A No. 11 RT 02/01", kelurahan: "Kramat Pela", kecamatan: "Kebayoran Baru", kabupaten: "Jakarta Selatan", gol_darah: "B", pekerjaan: "Belum Bekerja", stts_nikah: "BELUM MENIKAH", agama: "ISLAM", tgl_daftar: today, no_tlp: "081344559876", pnd: "TS", keluarga: "IBU", namakeluarga: "FITRIA HANDAYANI", kd_pj: "BPJ", no_peserta: "0001458821010", email: "", ihs_number: "P02478375547" },
      { no_rkm_medis: "000011", nm_pasien: "SURYA DARMA", no_ktp: "3174031012780002", jk: "L", tmp_lahir: "Denpasar", tgl_lahir: "1978-12-10", nm_ibu: "NI MADE SARI", alamat: "Jl. Wijaya II No. 64", kelurahan: "Melawai", kecamatan: "Kebayoran Baru", kabupaten: "Jakarta Selatan", gol_darah: "O", pekerjaan: "Pengusaha", stts_nikah: "MENIKAH", agama: "HINDU", tgl_daftar: yesterday, no_tlp: "081233445599", pnd: "S2", keluarga: "ISTRI", namakeluarga: "NI PUTU AYU", kd_pj: "UMU", no_peserta: "", email: "surya.darma@mail.id", ihs_number: "P02478375548" },
      { no_rkm_medis: "000012", nm_pasien: "LESTARI HANDAYANI", no_ktp: "3174074803660004", jk: "P", tmp_lahir: "Solo", tgl_lahir: "1966-03-08", nm_ibu: "SUKINI", alamat: "Jl. Barito II No. 17", kelurahan: "Kramat Pela", kecamatan: "Kebayoran Baru", kabupaten: "Jakarta Selatan", gol_darah: "A", pekerjaan: "Ibu Rumah Tangga", stts_nikah: "JANDA", agama: "ISLAM", tgl_daftar: lastWeek, no_tlp: "081677889900", pnd: "SMP", keluarga: "SAUDARA", namakeluarga: "BAMBANG HERMANTO", kd_pj: "BPJ", no_peserta: "0001458821012", email: "", ihs_number: "P02478375549" },
    ];

    const insertPasien = db.prepare(`
      INSERT INTO pasien (
        no_rkm_medis, nm_pasien, no_ktp, jk, tmp_lahir, tgl_lahir, nm_ibu,
        alamat, kelurahan, kecamatan, kabupaten, gol_darah, pekerjaan,
        stts_nikah, agama, tgl_daftar, no_tlp, umur, pnd, keluarga,
        namakeluarga, kd_pj, no_peserta, email, ihs_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of pasienSeed) {
      const age = calculateAgeDetails(p.tgl_lahir, today);
      insertPasien.run(
        p.no_rkm_medis, p.nm_pasien, p.no_ktp, p.jk, p.tmp_lahir, p.tgl_lahir, p.nm_ibu,
        p.alamat, p.kelurahan, p.kecamatan, p.kabupaten, p.gol_darah, p.pekerjaan,
        p.stts_nikah, p.agama, p.tgl_daftar, p.no_tlp, age.umurText, p.pnd, p.keluarga,
        p.namakeluarga, p.kd_pj, p.no_peserta, p.email, p.ihs_number
      );
    }

    db.prepare("INSERT INTO set_no_rkm_medis (id, no_rkm_medis) VALUES (1, ?)").run("000012");

    // Seed historical visits yesterday so Lama/Baru status is realistic
    const insertReg = db.prepare(`
      INSERT INTO reg_periksa (
        no_reg, no_rawat, tgl_registrasi, jam_reg, kd_dokter, no_rkm_medis, kd_poli,
        p_jawab, almt_pj, hubunganpj, biaya_reg, stts, stts_daftar, status_lanjut,
        kd_pj, umurdaftar, sttsumur, status_bayar, status_poli, keluhan_awal, no_sep
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertAntri = db.prepare(`
      INSERT INTO antripoli (
        no_rawat, kd_poli, kd_dokter, no_reg, kode_antrean,
        status_panggil, dipanggil_pada, selesai_pada, loket
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const yesterdayVisits = [
      { no_reg: "001", seq: 1, jam: "08:15:10", rm: "000001", poli: "INT", dokter: "D0001", pj: "BPJ", biaya: 45000, keluhan: "Kontrol hipertensi & cek gula darah", sep: generateSimulatedSEP("0114R088", yesterday, 1) },
      { no_reg: "001", seq: 2, jam: "09:05:22", rm: "000005", poli: "INT", dokter: "D0001", pj: "BPJ", biaya: 45000, keluhan: "Nyeri ulu hati berkepanjangan", sep: generateSimulatedSEP("0114R088", yesterday, 2) },
      { no_reg: "001", seq: 3, jam: "10:12:40", rm: "000007", poli: "MAT", dokter: "D0007", pj: "BPJ", biaya: 45000, keluhan: "Pandangan buram kontrol katarak", sep: generateSimulatedSEP("0114R088", yesterday, 3) },
      { no_reg: "001", seq: 4, jam: "11:20:05", rm: "000003", poli: "ANA", dokter: "D0003", pj: "UMU", biaya: 45000, keluhan: "Imunisasi lanjutan & konsultasi tumbuh kembang", sep: "" },
    ];

    for (const v of yesterdayVisits) {
      const p = pasienSeed.find((x) => x.no_rkm_medis === v.rm)!;
      const age = calculateAgeDetails(p.tgl_lahir, yesterday);
      const noRawat = `${yYear}/${yMonth}/${yDay}/${String(v.seq).padStart(6, "0")}`;
      insertReg.run(
        v.no_reg, noRawat, yesterday, v.jam, v.dokter, v.rm, v.poli,
        p.namakeluarga, p.alamat, p.keluarga, v.biaya, "Sudah", "Baru", "Ralan",
        v.pj, age.umurdaftar, age.sttsumur, "Sudah Bayar", "Baru", v.keluhan, v.sep
      );
      insertAntri.run(
        noRawat, v.poli, v.dokter, v.no_reg, `${v.poli}-${v.no_reg}`,
        "Selesai", `${yesterday}T${v.jam}`, `${yesterday}T${v.jam}`, poliRows.find((x) => x.kd_poli === v.poli)?.nm_poli ?? v.poli
      );
    }

    // Seed today's realistic active registrations and queue states
    const todayVisits: Array<{
      seq: number;
      no_reg: string;
      jam: string;
      rm: string;
      poli: string;
      dokter: string;
      pj: string;
      stts: StatusPeriksa;
      stts_daftar: "Baru" | "Lama";
      status_poli: "Baru" | "Lama";
      status_bayar: "Belum Bayar" | "Sudah Bayar";
      status_panggil: StatusPanggil;
      keluhan: string;
    }> = [
      { seq: 1, no_reg: "001", jam: "08:05:14", rm: "000001", poli: "INT", dokter: "D0001", pj: "BPJ", stts: "Sudah", stts_daftar: "Lama", status_poli: "Lama", status_bayar: "Sudah Bayar", status_panggil: "Selesai", keluhan: "Kontrol rutin diabetes melitus tipe 2" },
      { seq: 2, no_reg: "002", jam: "08:18:32", rm: "000005", poli: "INT", dokter: "D0001", pj: "BPJ", stts: "Berkas Diterima", stts_daftar: "Lama", status_poli: "Lama", status_bayar: "Belum Bayar", status_panggil: "Dilayani", keluhan: "Evaluasi hasil lab kolesterol & tekanan darah" },
      { seq: 3, no_reg: "003", jam: "08:31:09", rm: "000012", poli: "INT", dokter: "D0001", pj: "BPJ", stts: "Belum", stts_daftar: "Baru", status_poli: "Baru", status_bayar: "Belum Bayar", status_panggil: "Dipanggil", keluhan: "Sesak napas ringan & pegal persendian" },
      { seq: 4, no_reg: "004", jam: "08:47:50", rm: "000011", poli: "INT", dokter: "D0001", pj: "UMU", stts: "Belum", stts_daftar: "Baru", status_poli: "Baru", status_bayar: "Belum Bayar", status_panggil: "Menunggu", keluhan: "Medical check up & keluhan asam lambung" },
      { seq: 5, no_reg: "001", jam: "08:22:41", rm: "000003", poli: "ANA", dokter: "D0003", pj: "UMU", stts: "Berkas Diterima", stts_daftar: "Lama", status_poli: "Lama", status_bayar: "Belum Bayar", status_panggil: "Dipanggil", keluhan: "Demam 2 hari disertai batuk pilek" },
      { seq: 6, no_reg: "002", jam: "08:55:19", rm: "000010", poli: "ANA", dokter: "D0003", pj: "BPJ", stts: "Belum", stts_daftar: "Baru", status_poli: "Baru", status_bayar: "Belum Bayar", status_panggil: "Menunggu", keluhan: "Kontrol berat badan & imunisasi DPT" },
      { seq: 7, no_reg: "001", jam: "09:04:12", rm: "000002", poli: "OBG", dokter: "D0004", pj: "BPJ", stts: "Belum", stts_daftar: "Baru", status_poli: "Baru", status_bayar: "Belum Bayar", status_panggil: "Dipanggil", keluhan: "ANC Trimester 2 & USG kehamilan" },
      { seq: 8, no_reg: "002", jam: "09:16:08", rm: "000008", poli: "OBG", dokter: "D0004", pj: "A02", stts: "Belum", stts_daftar: "Baru", status_poli: "Baru", status_bayar: "Belum Bayar", status_panggil: "Menunggu", keluhan: "Konsultasi ginekologi rutin" },
      { seq: 9, no_reg: "001", jam: "09:20:44", rm: "000006", poli: "GIG", dokter: "D0006", pj: "UMU", stts: "Belum", stts_daftar: "Baru", status_poli: "Baru", status_bayar: "Belum Bayar", status_panggil: "Menunggu", keluhan: "Pembersihan karang gigi & tambal geraham" },
      { seq: 10, no_reg: "001", jam: "09:32:15", rm: "000009", poli: "UMM", dokter: "D0008", pj: "UMU", stts: "Belum", stts_daftar: "Baru", status_poli: "Baru", status_bayar: "Belum Bayar", status_panggil: "Menunggu", keluhan: "Surat keterangan sehat & cek tensi" },
      { seq: 11, no_reg: "001", jam: "09:40:02", rm: "000007", poli: "MAT", dokter: "D0007", pj: "BPJ", stts: "Sudah", stts_daftar: "Lama", status_poli: "Lama", status_bayar: "Sudah Bayar", status_panggil: "Selesai", keluhan: "Kontrol pasca operasi katarak mata kanan" },
    ];

    for (const v of todayVisits) {
      const p = pasienSeed.find((x) => x.no_rkm_medis === v.rm)!;
      const poli = poliRows.find((x) => x.kd_poli === v.poli)!;
      const age = calculateAgeDetails(p.tgl_lahir, today);
      const noRawat = `${tYear}/${tMonth}/${tDay}/${String(v.seq).padStart(6, "0")}`;
      const biaya = v.status_poli === "Lama" ? poli.registrasilama : poli.registrasi;
      const sep = v.pj === "BPJ" ? generateSimulatedSEP("0114R088", today, v.seq) : "";
      const dipanggilPada = ["Dipanggil", "Dilayani", "Selesai"].includes(v.status_panggil)
        ? `${today}T${v.jam}`
        : null;
      const selesaiPada = v.status_panggil === "Selesai" ? `${today}T${v.jam}` : null;

      insertReg.run(
        v.no_reg, noRawat, today, v.jam, v.dokter, v.rm, v.poli,
        p.namakeluarga, p.alamat, p.keluarga, biaya, v.stts, v.stts_daftar, "Ralan",
        v.pj, age.umurdaftar, age.sttsumur, v.status_bayar, v.status_poli, v.keluhan, sep
      );
      insertAntri.run(
        noRawat, v.poli, v.dokter, v.no_reg, `${v.poli}-${v.no_reg}`,
        v.status_panggil, dipanggilPada, selesaiPada, poli.nm_poli
      );
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getDb(): SqliteDatabase {
  if (!globalThis.__simrsKhanzaDb) {
    const sqlite = loadNodeSqlite();
    const db = new sqlite.DatabaseSync(getDbFilePath());
    initSchema(db);
    seedIfEmpty(db);
    globalThis.__simrsKhanzaDb = db;
  }
  return globalThis.__simrsKhanzaDb;
}

// ============================================================================
// SETTING & MASTER QUERIES
// ============================================================================

export function getHospitalSetting(): HospitalSetting {
  const db = getDb();
  return db.prepare("SELECT * FROM setting WHERE id = 1").get() as unknown as HospitalSetting;
}

export function updateHospitalSetting(data: Partial<HospitalSetting>): HospitalSetting {
  const db = getDb();
  const cur = getHospitalSetting();
  db.prepare(`
    UPDATE setting SET
      nama_instansi = ?, alamat_instansi = ?, kabupaten = ?, propinsi = ?,
      kontak = ?, email = ?, kode_ppk = ?, kode_ppk_bpjs = ?, motto = ?
    WHERE id = 1
  `).run(
    data.nama_instansi ?? cur.nama_instansi,
    data.alamat_instansi ?? cur.alamat_instansi,
    data.kabupaten ?? cur.kabupaten,
    data.propinsi ?? cur.propinsi,
    data.kontak ?? cur.kontak,
    data.email ?? cur.email,
    data.kode_ppk ?? cur.kode_ppk,
    data.kode_ppk_bpjs ?? cur.kode_ppk_bpjs,
    data.motto ?? cur.motto
  );
  return getHospitalSetting();
}

export function listPoliklinik(onlyActive = false): Poliklinik[] {
  const db = getDb();
  const sql = onlyActive
    ? "SELECT * FROM poliklinik WHERE status = '1' ORDER BY nm_poli ASC"
    : "SELECT * FROM poliklinik ORDER BY status DESC, nm_poli ASC";
  return db.prepare(sql).all() as unknown as Poliklinik[];
}

export function upsertPoliklinik(poli: Poliklinik): Poliklinik {
  const db = getDb();
  const code = poli.kd_poli.trim().toUpperCase().slice(0, 5);
  db.prepare(`
    INSERT INTO poliklinik (kd_poli, nm_poli, registrasi, registrasilama, status)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(kd_poli) DO UPDATE SET
      nm_poli = excluded.nm_poli,
      registrasi = excluded.registrasi,
      registrasilama = excluded.registrasilama,
      status = excluded.status
  `).run(code, poli.nm_poli.trim(), Number(poli.registrasi) || 0, Number(poli.registrasilama) || 0, poli.status || "1");
  return db.prepare("SELECT * FROM poliklinik WHERE kd_poli = ?").get(code) as unknown as Poliklinik;
}

export function listDokter(kdPoli?: string, onlyActive = false): Dokter[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (onlyActive) clauses.push("d.status = '1'");
  if (kdPoli) {
    clauses.push("d.kd_poli = ?");
    params.push(kdPoli);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  return db
    .prepare(`
      SELECT d.*, p.nm_poli
      FROM dokter d
      LEFT JOIN poliklinik p ON d.kd_poli = p.kd_poli
      ${where}
      ORDER BY d.status DESC, d.nm_dokter ASC
    `)
    .all(...params) as unknown as Dokter[];
}

export function upsertDokter(dokter: Dokter): Dokter {
  const db = getDb();
  const code = dokter.kd_dokter.trim().toUpperCase();
  db.prepare(`
    INSERT INTO dokter (kd_dokter, nm_dokter, jk, nm_sps, no_ijn_praktek, kd_poli, no_telp, kuota_harian, jam_praktek, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(kd_dokter) DO UPDATE SET
      nm_dokter = excluded.nm_dokter,
      jk = excluded.jk,
      nm_sps = excluded.nm_sps,
      no_ijn_praktek = excluded.no_ijn_praktek,
      kd_poli = excluded.kd_poli,
      no_telp = excluded.no_telp,
      kuota_harian = excluded.kuota_harian,
      jam_praktek = excluded.jam_praktek,
      status = excluded.status
  `).run(
    code,
    dokter.nm_dokter.trim(),
    dokter.jk || "L",
    dokter.nm_sps?.trim() || "",
    dokter.no_ijn_praktek?.trim() || "",
    dokter.kd_poli,
    dokter.no_telp?.trim() || "",
    Number(dokter.kuota_harian) || 30,
    dokter.jam_praktek?.trim() || "08:00 - 14:00",
    dokter.status || "1"
  );
  return db
    .prepare("SELECT d.*, p.nm_poli FROM dokter d LEFT JOIN poliklinik p ON d.kd_poli = p.kd_poli WHERE d.kd_dokter = ?")
    .get(code) as unknown as Dokter;
}

export function listPenjab(onlyActive = false): Penjab[] {
  const db = getDb();
  const sql = onlyActive
    ? "SELECT * FROM penjab WHERE status = '1' ORDER BY kd_pj ASC"
    : "SELECT * FROM penjab ORDER BY status DESC, kd_pj ASC";
  return db.prepare(sql).all() as unknown as Penjab[];
}

export function upsertPenjab(penjab: Penjab): Penjab {
  const db = getDb();
  const code = penjab.kd_pj.trim().toUpperCase().slice(0, 3);
  db.prepare(`
    INSERT INTO penjab (kd_pj, png_jawab, nama_perusahaan, alamat_asuransi, no_telp, status)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(kd_pj) DO UPDATE SET
      png_jawab = excluded.png_jawab,
      nama_perusahaan = excluded.nama_perusahaan,
      alamat_asuransi = excluded.alamat_asuransi,
      no_telp = excluded.no_telp,
      status = excluded.status
  `).run(
    code,
    penjab.png_jawab.trim(),
    penjab.nama_perusahaan?.trim() || "",
    penjab.alamat_asuransi?.trim() || "",
    penjab.no_telp?.trim() || "",
    penjab.status || "1"
  );
  return db.prepare("SELECT * FROM penjab WHERE kd_pj = ?").get(code) as unknown as Penjab;
}

// ============================================================================
// PASIEN (MASTER NO. RM)
// ============================================================================

export function previewNextNoRM(): string {
  const db = getDb();
  const row = db.prepare("SELECT no_rkm_medis FROM set_no_rkm_medis WHERE id = 1").get();
  const maxRow = db.prepare("SELECT MAX(CAST(no_rkm_medis AS INTEGER)) as max_rm FROM pasien").get();
  const counterNum = parseInt(String(row?.no_rkm_medis ?? "0"), 10) || 0;
  const maxNum = Number(maxRow?.max_rm ?? 0) || 0;
  return formatNoRM(Math.max(counterNum, maxNum) + 1);
}

export function listPasien(query?: string, kdPj?: string, limit = 100): Pasien[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (query && query.trim()) {
    const q = `%${query.trim()}%`;
    clauses.push(`(
      p.no_rkm_medis LIKE ? OR
      p.nm_pasien LIKE ? OR
      p.no_ktp LIKE ? OR
      p.no_peserta LIKE ? OR
      p.no_tlp LIKE ? OR
      p.alamat LIKE ?
    )`);
    params.push(q, q, q, q, q, q);
  }

  if (kdPj && kdPj !== "ALL") {
    clauses.push("p.kd_pj = ?");
    params.push(kdPj);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  params.push(limit);

  return db
    .prepare(`
      SELECT
        p.*,
        pj.png_jawab,
        (SELECT COUNT(*) FROM reg_periksa r WHERE r.no_rkm_medis = p.no_rkm_medis AND r.stts != 'Batal') as total_kunjungan
      FROM pasien p
      LEFT JOIN penjab pj ON p.kd_pj = pj.kd_pj
      ${where}
      ORDER BY p.no_rkm_medis DESC
      LIMIT ?
    `)
    .all(...params) as unknown as Pasien[];
}

export function getPasienByRM(noRm: string): Pasien | undefined {
  const db = getDb();
  return db
    .prepare(`
      SELECT
        p.*,
        pj.png_jawab,
        (SELECT COUNT(*) FROM reg_periksa r WHERE r.no_rkm_medis = p.no_rkm_medis AND r.stts != 'Batal') as total_kunjungan
      FROM pasien p
      LEFT JOIN penjab pj ON p.kd_pj = pj.kd_pj
      WHERE p.no_rkm_medis = ?
    `)
    .get(noRm) as unknown as Pasien | undefined;
}

export function getPasienHistory(noRm: string): RegPeriksa[] {
  const db = getDb();
  return db
    .prepare(`
      SELECT
        r.*,
        p.nm_pasien, p.jk, p.tgl_lahir, p.no_ktp, p.no_tlp, p.no_peserta,
        pl.nm_poli,
        d.nm_dokter,
        pj.png_jawab,
        a.kode_antrean, a.status_panggil, a.dipanggil_pada
      FROM reg_periksa r
      JOIN pasien p ON r.no_rkm_medis = p.no_rkm_medis
      JOIN poliklinik pl ON r.kd_poli = pl.kd_poli
      JOIN dokter d ON r.kd_dokter = d.kd_dokter
      JOIN penjab pj ON r.kd_pj = pj.kd_pj
      LEFT JOIN antripoli a ON r.no_rawat = a.no_rawat
      WHERE r.no_rkm_medis = ?
      ORDER BY r.tgl_registrasi DESC, r.jam_reg DESC
      LIMIT 50
    `)
    .all(noRm) as unknown as RegPeriksa[];
}

export function createPasien(input: Partial<Pasien>): Pasien {
  const db = getDb();
  const nmPasien = (input.nm_pasien || "").trim().toUpperCase();
  if (!nmPasien) throw new Error("Nama pasien wajib diisi.");
  if (!input.tgl_lahir) throw new Error("Tanggal lahir wajib diisi.");

  const noKtp = (input.no_ktp || "").trim();
  if (noKtp) {
    const existingKtp = db.prepare("SELECT no_rkm_medis, nm_pasien FROM pasien WHERE no_ktp = ?").get(noKtp);
    if (existingKtp) {
      throw new Error(`NIK ${noKtp} sudah terdaftar atas nama ${existingKtp.nm_pasien} (No. RM ${existingKtp.no_rkm_medis}).`);
    }
  }

  db.exec("BEGIN TRANSACTION");
  try {
    const noRm = (input.no_rkm_medis && input.no_rkm_medis.trim()) || previewNextNoRM();
    const tglDaftar = input.tgl_daftar || getTodayISO();
    const age = calculateAgeDetails(input.tgl_lahir, tglDaftar);
    const kdPj = input.kd_pj || "UMU";

    db.prepare(`
      INSERT INTO pasien (
        no_rkm_medis, nm_pasien, no_ktp, jk, tmp_lahir, tgl_lahir, nm_ibu,
        alamat, kelurahan, kecamatan, kabupaten, gol_darah, pekerjaan,
        stts_nikah, agama, tgl_daftar, no_tlp, umur, pnd, keluarga,
        namakeluarga, kd_pj, no_peserta, email, ihs_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      noRm,
      nmPasien,
      noKtp,
      input.jk === "P" ? "P" : "L",
      (input.tmp_lahir || "").trim(),
      input.tgl_lahir,
      (input.nm_ibu || "-").trim().toUpperCase(),
      (input.alamat || "").trim(),
      (input.kelurahan || "").trim(),
      (input.kecamatan || "").trim(),
      (input.kabupaten || "").trim(),
      input.gol_darah || "-",
      (input.pekerjaan || "").trim(),
      input.stts_nikah || "BELUM MENIKAH",
      input.agama || "ISLAM",
      tglDaftar,
      (input.no_tlp || "").trim(),
      age.umurText,
      input.pnd || "-",
      input.keluarga || "DIRI SENDIRI",
      (input.namakeluarga || nmPasien).trim().toUpperCase(),
      kdPj,
      (input.no_peserta || "").trim(),
      (input.email || "").trim(),
      (input.ihs_number || "").trim()
    );

    const parsedNum = parseInt(noRm, 10);
    if (!Number.isNaN(parsedNum)) {
      db.prepare("UPDATE set_no_rkm_medis SET no_rkm_medis = ? WHERE id = 1").run(formatNoRM(parsedNum));
    }

    db.exec("COMMIT");
    return getPasienByRM(noRm)!;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function updatePasien(noRm: string, input: Partial<Pasien>): Pasien {
  const db = getDb();
  const existing = getPasienByRM(noRm);
  if (!existing) throw new Error(`Pasien dengan No. RM ${noRm} tidak ditemukan.`);

  const noKtp = input.no_ktp !== undefined ? input.no_ktp.trim() : existing.no_ktp;
  if (noKtp && noKtp !== existing.no_ktp) {
    const dup = db.prepare("SELECT no_rkm_medis, nm_pasien FROM pasien WHERE no_ktp = ? AND no_rkm_medis != ?").get(noKtp, noRm);
    if (dup) {
      throw new Error(`NIK ${noKtp} sudah digunakan oleh ${dup.nm_pasien} (No. RM ${dup.no_rkm_medis}).`);
    }
  }

  const tglLahir = input.tgl_lahir || existing.tgl_lahir;
  const age = calculateAgeDetails(tglLahir);
  const nmPasien = (input.nm_pasien ?? existing.nm_pasien).trim().toUpperCase();

  db.prepare(`
    UPDATE pasien SET
      nm_pasien = ?, no_ktp = ?, jk = ?, tmp_lahir = ?, tgl_lahir = ?, nm_ibu = ?,
      alamat = ?, kelurahan = ?, kecamatan = ?, kabupaten = ?, gol_darah = ?,
      pekerjaan = ?, stts_nikah = ?, agama = ?, no_tlp = ?, umur = ?, pnd = ?,
      keluarga = ?, namakeluarga = ?, kd_pj = ?, no_peserta = ?, email = ?, ihs_number = ?
    WHERE no_rkm_medis = ?
  `).run(
    nmPasien,
    noKtp,
    input.jk ?? existing.jk,
    input.tmp_lahir ?? existing.tmp_lahir,
    tglLahir,
    (input.nm_ibu ?? existing.nm_ibu).trim().toUpperCase(),
    input.alamat ?? existing.alamat,
    input.kelurahan ?? existing.kelurahan,
    input.kecamatan ?? existing.kecamatan,
    input.kabupaten ?? existing.kabupaten,
    input.gol_darah ?? existing.gol_darah,
    input.pekerjaan ?? existing.pekerjaan,
    input.stts_nikah ?? existing.stts_nikah,
    input.agama ?? existing.agama,
    input.no_tlp ?? existing.no_tlp,
    age.umurText,
    input.pnd ?? existing.pnd,
    input.keluarga ?? existing.keluarga,
    (input.namakeluarga ?? existing.namakeluarga).trim().toUpperCase(),
    input.kd_pj ?? existing.kd_pj,
    input.no_peserta ?? existing.no_peserta,
    input.email ?? existing.email,
    input.ihs_number ?? existing.ihs_number,
    noRm
  );

  return getPasienByRM(noRm)!;
}

// ============================================================================
// REGISTRASI KUNJUNGAN (reg_periksa)
// ============================================================================

export function listRegistrasi(filters?: {
  tanggal?: string;
  kd_poli?: string;
  kd_pj?: string;
  stts?: string;
  q?: string;
}): RegPeriksa[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filters?.tanggal && filters.tanggal !== "ALL") {
    clauses.push("r.tgl_registrasi = ?");
    params.push(filters.tanggal);
  }
  if (filters?.kd_poli && filters.kd_poli !== "ALL") {
    clauses.push("r.kd_poli = ?");
    params.push(filters.kd_poli);
  }
  if (filters?.kd_pj && filters.kd_pj !== "ALL") {
    clauses.push("r.kd_pj = ?");
    params.push(filters.kd_pj);
  }
  if (filters?.stts && filters.stts !== "ALL") {
    clauses.push("r.stts = ?");
    params.push(filters.stts);
  }
  if (filters?.q && filters.q.trim()) {
    const q = `%${filters.q.trim()}%`;
    clauses.push(`(
      r.no_rawat LIKE ? OR
      r.no_rkm_medis LIKE ? OR
      p.nm_pasien LIKE ? OR
      p.no_ktp LIKE ? OR
      r.no_sep LIKE ? OR
      a.kode_antrean LIKE ?
    )`);
    params.push(q, q, q, q, q, q);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";

  return db
    .prepare(`
      SELECT
        r.*,
        p.nm_pasien, p.jk, p.tgl_lahir, p.no_ktp, p.no_tlp, p.no_peserta,
        pl.nm_poli,
        d.nm_dokter,
        pj.png_jawab,
        a.kode_antrean, a.status_panggil, a.dipanggil_pada
      FROM reg_periksa r
      JOIN pasien p ON r.no_rkm_medis = p.no_rkm_medis
      JOIN poliklinik pl ON r.kd_poli = pl.kd_poli
      JOIN dokter d ON r.kd_dokter = d.kd_dokter
      JOIN penjab pj ON r.kd_pj = pj.kd_pj
      LEFT JOIN antripoli a ON r.no_rawat = a.no_rawat
      ${where}
      ORDER BY r.tgl_registrasi DESC, r.no_rawat DESC
      LIMIT 200
    `)
    .all(...params) as unknown as RegPeriksa[];
}

export function getRegistrasiByNoRawat(noRawat: string): RegPeriksa | undefined {
  const db = getDb();
  return db
    .prepare(`
      SELECT
        r.*,
        p.nm_pasien, p.jk, p.tgl_lahir, p.no_ktp, p.no_tlp, p.no_peserta,
        pl.nm_poli,
        d.nm_dokter,
        pj.png_jawab,
        a.kode_antrean, a.status_panggil, a.dipanggil_pada
      FROM reg_periksa r
      JOIN pasien p ON r.no_rkm_medis = p.no_rkm_medis
      JOIN poliklinik pl ON r.kd_poli = pl.kd_poli
      JOIN dokter d ON r.kd_dokter = d.kd_dokter
      JOIN penjab pj ON r.kd_pj = pj.kd_pj
      LEFT JOIN antripoli a ON r.no_rawat = a.no_rawat
      WHERE r.no_rawat = ?
    `)
    .get(noRawat) as unknown as RegPeriksa | undefined;
}

export interface CreateRegistrasiInput {
  no_rkm_medis: string;
  kd_poli: string;
  kd_dokter: string;
  kd_pj: string;
  tgl_registrasi?: string;
  p_jawab?: string;
  almt_pj?: string;
  hubunganpj?: string;
  status_lanjut?: "Ralan" | "Ranap";
  keluhan_awal?: string;
  no_sep?: string;
  auto_generate_sep?: boolean;
}

export function createRegistrasi(input: CreateRegistrasiInput): RegPeriksa {
  const db = getDb();
  const pasien = getPasienByRM(input.no_rkm_medis);
  if (!pasien) throw new Error(`Pasien dengan No. RM ${input.no_rkm_medis} tidak ditemukan.`);

  const poli = db.prepare("SELECT * FROM poliklinik WHERE kd_poli = ?").get(input.kd_poli) as unknown as Poliklinik | undefined;
  if (!poli) throw new Error("Poliklinik tujuan tidak valid.");

  const dokter = db.prepare("SELECT * FROM dokter WHERE kd_dokter = ?").get(input.kd_dokter) as unknown as Dokter | undefined;
  if (!dokter) throw new Error("Dokter tujuan tidak valid.");

  const tgl = input.tgl_registrasi || getTodayISO();
  const jam = getCurrentTimeISO();

  // Check duplicate active registration same patient + same poli + same day
  const dupSameDay = db
    .prepare(
      `SELECT no_rawat FROM reg_periksa
       WHERE no_rkm_medis = ? AND kd_poli = ? AND tgl_registrasi = ? AND stts != 'Batal'`
    )
    .get(input.no_rkm_medis, input.kd_poli, tgl);
  if (dupSameDay) {
    throw new Error(
      `Pasien ${pasien.nm_pasien} sudah terdaftar aktif di ${poli.nm_poli} pada tanggal ${tgl} (No. Rawat ${dupSameDay.no_rawat}).`
    );
  }

  // Check quota for doctor on that date
  const dokterCountRow = db
    .prepare(
      `SELECT COUNT(*) as cnt FROM reg_periksa
       WHERE kd_dokter = ? AND tgl_registrasi = ? AND stts != 'Batal'`
    )
    .get(input.kd_dokter, tgl);
  if (Number(dokterCountRow?.cnt ?? 0) >= dokter.kuota_harian) {
    throw new Error(`Kuota harian ${dokter.nm_dokter} (${dokter.kuota_harian} pasien) sudah penuh untuk tanggal ${tgl}.`);
  }

  db.exec("BEGIN TRANSACTION");
  try {
    // 1. Determine Baru/Lama (global & per-poli) — exact Khanza behavior!
    const prevGlobal = db
      .prepare("SELECT COUNT(*) as cnt FROM reg_periksa WHERE no_rkm_medis = ? AND stts != 'Batal'")
      .get(input.no_rkm_medis);
    const sttsDaftar: "Baru" | "Lama" = Number(prevGlobal?.cnt ?? 0) > 0 ? "Lama" : "Baru";

    const prevPoli = db
      .prepare("SELECT COUNT(*) as cnt FROM reg_periksa WHERE no_rkm_medis = ? AND kd_poli = ? AND stts != 'Batal'")
      .get(input.no_rkm_medis, input.kd_poli);
    const statusPoli: "Baru" | "Lama" = Number(prevPoli?.cnt ?? 0) > 0 ? "Lama" : "Baru";

    // 2. Generate No. Rawat (YYYY/MM/DD/000001)
    const [yyyy, mm, dd] = tgl.split("-");
    const prefix = `${yyyy}/${mm}/${dd}/`;
    const lastRawatRow = db
      .prepare("SELECT no_rawat FROM reg_periksa WHERE no_rawat LIKE ? ORDER BY no_rawat DESC LIMIT 1")
      .get(`${prefix}%`);
    let nextRawatSeq = 1;
    if (lastRawatRow?.no_rawat) {
      const parts = String(lastRawatRow.no_rawat).split("/");
      nextRawatSeq = (parseInt(parts[3] || "0", 10) || 0) + 1;
    }
    const noRawat = `${prefix}${String(nextRawatSeq).padStart(6, "0")}`;

    // 3. Generate No. Reg (001 per poli per day)
    const lastRegRow = db
      .prepare("SELECT MAX(CAST(no_reg AS INTEGER)) as max_reg FROM reg_periksa WHERE tgl_registrasi = ? AND kd_poli = ?")
      .get(tgl, input.kd_poli);
    const nextRegSeq = (Number(lastRegRow?.max_reg ?? 0) || 0) + 1;
    const noReg = String(nextRegSeq).padStart(3, "0");
    const kodeAntrean = `${input.kd_poli}-${noReg}`;

    // 4. Calculate age & registration fee
    const age = calculateAgeDetails(pasien.tgl_lahir, tgl);
    const biayaReg = statusPoli === "Lama" ? poli.registrasilama : poli.registrasi;

    // 5. Optional SEP number (if BPJS & requested)
    let noSep = (input.no_sep || "").trim();
    if (!noSep && input.kd_pj === "BPJ" && input.auto_generate_sep) {
      const setting = getHospitalSetting();
      noSep = generateSimulatedSEP(setting.kode_ppk_bpjs, tgl, nextRawatSeq);
    }

    db.prepare(`
      INSERT INTO reg_periksa (
        no_reg, no_rawat, tgl_registrasi, jam_reg, kd_dokter, no_rkm_medis, kd_poli,
        p_jawab, almt_pj, hubunganpj, biaya_reg, stts, stts_daftar, status_lanjut,
        kd_pj, umurdaftar, sttsumur, status_bayar, status_poli, keluhan_awal, no_sep
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      noReg,
      noRawat,
      tgl,
      jam,
      input.kd_dokter,
      input.no_rkm_medis,
      input.kd_poli,
      (input.p_jawab || pasien.namakeluarga || pasien.nm_pasien).trim().toUpperCase(),
      (input.almt_pj || pasien.alamat || "-").trim(),
      input.hubunganpj || pasien.keluarga || "DIRI SENDIRI",
      biayaReg,
      "Belum",
      sttsDaftar,
      input.status_lanjut || "Ralan",
      input.kd_pj || pasien.kd_pj || "UMU",
      age.umurdaftar,
      age.sttsumur,
      "Belum Bayar",
      statusPoli,
      (input.keluhan_awal || "").trim(),
      noSep
    );

    db.prepare(`
      INSERT INTO antripoli (
        no_rawat, kd_poli, kd_dokter, no_reg, kode_antrean,
        status_panggil, dipanggil_pada, selesai_pada, loket
      ) VALUES (?, ?, ?, ?, ?, 'Menunggu', NULL, NULL, ?)
    `).run(noRawat, input.kd_poli, input.kd_dokter, noReg, kodeAntrean, poli.nm_poli);

    db.exec("COMMIT");
    return getRegistrasiByNoRawat(noRawat)!;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function updateRegistrasi(
  noRawat: string,
  patch: {
    stts?: StatusPeriksa;
    status_bayar?: "Belum Bayar" | "Sudah Bayar";
    no_sep?: string;
    keluhan_awal?: string;
  }
): RegPeriksa {
  const db = getDb();
  const existing = getRegistrasiByNoRawat(noRawat);
  if (!existing) throw new Error(`Registrasi ${noRawat} tidak ditemukan.`);

  const nextStts = patch.stts ?? existing.stts;
  const nextBayar = patch.status_bayar ?? existing.status_bayar;
  const nextSep = patch.no_sep !== undefined ? patch.no_sep.trim() : existing.no_sep;
  const nextKeluhan = patch.keluhan_awal !== undefined ? patch.keluhan_awal.trim() : existing.keluhan_awal;

  db.exec("BEGIN TRANSACTION");
  try {
    db.prepare(
      `UPDATE reg_periksa SET stts = ?, status_bayar = ?, no_sep = ?, keluhan_awal = ? WHERE no_rawat = ?`
    ).run(nextStts, nextBayar, nextSep, nextKeluhan, noRawat);

    if (patch.stts) {
      const nowIso = new Date().toISOString();
      if (patch.stts === "Batal") {
        db.prepare("UPDATE antripoli SET status_panggil = 'Batal' WHERE no_rawat = ?").run(noRawat);
      } else if (patch.stts === "Sudah") {
        db.prepare("UPDATE antripoli SET status_panggil = 'Selesai', selesai_pada = ? WHERE no_rawat = ?").run(nowIso, noRawat);
      } else if (patch.stts === "Berkas Diterima") {
        db.prepare("UPDATE antripoli SET status_panggil = 'Dilayani', dipanggil_pada = COALESCE(dipanggil_pada, ?) WHERE no_rawat = ?").run(nowIso, noRawat);
      }
    }

    db.exec("COMMIT");
    return getRegistrasiByNoRawat(noRawat)!;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

// ============================================================================
// ANTREAN POLI (antripoli)
// ============================================================================

export function listAntrean(tanggal?: string, kdPoli?: string): AntreanItem[] {
  const db = getDb();
  const tgl = tanggal || getTodayISO();
  const clauses: string[] = ["r.tgl_registrasi = ?"];
  const params: unknown[] = [tgl];

  if (kdPoli && kdPoli !== "ALL") {
    clauses.push("a.kd_poli = ?");
    params.push(kdPoli);
  }

  return db
    .prepare(`
      SELECT
        a.id, a.no_rawat, a.kd_poli, pl.nm_poli, a.kd_dokter, d.nm_dokter,
        r.no_rkm_medis, p.nm_pasien, p.jk, r.kd_pj, pj.png_jawab,
        a.no_reg, a.kode_antrean, a.status_panggil, r.stts_daftar,
        r.tgl_registrasi, r.jam_reg, a.dipanggil_pada, a.selesai_pada,
        a.loket, r.keluhan_awal
      FROM antripoli a
      JOIN reg_periksa r ON a.no_rawat = r.no_rawat
      JOIN pasien p ON r.no_rkm_medis = p.no_rkm_medis
      JOIN poliklinik pl ON a.kd_poli = pl.kd_poli
      JOIN dokter d ON a.kd_dokter = d.kd_dokter
      JOIN penjab pj ON r.kd_pj = pj.kd_pj
      WHERE ${clauses.join(" AND ")}
      ORDER BY
        CASE a.status_panggil
          WHEN 'Dipanggil' THEN 1
          WHEN 'Dilayani' THEN 2
          WHEN 'Menunggu' THEN 3
          WHEN 'Lewati' THEN 4
          WHEN 'Selesai' THEN 5
          ELSE 6
        END,
        a.kd_poli ASC,
        CAST(a.no_reg AS INTEGER) ASC
    `)
    .all(...params) as unknown as AntreanItem[];
}

export function updateAntreanAction(
  noRawat: string,
  action: "panggil" | "layani" | "selesai" | "lewati" | "menunggu" | "batal"
): AntreanItem {
  const db = getDb();
  const target = db.prepare("SELECT * FROM antripoli WHERE no_rawat = ?").get(noRawat) as
    | { kd_poli: string; no_rawat: string }
    | undefined;
  if (!target) throw new Error(`Antrean untuk No. Rawat ${noRawat} tidak ditemukan.`);

  const nowIso = new Date().toISOString();

  db.exec("BEGIN TRANSACTION");
  try {
    if (action === "panggil") {
      // Move any currently 'Dipanggil' in the same poli back to 'Dilayani' or 'Menunggu' if not completed
      db.prepare(`
        UPDATE antripoli
        SET status_panggil = 'Dilayani'
        WHERE kd_poli = ? AND status_panggil = 'Dipanggil' AND no_rawat != ?
          AND no_rawat IN (SELECT no_rawat FROM reg_periksa WHERE tgl_registrasi = (SELECT tgl_registrasi FROM reg_periksa WHERE no_rawat = ?))
      `).run(target.kd_poli, noRawat, noRawat);

      db.prepare(`UPDATE antripoli SET status_panggil = 'Dipanggil', dipanggil_pada = ? WHERE no_rawat = ?`).run(nowIso, noRawat);
    } else if (action === "layani") {
      db.prepare(`UPDATE antripoli SET status_panggil = 'Dilayani', dipanggil_pada = COALESCE(dipanggil_pada, ?) WHERE no_rawat = ?`).run(nowIso, noRawat);
      db.prepare(`UPDATE reg_periksa SET stts = 'Berkas Diterima' WHERE no_rawat = ?`).run(noRawat);
    } else if (action === "selesai") {
      db.prepare(`UPDATE antripoli SET status_panggil = 'Selesai', selesai_pada = ? WHERE no_rawat = ?`).run(nowIso, noRawat);
      db.prepare(`UPDATE reg_periksa SET stts = 'Sudah' WHERE no_rawat = ?`).run(noRawat);
    } else if (action === "lewati") {
      db.prepare(`UPDATE antripoli SET status_panggil = 'Lewati' WHERE no_rawat = ?`).run(noRawat);
    } else if (action === "menunggu") {
      db.prepare(`UPDATE antripoli SET status_panggil = 'Menunggu' WHERE no_rawat = ?`).run(noRawat);
      db.prepare(`UPDATE reg_periksa SET stts = 'Belum' WHERE no_rawat = ?`).run(noRawat);
    } else if (action === "batal") {
      db.prepare(`UPDATE antripoli SET status_panggil = 'Batal' WHERE no_rawat = ?`).run(noRawat);
      db.prepare(`UPDATE reg_periksa SET stts = 'Batal' WHERE no_rawat = ?`).run(noRawat);
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return db
    .prepare(`
      SELECT
        a.id, a.no_rawat, a.kd_poli, pl.nm_poli, a.kd_dokter, d.nm_dokter,
        r.no_rkm_medis, p.nm_pasien, p.jk, r.kd_pj, pj.png_jawab,
        a.no_reg, a.kode_antrean, a.status_panggil, r.stts_daftar,
        r.tgl_registrasi, r.jam_reg, a.dipanggil_pada, a.selesai_pada,
        a.loket, r.keluhan_awal
      FROM antripoli a
      JOIN reg_periksa r ON a.no_rawat = r.no_rawat
      JOIN pasien p ON r.no_rkm_medis = p.no_rkm_medis
      JOIN poliklinik pl ON a.kd_poli = pl.kd_poli
      JOIN dokter d ON a.kd_dokter = d.kd_dokter
      JOIN penjab pj ON r.kd_pj = pj.kd_pj
      WHERE a.no_rawat = ?
    `)
    .get(noRawat) as unknown as AntreanItem;
}

export function callNextAntreanForPoli(kdPoli: string, tanggal?: string): AntreanItem | null {
  const db = getDb();
  const tgl = tanggal || getTodayISO();
  const nextRow = db
    .prepare(`
      SELECT a.no_rawat
      FROM antripoli a
      JOIN reg_periksa r ON a.no_rawat = r.no_rawat
      WHERE r.tgl_registrasi = ? AND a.kd_poli = ? AND a.status_panggil = 'Menunggu'
      ORDER BY CAST(a.no_reg AS INTEGER) ASC
      LIMIT 1
    `)
    .get(tgl, kdPoli);

  if (!nextRow?.no_rawat) return null;
  return updateAntreanAction(String(nextRow.no_rawat), "panggil");
}

// ============================================================================
// DASHBOARD SUMMARY
// ============================================================================

export function getDashboardSummary(tanggal?: string): DashboardSummary {
  const db = getDb();
  const tgl = tanggal || getTodayISO();

  const totalPasien = Number(db.prepare("SELECT COUNT(*) as cnt FROM pasien").get()?.cnt ?? 0);

  const stats = db
    .prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN stts_daftar = 'Baru' AND stts != 'Batal' THEN 1 ELSE 0 END) as baru,
        SUM(CASE WHEN stts_daftar = 'Lama' AND stts != 'Batal' THEN 1 ELSE 0 END) as lama,
        SUM(CASE WHEN stts = 'Batal' THEN 1 ELSE 0 END) as batal,
        SUM(CASE WHEN stts != 'Batal' THEN biaya_reg ELSE 0 END) as biaya
      FROM reg_periksa
      WHERE tgl_registrasi = ?
    `)
    .get(tgl);

  const queueStats = db
    .prepare(`
      SELECT
        SUM(CASE WHEN a.status_panggil IN ('Menunggu', 'Lewati') THEN 1 ELSE 0 END) as menunggu,
        SUM(CASE WHEN a.status_panggil IN ('Dipanggil', 'Dilayani') THEN 1 ELSE 0 END) as dilayani,
        SUM(CASE WHEN a.status_panggil = 'Selesai' THEN 1 ELSE 0 END) as selesai
      FROM antripoli a
      JOIN reg_periksa r ON a.no_rawat = r.no_rawat
      WHERE r.tgl_registrasi = ?
    `)
    .get(tgl);

  const perPoli = db
    .prepare(`
      SELECT
        pl.kd_poli,
        pl.nm_poli,
        COUNT(r.no_rawat) as total,
        SUM(CASE WHEN a.status_panggil IN ('Menunggu', 'Dipanggil', 'Dilayani', 'Lewati') THEN 1 ELSE 0 END) as menunggu,
        SUM(CASE WHEN a.status_panggil = 'Selesai' THEN 1 ELSE 0 END) as selesai
      FROM poliklinik pl
      LEFT JOIN reg_periksa r ON pl.kd_poli = r.kd_poli AND r.tgl_registrasi = ? AND r.stts != 'Batal'
      LEFT JOIN antripoli a ON r.no_rawat = a.no_rawat
      WHERE pl.status = '1'
      GROUP BY pl.kd_poli, pl.nm_poli
      HAVING COUNT(r.no_rawat) > 0
      ORDER BY total DESC, pl.nm_poli ASC
    `)
    .all(tgl) as unknown as DashboardSummary["per_poli"];

  const perPenjab = db
    .prepare(`
      SELECT
        pj.kd_pj,
        pj.png_jawab,
        COUNT(r.no_rawat) as total
      FROM reg_periksa r
      JOIN penjab pj ON r.kd_pj = pj.kd_pj
      WHERE r.tgl_registrasi = ? AND r.stts != 'Batal'
      GROUP BY pj.kd_pj, pj.png_jawab
      ORDER BY total DESC
    `)
    .all(tgl) as unknown as DashboardSummary["per_penjab"];

  const antreanAktif = listAntrean(tgl).filter((a) =>
    ["Dipanggil", "Dilayani", "Menunggu"].includes(a.status_panggil)
  );

  const registrasiTerbaru = listRegistrasi({ tanggal: tgl }).slice(0, 8);

  return {
    tanggal: tgl,
    total_pasien_rm: totalPasien,
    kunjungan_hari_ini: Number(stats?.total ?? 0) - Number(stats?.batal ?? 0),
    pasien_baru_hari_ini: Number(stats?.baru ?? 0),
    pasien_lama_hari_ini: Number(stats?.lama ?? 0),
    menunggu_antrean: Number(queueStats?.menunggu ?? 0),
    sedang_dilayani: Number(queueStats?.dilayani ?? 0),
    selesai_hari_ini: Number(queueStats?.selesai ?? 0),
    batal_hari_ini: Number(stats?.batal ?? 0),
    estimasi_biaya_reg: Number(stats?.biaya ?? 0),
    per_poli: perPoli.map((x) => ({
      ...x,
      total: Number(x.total || 0),
      menunggu: Number(x.menunggu || 0),
      selesai: Number(x.selesai || 0),
    })),
    per_penjab: perPenjab.map((x) => ({ ...x, total: Number(x.total || 0) })),
    antrean_aktif: antreanAktif.slice(0, 8),
    registrasi_terbaru: registrasiTerbaru,
  };
}
