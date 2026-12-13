"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { rozetDurumlari, type RozetDurum } from "@/lib/rozetler";
import { ustalikHesapla, type DonemUstalik } from "@/lib/ustalik";

export default function GelisimModal({ onKapat }: { onKapat: () => void }) {
  const [rozetler, setRozetler] = useState<RozetDurum[]>([]);
  const [seri, setSeri] = useState(0);
  const [donemler, setDonemler] = useState<DonemUstalik[]>([]);

  useEffect(() => {
    const r = rozetDurumlari();
    setRozetler(r.liste);
    setSeri(r.seri);
    setDonemler(ustalikHesapla());
  }, []);

  const acilan = rozetler.filter((r) => r.acik).length;
  const baslanan = donemler.filter((d) => d.toplam > 0);
  const zayif = baslanan.length ? [...baslanan].sort((a, b) => a.yuzde - b.yuzde)[0] : null;
  const herhangiCalisildi = donemler.some((d) => d.gorulen > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-5 backdrop-blur-sm"
      onClick={onKapat}
    >
      <div
        className="glass-card animate-pop max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl p-5 shadow-2xl ring-1 ring-border"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between">
          <div>
            <h2 className="font-serif text-lg font-bold text-card-foreground">Gelişimin</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {seri > 0 ? `🔥 ${seri} gün seri · ` : ""}
              {acilan}/{rozetler.length} rozet
            </p>
          </div>
          <button onClick={onKapat} className="shrink-0 text-muted-foreground hover:text-primary" aria-label="Kapat">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Dönem ustalığı */}
        <h3 className="text-xs font-bold uppercase tracking-wider text-primary">Dönem ustalığı</h3>
        {zayif && herhangiCalisildi && (
          <p className="mt-1.5 rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-400 ring-1 ring-amber-500/25">
            Önce buraya yüklen: {zayif.donem} (%{zayif.yuzde})
          </p>
        )}
        <div className="mt-2 space-y-2.5">
          {donemler.map((d) => (
            <div key={d.donem}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="min-w-0 truncate text-sm font-semibold text-card-foreground">{d.donem}</span>
                <span className="shrink-0 text-xs font-bold text-muted-foreground">
                  {d.unvan} · %{d.yuzde}
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full transition-[width] duration-500 ${
                    d.yuzde >= 80 ? "bg-emerald-500" : d.yuzde >= 50 ? "bg-sky-400" : "bg-amber-500"
                  }`}
                  style={{ width: `${d.yuzde}%` }}
                />
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {d.gorulen}/{d.toplam} kart görüldü · {d.kutu3} tanesi Kutu 3
              </p>
            </div>
          ))}
        </div>

        {/* Rozetler */}
        <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-primary">Rozetler</h3>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {rozetler.map((r) => (
            <div
              key={r.id}
              className={`rounded-xl p-2.5 ring-1 ${
                r.acik ? "bg-amber-500/10 ring-amber-500/35" : "bg-muted/30 ring-border"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`text-2xl leading-none ${r.acik ? "" : "opacity-40 grayscale"}`}>{r.ikon}</span>
                <p className="min-w-0 text-sm font-bold leading-tight text-card-foreground">{r.ad}</p>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{r.aciklama}</p>
              {r.acik ? (
                <p className="mt-1 text-xs font-bold text-emerald-500">Kazanıldı ✓</p>
              ) : (
                <>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary/70"
                      style={{ width: `${Math.round((r.deger_ / r.hedef) * 100)}%` }}
                    />
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-muted-foreground">
                    {r.deger_}/{r.hedef}
                  </p>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
