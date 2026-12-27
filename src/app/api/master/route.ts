import { NextRequest, NextResponse } from "next/server";
import {
  getHospitalSetting,
  listDokter,
  listPenjab,
  listPoliklinik,
  updateHospitalSetting,
  upsertDokter,
  upsertPenjab,
  upsertPoliklinik,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const onlyActive = request.nextUrl.searchParams.get("active") === "1";
    const poliklinik = listPoliklinik(onlyActive);
    const dokter = listDokter(undefined, onlyActive);
    const penjab = listPenjab(onlyActive);
    const setting = getHospitalSetting();
    return NextResponse.json({ poliklinik, dokter, penjab, setting });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat master data.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { entity, payload } = body || {};

    if (entity === "poliklinik") {
      if (!payload?.kd_poli || !payload?.nm_poli) {
        return NextResponse.json({ error: "Kode dan nama poliklinik wajib diisi." }, { status: 400 });
      }
      const data = upsertPoliklinik(payload);
      return NextResponse.json({ data });
    }

    if (entity === "dokter") {
      if (!payload?.kd_dokter || !payload?.nm_dokter || !payload?.kd_poli) {
        return NextResponse.json({ error: "Kode dokter, nama dokter, dan poliklinik wajib diisi." }, { status: 400 });
      }
      const data = upsertDokter(payload);
      return NextResponse.json({ data });
    }

    if (entity === "penjab") {
      if (!payload?.kd_pj || !payload?.png_jawab) {
        return NextResponse.json({ error: "Kode dan nama penjamin wajib diisi." }, { status: 400 });
      }
      const data = upsertPenjab(payload);
      return NextResponse.json({ data });
    }

    if (entity === "setting") {
      const data = updateHospitalSetting(payload || {});
      return NextResponse.json({ data });
    }

    return NextResponse.json({ error: "Entity master tidak valid." }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menyimpan master data.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
