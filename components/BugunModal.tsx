"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Gift, Layers, NotebookPen, Swords, X, Zap } from "lucide-react";
import {
  BONUS_ODUL,
  bonusHazirMi,
  bonusOdulAl,
  gorevOdulAl,
  gunlukGorevleriGetir,
  type GorevTuru,
  type GunlukGorevState,
} from "@/lib/gunlukGorevler";
import { CALISMA_EP_LIMIT, bugunCalismaEP, epVer } from "@/lib/ep";
import { sfxVictory } from "@/lib/sfx";
import { HAPTIK, titret } from "@/lib/haptik";
import { calisildi } from "@/lib/rozetler";

type HedefMod = "kart" | "test" | "duelo";

const GOREV_MODU: Record<GorevTuru, HedefMod> = {
  cards_10: "kart",
  test_1: "test",
  ranked_win: "duelo",
  streak_3: "duelo",
  duel_3: "duelo",
  score_100: "duelo",
  correct_10: "duelo",
};

const MOD_BILGI: Record<HedefMod, { etiket: string; Ikon: typeof Layers }> = {
  kart: { etiket: "Kartlara git", Ikon: Layers },
  test: { etiket: "Teste git", Ikon: NotebookPen },
  duelo: { etiket: "Düelloya git", Ikon: Swords },
};

/** Başlıktaki rozet için: alınmayı bekleyen ödül sayısı (görevler + sandık) */
export function useBekleyenGorev(): number {
  const [sayi, setSayi] = useState(0);
  useEffect(() => {
    const yenile = () => {
      const s = gunlukGorevleriGetir();
      const bekleyen = s.gorevler.filter((g) => s.durumlar[g.tur]?.tamamlandi && !s.durumlar[g.tur]?.odulAlindi).length;
      setSayi(bekleyen + (bonusHazirMi(s) ? 1 : 0));
    };
    yenile();
    window.addEventListener("gorevGuncellendi", yenile);
    window.addEventListener("focus", yenile);
    return () => {
      window.removeEventListener("gorevGuncellendi", yenile);
      window.removeEventListener("focus", yenile);
    };
  }, []);
  return sayi;
}

export default function BugunModal({
  onKapat,
  onGit,
}: {
  onKapat: () => void;
  onGit: (mod: HedefMod) => void;
}) {
  const [state, setState] = useState<GunlukGorevState | null>(null);
  const [calismaEP, setCalismaEP] = useState(0);

  const yenile = useCallback(() => {
    setState(gunlukGorevleriGetir());
    setCalismaEP(bugunCalismaEP());
  }, []);

  useEffect(() => {
    yenile();
    window.addEventListener("gorevGuncellendi", yenile);
    return () => window.removeEventListener("gorevGuncellendi", yenile);
  }, [yenile]);

  if (!state) return null;
  const alinan = state.gorevler.filter((g) => state.durumlar[g.tur]?.odulAlindi).length;
  const bonusHazir = bonusHazirMi(state);

  const al = (tur: GorevTuru) => {
    const { odul } = gorevOdulAl(tur);
    if (odul > 0) {
      epVer(odul);
      titret(HAPTIK.dogru);
    }
    yenile();
  };

  const sandikAc = () => {
    const { odul } = bonusOdulAl();
    if (odul > 0) {
      epVer(odul);
      calisildi("sandik");
      sfxVictory();
      titret(HAPTIK.kaptim);
    }
    yenile();
  };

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
            <h2 className="font-serif text-lg font-bold text-card-foreground">Bugün</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Üç görevi bitir, sandığı aç. EP doğrudan lig ilerlemene eklenir.
            </p>
          </div>
          <button onClick={onKapat} className="shrink-0 text-muted-foreground hover:text-primary" aria-label="Kapat">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2">
          {state.gorevler.map((g) => {
            const d = state.durumlar[g.tur];
            if (!d) return null;
            const yuzde = Math.min(100, Math.round((d.ilerleme / g.hedef) * 100));
            const hazir = d.tamamlandi && !d.odulAlindi;
            const mod = MOD_BILGI[GOREV_MODU[g.tur]];
            return (
              <div
                key={g.tur}
                className={`rounded-xl p-3 ring-1 ${
                  hazir ? "bg-emerald-500/10 ring-emerald-500/35" : d.odulAlindi ? "bg-muted/30 opacity-80 ring-border/60" : "bg-muted/40 ring-border"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-xl leading-none">{g.ikon}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-card-foreground">{g.etiket}</p>
                      <p className="text-xs text-muted-foreground">{g.aciklama}</p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-500 ring-1 ring-amber-500/20">
                    +{g.odul} EP
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ${d.tamamlandi ? "bg-emerald-500" : "bg-amber-500"}`}
                    style={{ width: `${yuzde}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {d.ilerleme} / {g.hedef}
                  </span>
                  {hazir ? (
                    <button
                      onClick={() => al(g.tur)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white shadow-md active:scale-95"
                    >
                      <Zap className="h-3 w-3" /> Ödülü Al
                    </button>
                  ) : d.odulAlindi ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500">
                      <Check className="h-3 w-3" /> Alındı
                    </span>
                  ) : (
                    <button
                      onClick={() => onGit(GOREV_MODU[g.tur])}
                      className="inline-flex items-center gap-1 rounded-lg bg-primary/15 px-3 py-1.5 text-xs font-bold text-primary active:scale-95"
                    >
                      <mod.Ikon className="h-3 w-3" /> {mod.etiket}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sandık */}
        <div
          className={`mt-3 flex items-center justify-between gap-3 rounded-xl p-3 ring-1 ${
            bonusHazir ? "bg-amber-500/15 ring-amber-500/50" : "bg-muted/30 ring-border"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className={`text-2xl leading-none ${bonusHazir ? "animate-pulse" : ""}`}>{state.bonusAlindi ? "🔓" : "🎁"}</span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-card-foreground">Günün Sandığı · +{BONUS_ODUL} EP</p>
              <p className="text-xs text-muted-foreground">
                {state.bonusAlindi ? "Bugün açıldı" : `Görev ödülleri alındı: ${alinan}/${state.gorevler.length}`}
              </p>
            </div>
          </div>
          {bonusHazir && (
            <button
              onClick={sandikAc}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-white shadow-md active:scale-95"
            >
              <Gift className="h-3.5 w-3.5" /> Aç
            </button>
          )}
        </div>

        <p className="mt-3 text-center text-xs text-muted-foreground">
          Kart ve testten bugün kazanılan EP: {calismaEP}/{CALISMA_EP_LIMIT}
        </p>
      </div>
    </div>
  );
}
