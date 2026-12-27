import { NextRequest, NextResponse } from "next/server";
import { createPasien, listPasien, previewNextNoRM } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get("q") || undefined;
    const kdPj = request.nextUrl.searchParams.get("kd_pj") || undefined;
    const limitParam = parseInt(request.nextUrl.searchParams.get("limit") || "100", 10);
    const limit = Number.isNaN(limitParam) ? 100 : Math.min(Math.max(limitParam, 1), 500);

    const data = listPasien(q, kdPj, limit);
    const next_rm = previewNextNoRM();
    return NextResponse.json({ data, next_rm });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat data pasien.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const pasien = createPasien(body);
    return NextResponse.json({ data: pasien, next_rm: previewNextNoRM() }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menyimpan data pasien.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
