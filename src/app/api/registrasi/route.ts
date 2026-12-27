import { NextRequest, NextResponse } from "next/server";
import { createRegistrasi, listRegistrasi } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = listRegistrasi({
      tanggal: sp.get("tanggal") || undefined,
      kd_poli: sp.get("kd_poli") || undefined,
      kd_pj: sp.get("kd_pj") || undefined,
      stts: sp.get("stts") || undefined,
      q: sp.get("q") || undefined,
    });
    return NextResponse.json({ data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat daftar registrasi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const reg = createRegistrasi(body);
    return NextResponse.json({ data: reg }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal membuat registrasi kunjungan.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
