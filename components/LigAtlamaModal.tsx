"use client";

import { useEffect, useMemo } from "react";
import type { RankKademe } from "@/lib/types";
import { sfxVictory } from "@/lib/sfx";
import { HAPTIK, titret } from "@/lib/haptik";

export type LigAtlama = {
  rank: RankKademe;
  avatarlar: { emoji: string; etiket: string }[];
};

const RENKLER = ["#f59e0b", "#10b981", "#38bdf8", "#a855f7", "#ef4444", "#eab308"];

export default function LigAtlamaModal({ veri, onKapat }: { veri: LigAtlama; onKapat: () => void }) {
  useEffect(() => {
    sfxVictory();
    titret([30, 40, 30, 40, 60]);
    void HAPTIK;
  }, []);

  const parcalar = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => ({
        id: i,
        sol: Math.random() * 100,
        sure: 2.4 + Math.random() * 2,
        gecikme: Math.random() * 1.2,
        renk: RENKLER[i % RENKLER.length],
      })),
    [],
  );

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center overflow-hidden bg-black/70 p-5 backdrop-blur-sm"
      onClick={onKapat}
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {parcalar.map((p) => (
          <span
            key={p.id}
            className="konfeti"
            style={{
              left: `${p.sol}%`,
              background: p.renk,
              ["--sure" as string]: `${p.sure}s`,
              ["--gecikme" as string]: `${p.gecikme}s`,
            }}
          />
        ))}
      </div>

      <div
        className="glass-card animate-pop relative w-full max-w-sm rounded-3xl p-6 text-center shadow-2xl ring-1 ring-border"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Lig atladın!</p>
        <div
          className="mx-auto mt-3 grid h-24 w-24 place-items-center rounded-3xl text-5xl ring-2"
          style={{ background: `${veri.rank.renk}22`, boxShadow: `0 0 40px ${veri.rank.renk}55`, borderColor: veri.rank.renk }}
        >
          {veri.rank.ikon}
        </div>
        <h2 className="mt-3 font-serif text-2xl font-extrabold text-card-foreground" style={{ color: veri.rank.renk }}>
          {veri.rank.ad}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Yeni rütben: {veri.rank.min} EP ve üzeri.</p>

        {veri.avatarlar.length > 0 && (
          <div className="mt-4 rounded-2xl bg-muted/40 p-3 ring-1 ring-border">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">Yeni avatar açıldı</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              {veri.avatarlar.map((a) => (
                <div key={a.etiket} className="flex flex-col items-center gap-1">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-card text-2xl ring-1 ring-border">
                    {a.emoji}
                  </span>
                  <span className="text-xs font-semibold text-muted-foreground">{a.etiket}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Profilinden seçebilirsin.</p>
          </div>
        )}

        <button
          onClick={onKapat}
          className="mt-5 w-full rounded-2xl bg-primary py-3 text-sm font-bold text-primary-foreground shadow-md active:scale-[0.98]"
        >
          Harika!
        </button>
      </div>
    </div>
  );
}
