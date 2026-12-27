import { NextRequest, NextResponse } from "next/server";
import { updateRegistrasi } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { no_rawat, stts, status_bayar, no_sep, keluhan_awal } = body || {};
    if (!no_rawat) {
      return NextResponse.json({ error: "Parameter no_rawat wajib disertakan." }, { status: 400 });
    }
    const updated = updateRegistrasi(no_rawat, { stts, status_bayar, no_sep, keluhan_awal });
    return NextResponse.json({ data: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memperbarui registrasi.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
