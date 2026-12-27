"use client";

import React from "react";

export function KhanzaWallpaper() {
  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
      style={{
        background:
          "linear-gradient(135deg, #f7fee9 0%, #e7f8cb 35%, #d6f1ab 68%, #effad6 100%)",
      }}
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="wave1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#bce874" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#e9f9c8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#9cd84e" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="wave2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
            <stop offset="55%" stopColor="#c9ef8b" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#a7dd56" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="ribbon" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#9ad348" stopOpacity="0.45" />
            <stop offset="40%" stopColor="#ffffff" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#b5e56a" stopOpacity="0.45" />
          </linearGradient>
          <radialGradient id="bubbleGlow" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
            <stop offset="35%" stopColor="#e9fac8" stopOpacity="0.35" />
            <stop offset="78%" stopColor="#9ed352" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#72aa2c" stopOpacity="0.45" />
          </radialGradient>
        </defs>

        {/* Soft organic sweeping curves inspired by classic SIMRS Khanza */}
        <path
          d="M-40,180 C240,60 520,380 860,210 C1140,70 1320,160 1500,80 L1500,460 C1220,560 920,360 600,490 C320,605 110,510 -40,560 Z"
          fill="url(#wave1)"
        />
        <path
          d="M-60,640 C260,460 540,700 940,540 C1210,430 1360,520 1520,430 L1520,940 L-60,940 Z"
          fill="url(#wave2)"
        />
        <path
          d="M-40,420 C280,290 640,580 1050,390 C1260,290 1390,340 1500,290 L1500,350 C1360,415 1210,365 980,470 C620,635 280,375 -40,490 Z"
          fill="url(#ribbon)"
        />
        {/* Vertical subtle ribbon accent on left */}
        <path
          d="M460,-20 C520,210 380,450 320,640 C370,450 480,220 430,-20 Z"
          fill="#9cd84b"
          fillOpacity="0.38"
        />

        {/* Glossy water droplets / bubbles */}
        <g>
          <circle cx="980" cy="690" r="88" fill="url(#bubbleGlow)" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="2" />
          <ellipse cx="950" cy="650" rx="28" ry="15" transform="rotate(-28 950 650)" fill="#ffffff" fillOpacity="0.72" />

          <circle cx="1360" cy="560" r="46" fill="url(#bubbleGlow)" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.5" />
          <ellipse cx="1345" cy="542" rx="14" ry="8" transform="rotate(-25 1345 542)" fill="#ffffff" fillOpacity="0.75" />

          <circle cx="1160" cy="790" r="24" fill="url(#bubbleGlow)" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.2" />
          <circle cx="1152" cy="781" r="6" fill="#ffffff" fillOpacity="0.75" />

          <circle cx="1235" cy="680" r="14" fill="url(#bubbleGlow)" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1" />
          <circle cx="145" cy="340" r="64" fill="url(#bubbleGlow)" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.5" />
          <ellipse cx="122" cy="315" rx="19" ry="10" transform="rotate(-30 122 315)" fill="#ffffff" fillOpacity="0.6" />
        </g>
      </svg>
    </div>
  );
}

export function KhanzaHospitalEmblem({
  namaInstansi,
  alamat,
}: {
  namaInstansi: string;
  alamat?: string;
}) {
  return (
    <div className="flex items-center gap-3.5 select-none">
      {/* Classic Khanza-inspired emblem (colorful cube cradled by hands) */}
      <div className="relative h-14 w-14 shrink-0">
        <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-sm">
          {/* Cradling hands */}
          <path
            d="M8 38 C10 49 20 56 30 57 L30 50 C22 49 16 44 14 36 Z"
            fill="#1e4e68"
          />
          <path
            d="M56 38 C54 49 44 56 34 57 L34 50 C42 49 48 44 50 36 Z"
            fill="#1e4e68"
          />
          <path
            d="M15 35 C18 44 24 49 31 50 L31 45 C26 44 21 40 19 33 Z"
            fill="#3b82a6"
          />
          <path
            d="M49 35 C46 44 40 49 33 50 L33 45 C38 44 43 40 45 33 Z"
            fill="#3b82a6"
          />
          {/* Isometric 3D medical cube */}
          <polygon points="32,8 48,17 32,26 16,17" fill="#0ea5e9" />
          <polygon points="16,17 32,26 32,43 16,34" fill="#e11d48" />
          <polygon points="48,17 32,26 32,43 48,34" fill="#7c3aed" />
          {/* Medical cross on top */}
          <path d="M29,14 h6 v2 h-2 v2 h-2 v-2 h-2 z" fill="#ffffff" />
          <circle cx="24" cy="30" r="3" fill="#ffffff" fillOpacity="0.9" />
          <path d="M37,29 l4,-2 l0,7 l-4,2 z" fill="#ffffff" fillOpacity="0.85" />
        </svg>
      </div>
      <div>
        <div className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900 leading-tight">
          {namaInstansi || "RSU Madani"}
        </div>
        {alamat ? (
          <div className="text-xs font-normal text-zinc-700 mt-1">{alamat}</div>
        ) : null}
      </div>
    </div>
  );
}
