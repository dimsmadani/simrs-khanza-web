"use client";

import type { StatusPanggil, StatusPeriksa } from "@/types/simrs";
import { cn } from "@/lib/format";

export function StatusPeriksaBadge({ status }: { status: StatusPeriksa }) {
  const dots: Record<StatusPeriksa, string> = {
    Belum: "bg-amber-600",
    "Berkas Diterima": "bg-sky-600",
    Sudah: "bg-emerald-600",
    Batal: "bg-red-600",
    Dirujuk: "bg-violet-600",
    Dirawat: "bg-indigo-600",
  };
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-zinc-900/10 bg-zinc-50 px-2 py-0.5 text-xs font-normal text-zinc-700">
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dots[status] || "bg-zinc-400")} />
      <span>{status}</span>
    </span>
  );
}

export function StatusPanggilBadge({ status }: { status?: StatusPanggil }) {
  const s = status || "Menunggu";
  const isCalled = s === "Dipanggil";
  const dots: Record<StatusPanggil, string> = {
    Menunggu: "bg-amber-600",
    Dipanggil: "bg-white",
    Dilayani: "bg-sky-600",
    Selesai: "bg-emerald-600",
    Lewati: "bg-zinc-500",
    Batal: "bg-red-600",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-xs font-medium",
        isCalled
          ? "border-[#9a004e] bg-[#b8005e] text-white"
          : "border-zinc-900/10 bg-white text-zinc-700"
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dots[s])} />
      <span>{s}</span>
    </span>
  );
}

export function PenjabBadge({ kdPj, label }: { kdPj: string; label?: string }) {
  const dotColor =
    kdPj === "BPJ"
      ? "bg-emerald-600"
      : kdPj === "UMU"
        ? "bg-zinc-400"
        : "bg-sky-600";
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-zinc-900/10 bg-zinc-50 px-2 py-0.5 text-xs font-normal text-zinc-700">
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotColor)} />
      <span>{label || kdPj}</span>
    </span>
  );
}

export function DaftarBadge({ status }: { status: "Baru" | "Lama" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[5px] border px-1.5 py-0.5 text-xs font-normal",
        status === "Baru"
          ? "border-emerald-700/20 bg-emerald-50 text-emerald-800"
          : "border-zinc-900/10 bg-zinc-100 text-zinc-600"
      )}
    >
      {status}
    </span>
  );
}

export function KodeMedisTag({
  code,
  active = false,
}: {
  code: string;
  active?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 font-mono text-xs font-medium tabular-nums",
        active
          ? "border-[#b8005e]/30 bg-[#fdf2f8] text-[#9a004e]"
          : "border-zinc-900/12 bg-zinc-50 text-zinc-900"
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full shrink-0",
          active ? "bg-[#b8005e]" : "bg-zinc-400"
        )}
      />
      <span>{code}</span>
    </span>
  );
}
