import { NextRequest, NextResponse } from "next/server";
import { getDashboardSummary, getHospitalSetting } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const tanggal = request.nextUrl.searchParams.get("tanggal") || undefined;
    const summary = getDashboardSummary(tanggal);
    const setting = getHospitalSetting();
    return NextResponse.json({ summary, setting });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat dashboard.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
