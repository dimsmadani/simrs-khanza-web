import { NextRequest, NextResponse } from "next/server";
import { callNextAntreanForPoli, getHospitalSetting, listAntrean, updateAntreanAction } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const tanggal = request.nextUrl.searchParams.get("tanggal") || undefined;
    const kdPoli = request.nextUrl.searchParams.get("kd_poli") || undefined;
    const data = listAntrean(tanggal, kdPoli);
    const setting = getHospitalSetting();
    return NextResponse.json({ data, setting });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat data antrean.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, no_rawat, kd_poli, tanggal } = body || {};

    if (action === "panggil_berikutnya") {
      if (!kd_poli) {
        return NextResponse.json({ error: "Kode poliklinik wajib dipilih." }, { status: 400 });
      }
      const called = callNextAntreanForPoli(kd_poli, tanggal);
      if (!called) {
        return NextResponse.json(
          { error: "Tidak ada pasien dengan status Menunggu pada poliklinik ini." },
          { status: 404 }
        );
      }
      return NextResponse.json({ data: called });
    }

    if (!no_rawat || !action) {
      return NextResponse.json({ error: "Parameter no_rawat dan action wajib diisi." }, { status: 400 });
    }

    const allowed = ["panggil", "layani", "selesai", "lewati", "menunggu", "batal"] as const;
    if (!allowed.includes(action)) {
      return NextResponse.json({ error: `Aksi antrean '${action}' tidak dikenal.` }, { status: 400 });
    }

    const updated = updateAntreanAction(no_rawat, action);
    return NextResponse.json({ data: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memperbarui status antrean.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
