import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getCurrentTimeISO(): string {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatTanggalIndo(isoDate: string): string {
  if (!isoDate) return "-";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const bulan = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  const m = parseInt(parts[1], 10);
  if (Number.isNaN(m) || m < 1 || m > 12) return isoDate;
  return `${parts[2]} ${bulan[m - 1]} ${parts[0]}`;
}

export function calculateAgeDetails(tglLahir: string, refDateStr?: string): {
  umurText: string;
  umurdaftar: number;
  sttsumur: "Th" | "Bl" | "Hr";
} {
  const birth = new Date(`${tglLahir}T00:00:00`);
  const ref = refDateStr ? new Date(`${refDateStr}T00:00:00`) : new Date();

  if (Number.isNaN(birth.getTime()) || birth > ref) {
    return { umurText: "0 Th 0 Bl 0 Hr", umurdaftar: 0, sttsumur: "Hr" };
  }

  let years = ref.getFullYear() - birth.getFullYear();
  let months = ref.getMonth() - birth.getMonth();
  let days = ref.getDate() - birth.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(ref.getFullYear(), ref.getMonth(), 0).getDate();
    days += prevMonthLastDay;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const umurText = `${years} Th ${months} Bl ${days} Hr`;

  if (years > 0) {
    return { umurText, umurdaftar: years, sttsumur: "Th" };
  }
  if (months > 0) {
    return { umurText, umurdaftar: months, sttsumur: "Bl" };
  }
  return { umurText, umurdaftar: days, sttsumur: "Hr" };
}

export function formatNoRM(num: number): string {
  return String(num).padStart(6, "0");
}

export function generateSimulatedSEP(kodePpkBpjs: string, dateIso: string, seq: number): string {
  const cleanPpk = (kodePpkBpjs || "0114R001").slice(0, 8).toUpperCase();
  const [yyyy, mm] = dateIso.split("-");
  const yy = (yyyy || "2026").slice(-2);
  const seqStr = String(seq).padStart(6, "0");
  return `${cleanPpk}${mm || "01"}${yy}V${seqStr}`;
}
