import { NextRequest, NextResponse } from "next/server";
import { getPasienByRM, getPasienHistory, updatePasien } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ no_rm: string }> }
) {
  try {
    const { no_rm } = await context.params;
    const pasien = getPasienByRM(no_rm);
    if (!pasien) {
      return NextResponse.json({ error: `Pasien No. RM ${no_rm} tidak ditemukan.` }, { status: 404 });
    }
    const riwayat = getPasienHistory(no_rm);
    return NextResponse.json({ data: pasien, riwayat });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat detail pasien.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ no_rm: string }> }
) {
  try {
    const { no_rm } = await context.params;
    const body = await request.json();
    const updated = updatePasien(no_rm, body);
    return NextResponse.json({ data: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memperbarui data pasien.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
