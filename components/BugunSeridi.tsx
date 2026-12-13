"use client";

import { Play } from "lucide-react";
import type { CalismaDurumu } from "@/lib/calisma";

const R = 17;
const CEVRE = 2 * Math.PI * R;

export default function BugunSeridi({
  durum,
  onDeste,
}: {
  durum: CalismaDurumu;
  onDeste: () => void;
}) {
  const { bugun, hedef, seri, kalanGun, desteSayisi } = durum;
  const oran = Math.min(1, bugun / hedef);
  const tamam = bugun >= hedef;

  const alt = [
    seri > 0 ? `🔥 ${seri} gün seri` : "Bugün seriyi başlat",
    kalanGun !== null ? `YKS'ye ${kalanGun} gün` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="mb-2 shrink-0 flex items-center gap-3 rounded-2xl bg-card border border-border/80 p-2.5 shadow-sm">
      <div className="relative h-11 w-11 shrink-0" aria-label={`Bugün ${bugun} / ${hedef} kart`}>
        <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
          <circle cx="22" cy="22" r={R} fill="none" strokeWidth="4" className="stroke-muted" />
          <circle
            cx="22"
            cy="22"
            r={R}
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            className={tamam ? "stroke-emerald-500" : "stroke-primary"}
            strokeDasharray={CEVRE}
            strokeDashoffset={CEVRE * (1 - oran)}
            style={{ transition: "stroke-dashoffset .5s ease-out" }}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center text-xs font-extrabold tabular-nums text-card-foreground">
          {tamam ? "✓" : bugun}
        </span>
      </div>

      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-sm font-bold text-card-foreground">
          {tamam ? "Günlük hedef tamam! 🎉" : `Bugün ${bugun}/${hedef} kart`}
        </p>
        <p className="truncate text-xs text-muted-foreground">{alt}</p>
      </div>

      <button
        onClick={onDeste}
        disabled={desteSayisi === 0}
        className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground shadow-md transition hover:brightness-110 active:scale-[0.97] disabled:opacity-50"
      >
        <Play className="h-3.5 w-3.5" fill="currentColor" />
        {desteSayisi === 0 ? "Hepsi tamam" : `Bugünün Destesi · ${desteSayisi}`}
      </button>
    </div>
  );
}
