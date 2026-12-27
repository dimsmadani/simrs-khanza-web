# SIMRS Khanza Web — Modern Hospital Registration, Queue & Medical Records

A modern web-based **Hospital Management Information System (SIMRS)** built with **Next.js 15, React 19, TypeScript, Tailwind CSS, and SQLite**, designed around the core workflow and database schema of Indonesia's **SIMRS Khanza / SIMKES Khanza**.

## Key Features
1. **Daily Operations Dashboard (`/`):** Real-time visit KPIs (new vs returning patients, waiting/in-service/completed counts, registration revenue), clinic distribution charts, and payer breakdown (BPJS Kesehatan, General, Insurance).
2. **Outpatient Registration Desk (`/pendaftaran`):** Instant patient search (MRN, Name, NIK, BPJS number), auto-generated Khanza-format `No. Rawat` (`YYYY/MM/DD/000001`) and clinic queue codes (`INT-001`, `ANA-002`), BPJS SEP simulation readiness, and printable registration/queue slips.
3. **Patient Master Records (`/pasien`):** 6-digit Medical Record Number (`set_no_rkm_medis`) auto-counter aligned with Khanza's `pasien` table (NIK, BPJS, SATUSEHAT IHS ID), full visit history (`reg_periksa`), and printable patient ID cards.
4. **Queue Control (`/antrean`) & Waiting Room TV Display (`/display-antrean`):** Per-clinic queue calling with Indonesian voice announcements (Web Speech API) and auto-refreshing full-screen waiting-room display mode.
5. **Hospital Master Data (`/master`):** Manage clinics & tariffs (`poliklinik`), doctors & quotas (`dokter`), payers (`penjab`), and hospital profile (`setting`).

## Tech Stack
- **Frontend & API:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Lucide Icons
- **Database:** SQLite (auto-initialized & seeded at `data/simrs_khanza.db` on first run) + MySQL/MariaDB reference DDL in `database/schema_mysql.sql`

## Quick Start
```bash
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.
