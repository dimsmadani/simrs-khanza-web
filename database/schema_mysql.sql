-- ============================================================================
-- SIMRS Khanza Web — Skema Referensi MySQL / MariaDB (Selaras SIMKES Khanza)
-- Dapat digunakan jika ingin memigrasikan dari SQLite lokal ke MySQL/MariaDB
-- ============================================================================

CREATE DATABASE IF NOT EXISTS simrs_khanza_web
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE simrs_khanza_web;

CREATE TABLE IF NOT EXISTS setting (
  id INT PRIMARY KEY DEFAULT 1,
  nama_instansi VARCHAR(100) NOT NULL,
  alamat_instansi VARCHAR(200) NOT NULL,
  kabupaten VARCHAR(60) NOT NULL,
  propinsi VARCHAR(60) NOT NULL,
  kontak VARCHAR(50) NOT NULL,
  email VARCHAR(80) NOT NULL,
  kode_ppk VARCHAR(20) NOT NULL,
  kode_ppk_bpjs VARCHAR(20) NOT NULL,
  motto VARCHAR(200) DEFAULT ''
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS set_no_rkm_medis (
  no_rkm_medis VARCHAR(15) PRIMARY KEY
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS penjab (
  kd_pj CHAR(3) PRIMARY KEY,
  png_jawab VARCHAR(50) NOT NULL,
  nama_perusahaan VARCHAR(80) DEFAULT '',
  alamat_asuransi VARCHAR(150) DEFAULT '',
  no_telp VARCHAR(40) DEFAULT '',
  status ENUM('0','1') NOT NULL DEFAULT '1'
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS poliklinik (
  kd_poli CHAR(5) PRIMARY KEY,
  nm_poli VARCHAR(60) NOT NULL,
  registrasi DOUBLE NOT NULL DEFAULT 0,
  registrasilama DOUBLE NOT NULL DEFAULT 0,
  status ENUM('0','1') NOT NULL DEFAULT '1'
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS dokter (
  kd_dokter VARCHAR(20) PRIMARY KEY,
  nm_dokter VARCHAR(80) NOT NULL,
  jk ENUM('L','P') NOT NULL DEFAULT 'L',
  nm_sps VARCHAR(60) DEFAULT '',
  no_ijn_praktek VARCHAR(60) DEFAULT '',
  kd_poli CHAR(5) NOT NULL,
  no_telp VARCHAR(30) DEFAULT '',
  kuota_harian INT NOT NULL DEFAULT 40,
  jam_praktek VARCHAR(50) DEFAULT '08:00 - 14:00',
  status ENUM('0','1') NOT NULL DEFAULT '1',
  CONSTRAINT fk_dokter_poli FOREIGN KEY (kd_poli) REFERENCES poliklinik(kd_poli)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pasien (
  no_rkm_medis VARCHAR(15) PRIMARY KEY,
  nm_pasien VARCHAR(80) NOT NULL,
  no_ktp VARCHAR(20) DEFAULT '',
  jk ENUM('L','P') NOT NULL,
  tmp_lahir VARCHAR(40) DEFAULT '',
  tgl_lahir DATE NOT NULL,
  nm_ibu VARCHAR(60) DEFAULT '-',
  alamat VARCHAR(200) DEFAULT '',
  kelurahan VARCHAR(60) DEFAULT '',
  kecamatan VARCHAR(60) DEFAULT '',
  kabupaten VARCHAR(60) DEFAULT '',
  gol_darah ENUM('A','B','AB','O','-') NOT NULL DEFAULT '-',
  pekerjaan VARCHAR(60) DEFAULT '',
  stts_nikah ENUM('BELUM MENIKAH','MENIKAH','JANDA','DUDA') NOT NULL DEFAULT 'BELUM MENIKAH',
  agama VARCHAR(25) NOT NULL DEFAULT 'ISLAM',
  tgl_daftar DATE NOT NULL,
  no_tlp VARCHAR(40) DEFAULT '',
  umur VARCHAR(30) DEFAULT '',
  pnd VARCHAR(15) DEFAULT '-',
  keluarga ENUM('AYAH','IBU','ISTRI','SUAMI','SAUDARA','DIRI SENDIRI') DEFAULT 'DIRI SENDIRI',
  namakeluarga VARCHAR(80) DEFAULT '',
  kd_pj CHAR(3) NOT NULL,
  no_peserta VARCHAR(30) DEFAULT '',
  email VARCHAR(80) DEFAULT '',
  ihs_number VARCHAR(40) DEFAULT '',
  INDEX idx_pasien_nama (nm_pasien),
  INDEX idx_pasien_ktp (no_ktp),
  INDEX idx_pasien_peserta (no_peserta),
  CONSTRAINT fk_pasien_penjab FOREIGN KEY (kd_pj) REFERENCES penjab(kd_pj)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reg_periksa (
  no_reg VARCHAR(8) NOT NULL,
  no_rawat VARCHAR(20) PRIMARY KEY,
  tgl_registrasi DATE NOT NULL,
  jam_reg TIME NOT NULL,
  kd_dokter VARCHAR(20) NOT NULL,
  no_rkm_medis VARCHAR(15) NOT NULL,
  kd_poli CHAR(5) NOT NULL,
  p_jawab VARCHAR(100) DEFAULT '',
  almt_pj VARCHAR(200) DEFAULT '',
  hubunganpj VARCHAR(30) DEFAULT '',
  biaya_reg DOUBLE NOT NULL DEFAULT 0,
  stts ENUM('Belum','Berkas Diterima','Sudah','Batal','Dirujuk','Dirawat') NOT NULL DEFAULT 'Belum',
  stts_daftar ENUM('Baru','Lama') NOT NULL DEFAULT 'Baru',
  status_lanjut ENUM('Ralan','Ranap') NOT NULL DEFAULT 'Ralan',
  kd_pj CHAR(3) NOT NULL,
  umurdaftar INT NOT NULL DEFAULT 0,
  sttsumur ENUM('Th','Bl','Hr') NOT NULL DEFAULT 'Th',
  status_bayar ENUM('Belum Bayar','Sudah Bayar') NOT NULL DEFAULT 'Belum Bayar',
  status_poli ENUM('Baru','Lama') NOT NULL DEFAULT 'Baru',
  keluhan_awal VARCHAR(255) DEFAULT '',
  no_sep VARCHAR(40) DEFAULT '',
  INDEX idx_reg_tanggal (tgl_registrasi),
  INDEX idx_reg_rm (no_rkm_medis),
  INDEX idx_reg_poli_dokter (tgl_registrasi, kd_poli, kd_dokter),
  CONSTRAINT fk_reg_pasien FOREIGN KEY (no_rkm_medis) REFERENCES pasien(no_rkm_medis),
  CONSTRAINT fk_reg_poli FOREIGN KEY (kd_poli) REFERENCES poliklinik(kd_poli),
  CONSTRAINT fk_reg_dokter FOREIGN KEY (kd_dokter) REFERENCES dokter(kd_dokter),
  CONSTRAINT fk_reg_penjab FOREIGN KEY (kd_pj) REFERENCES penjab(kd_pj)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS antripoli (
  id INT AUTO_INCREMENT PRIMARY KEY,
  no_rawat VARCHAR(20) NOT NULL UNIQUE,
  kd_poli CHAR(5) NOT NULL,
  kd_dokter VARCHAR(20) NOT NULL,
  no_reg VARCHAR(8) NOT NULL,
  kode_antrean VARCHAR(20) NOT NULL,
  status_panggil ENUM('Menunggu','Dipanggil','Dilayani','Selesai','Lewati','Batal') NOT NULL DEFAULT 'Menunggu',
  dipanggil_pada DATETIME NULL,
  selesai_pada DATETIME NULL,
  loket VARCHAR(60) DEFAULT '',
  INDEX idx_antri_poli_status (kd_poli, status_panggil),
  CONSTRAINT fk_antri_reg FOREIGN KEY (no_rawat) REFERENCES reg_periksa(no_rawat) ON DELETE CASCADE
) ENGINE=InnoDB;
