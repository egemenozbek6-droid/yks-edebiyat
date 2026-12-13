"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  RotateCcw,
  Trophy,
  Undo2,
  ArrowLeftRight,
} from "lucide-react";
import { gecerliYazarlar, anaDonemBul, type LiteratureItem } from "@/src/data";
import {
  kartHafizaGetir,
  kartOgrenildiKaydet,
  kartTekrarKaydet,
  kutuRozetBilgisi,
  type KartHafiza,
} from "@/lib/leitner";
import { sfxCorrect, sfxFlip, sfxSwipeLeft, sfxSwipeRight, sfxWrong } from "@/lib/sfx";
import { HAPTIK, titret } from "@/lib/haptik";
import { kartCalisildi } from "@/lib/calisma";

type Props = {
  item: LiteratureItem;
  total: number;
  ogrenilenSayi: number;
  introAktif: boolean;
  tahminModu: boolean;
  onPrev: () => void;
  onNext: () => void;
  onOgrenildi: () => void;
  onTekrar: () => void;
};

const ESIK = 80; // Samsung dokunmatiğinde daha rahat kaydırma

export default function Flashcard({
  item,
  total,
  ogrenilenSayi,
  introAktif,
  tahminModu,
  onPrev,
  onNext,
  onOgrenildi,
  onTekrar,
}: Props) {
  const [cevrildi, setCevrildi] = useState(false);
  const [dx, setDx] = useState(0);
  const [surukleniyor, setSurukleniyor] = useState(false);
  const [ucus, setUcus] = useState<"sag" | "sol" | null>(null);
  const [hafiza, setHafiza] = useState<KartHafiza>({
    kutu: 1,
    sonTekrar: 0,
    tekrarSayisi: 0,
  });
  const [secenekler, setSecenekler] = useState<string[]>([]);
  const [secilen, setSecilen] = useState<string | null>(null);
  const hareket = useRef(0);
  const baslangic = useRef(0);
  const dxRef = useRef(0);
  const pointerIdRef = useRef<number | null>(null);
  const tamamlandiRef = useRef(false);

  const intro = introAktif;

  useEffect(() => {
    setCevrildi(false);
    setDx(0);
    dxRef.current = 0;
    pointerIdRef.current = null;
    setUcus(null);
    tamamlandiRef.current = false;
    setHafiza(kartHafizaGetir(String(item.id)));
    setSecilen(null);

    // Tahmin şıkları: doğru yazar + aynı dönemden (yetmezse herhangi) 3 farklı yazar
    const tumu = gecerliYazarlar().filter((x) => x.author !== item.author);
    const ana = anaDonemBul(item.period);
    const benzersiz = (liste: typeof tumu) => Array.from(new Set(liste.map((x) => x.author)));
    const karistir = <T,>(d: T[]) => [...d].sort(() => Math.random() - 0.5);
    const ayni = karistir(benzersiz(tumu.filter((x) => anaDonemBul(x.period) === ana)));
    const diger = karistir(benzersiz(tumu)).filter((a) => !ayni.includes(a));
    const yanlislar = [...ayni, ...diger].slice(0, 3);
    setSecenekler(karistir([item.author, ...yanlislar]));
  }, [item.id, item.author, item.period]);

  const tamamla = useCallback(
    (yon: "sag" | "sol") => {
      if (tamamlandiRef.current) return;
      tamamlandiRef.current = true;
      setUcus(yon);
      setSurukleniyor(false);
      setDx(yon === "sag" ? 520 : -520);

      kartCalisildi();
      titret(yon === "sag" ? HAPTIK.kaptim : HAPTIK.tekrar);

      if (yon === "sag") {
        sfxSwipeRight();
        const yeni = kartOgrenildiKaydet(String(item.id));
        setHafiza(yeni);
      } else {
        sfxSwipeLeft();
        const yeni = kartTekrarKaydet(String(item.id));
        setHafiza(yeni);
      }

      window.setTimeout(() => {
        if (yon === "sag") onOgrenildi();
        else onTekrar();
      }, 320);
    },
    [item.id, onOgrenildi, onTekrar],
  );

  const basla = (e: React.PointerEvent) => {
    if (ucus || intro) return;
    // Sadece bir parmak; Samsung'da çoklu touch kaydırmayı bozmasın
    if (pointerIdRef.current !== null && pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = e.pointerId;
    baslangic.current = e.clientX;
    hareket.current = 0;
    dxRef.current = 0;
    setSurukleniyor(true);
    // currentTarget: çocuk öğelere capture kaçmasın
    try {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const suruklu = (e: React.PointerEvent) => {
    if (!surukleniyor || ucus || intro) return;
    if (pointerIdRef.current !== null && e.pointerId !== pointerIdRef.current) return;
    const fark = e.clientX - baslangic.current;
    hareket.current = Math.max(hareket.current, Math.abs(fark));
    dxRef.current = fark;
    setDx(fark);
  };

  const bitir = (e?: React.PointerEvent) => {
    if (!surukleniyor || ucus || intro) return;
    if (e && pointerIdRef.current !== null && e.pointerId !== pointerIdRef.current) return;
    const sonDx = dxRef.current;
    setSurukleniyor(false);
    pointerIdRef.current = null;
    if (sonDx > ESIK) tamamla("sag");
    else if (sonDx < -ESIK) tamamla("sol");
    else {
      dxRef.current = 0;
      setDx(0);
    }
  };

  const cevir = () => {
    sfxFlip();
    setCevrildi((v) => !v);
  };

  const tahminEt = (yazar: string) => {
    if (secilen || ucus || intro) return;
    setSecilen(yazar);
    const dogru = yazar === item.author;
    titret(dogru ? HAPTIK.dogru : HAPTIK.yanlis);
    if (dogru) sfxCorrect();
    else sfxWrong();
    window.setTimeout(() => setCevrildi(true), 450);
  };

  const tahminAcik = tahminModu && !secilen && !cevrildi && secenekler.length > 1;

  const tikla = () => {
    if (hareket.current > 8 || ucus || intro) return;
    cevir();
  };

  const osymFreqHam = item.osym_stats?.osym_freq;
  const osymFreq = osymFreqHam?.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").trim();

  const donus = Math.max(-12, Math.min(12, dx / 14));
  const sagOran = Math.min(1, Math.max(0, dx / ESIK));
  const solOran = Math.min(1, Math.max(0, -dx / ESIK));

  const rozet = kutuRozetBilgisi(hafiza.kutu);

  return (
    <div className="flex flex-col flex-1 min-h-0 animate-rise max-w-xl mx-auto w-full">
      {/* Kart alanı */}
      <div className="relative select-none flex-1 min-h-0 flex items-center" style={{ perspective: "1600px" }}>
        <div className="absolute inset-x-4 top-3 h-full rounded-3xl bg-card/40 border border-border/40" aria-hidden="true" />
        <div className="absolute inset-x-2 top-1.5 h-full rounded-3xl bg-card/60 border border-border/60" aria-hidden="true" />

        <div
          onPointerDown={basla}
          onPointerMove={suruklu}
          onPointerUp={bitir}
          onPointerCancel={bitir}
          onClick={tikla}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!ucus && !intro) cevir();
            }
          }}
          aria-label={cevrildi ? `Cevap: ${item.author}, ${item.period}.` : `Eser: ${item.work}.`}
          className={`relative w-full h-full cursor-pointer ${intro ? "animate-card-intro" : ""} ${
            surukleniyor && !intro ? "" : "transition-all duration-300 ease-out"
          }`}
          style={{
            transform: intro ? undefined : `translateX(${dx}px) rotate(${donus}deg)`,
            opacity: ucus ? 0 : 1,
            transitionProperty: surukleniyor || intro ? "none" : "transform, opacity",
            // none: yatay swipe tarayıcıya kaptırılmasın. Kartın içindeki kaydırılabilir
            // alanlara (touch-pan-y) ayrıca verildi: touch-action, en yakın scroll
            // container'da kesildiği için üstteki "none" onlara ulaşmıyordu (Android'de
            // pointercancel ile swipe iptal oluyordu).
            touchAction: "none",
            WebkitUserSelect: "none",
            userSelect: "none",
          }}
        >
          <div
            className="relative h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transformStyle: "preserve-3d",
              transform: cevrildi ? "rotateY(180deg)" : "rotateY(0deg)",
            }}
          >
            {/* ÖN YÜZ */}
            <div
              className="absolute inset-0 overflow-hidden rounded-3xl border border-border bg-card shadow-xl"
              style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
            >
              <div className="absolute inset-y-0 left-0 w-1.5 bg-primary" aria-hidden="true" />

              <div className="relative flex h-full min-h-0 touch-pan-y flex-col overflow-y-auto p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ring-1 ${rozet.bg} ${rozet.renk}`}>
                    {rozet.etiket}
                  </span>

                  {osymFreq && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-osym/15 px-2.5 py-1 text-xs font-bold text-osym ring-1 ring-osym/30 whitespace-nowrap">
                      <Flame className="h-3.5 w-3.5" strokeWidth={2.5} />
                      {osymFreq}
                    </span>
                  )}
                </div>

                {/* Orta Başlık — dikey ortalanır, alt boş kalmaz */}
                <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center px-2 py-3">
                  <h2
                    className="font-serif font-extrabold tracking-tight leading-tight text-balance text-card-foreground"
                    style={{ fontSize: `clamp(1.45rem, ${Math.max(4.2, 28 / Math.max(item.work.length, 6))}vw, 2.35rem)` }}
                  >
                    {item.work}
                  </h2>
                  <span className="mt-3 rounded-full bg-muted/60 px-3 py-1 text-sm font-semibold text-muted-foreground ring-1 ring-border">
                    {item.genre}
                  </span>
                </div>

                {/* Alt Çevirme İpucu */}
                <div className="flex shrink-0 items-center justify-center text-center text-sm text-muted-foreground/70 font-medium pb-0.5">
                  <span className="inline-flex items-center gap-1.5">
                    <ArrowLeftRight className="h-3.5 w-3.5" /> Yazarı görmek için dokun
                  </span>
                </div>
              </div>
            </div>

            {/* ARKA YÜZ */}
            <div
              className="absolute inset-0 overflow-hidden rounded-3xl border border-border bg-card shadow-xl"
              style={{
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
              }}
            >
              <div className="absolute inset-y-0 left-0 w-1.5 bg-emerald-500" aria-hidden="true" />

              <div className="relative flex h-full min-h-0 touch-pan-y flex-col overflow-y-auto p-4">
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <span className="inline-flex max-w-full items-center rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-bold leading-tight text-emerald-500 ring-1 ring-emerald-500/25">
                    {item.period}
                  </span>
                  <span className="inline-flex max-w-full items-center rounded-full bg-muted/70 px-2.5 py-1 text-xs font-semibold leading-tight text-muted-foreground ring-1 ring-border">
                    {item.genre}
                  </span>
                </div>

                {/* Orta: Yazar + özet — ortalanır, uzun metinde kayar */}
                <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center px-2 py-3">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">
                    Yazar
                  </p>
                  <h2
                    className="mt-1 font-serif font-extrabold leading-tight text-balance text-card-foreground"
                    style={{ fontSize: `clamp(1.35rem, ${Math.max(3.8, 24 / Math.max(item.author.length, 6))}vw, 2.1rem)` }}
                  >
                    {item.author}
                  </h2>

                  {item.info && (
                    <div className="mt-3 w-full max-h-full touch-pan-y overflow-y-auto rounded-2xl border border-border bg-muted/40 p-3 text-left">
                      <p className="text-xs font-bold uppercase tracking-wider text-primary mb-1">
                        Eser Özeti & Bilgi
                      </p>
                      <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
                        {item.info}
                      </p>
                    </div>
                  )}
                </div>

                {/* Alt Çevirme İpucu */}
                <div className="flex shrink-0 items-center justify-center text-center text-sm text-muted-foreground/70 font-medium pb-0.5">
                  <span className="inline-flex items-center gap-1.5">
                    <ArrowLeftRight className="h-3.5 w-3.5" /> Eseri görmek için dokun
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Swipe Göstergeleri */}
          <div
            className="pointer-events-none absolute right-6 top-6 grid h-14 w-14 place-items-center rounded-2xl bg-emerald-500 text-white shadow-lg"
            style={{ opacity: sagOran, transform: `scale(${0.6 + sagOran * 0.4})` }}
            aria-hidden="true"
          >
            <Check className="h-7 w-7" strokeWidth={3} />
          </div>
          <div
            className="pointer-events-none absolute left-6 top-6 grid h-14 w-14 place-items-center rounded-2xl bg-destructive text-white shadow-lg"
            style={{ opacity: solOran, transform: `scale(${0.6 + solOran * 0.4})` }}
            aria-hidden="true"
          >
            <Undo2 className="h-7 w-7" strokeWidth={3} />
          </div>
        </div>
      </div>

      {/* Tahmin şıkları (isteğe bağlı) ya da Alt Aksiyon Butonları */}
      {tahminAcik ? (
        <div className="mt-3 shrink-0">
          <p className="mb-1.5 text-center text-xs font-semibold text-muted-foreground">
            Yazar kim? Tahmin et ya da kartı çevir
          </p>
          <div className="grid grid-cols-2 gap-2">
            {secenekler.map((yazar) => (
              <button
                key={yazar}
                onClick={() => tahminEt(yazar)}
                className="min-h-11 rounded-2xl border border-border bg-card px-2 py-2 text-sm font-bold leading-tight text-card-foreground shadow-sm transition hover:bg-muted/70 active:scale-[0.98]"
              >
                {yazar}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-3 shrink-0">
          {secilen && (
            <p
              className={`mb-1.5 text-center text-sm font-bold ${
                secilen === item.author ? "text-emerald-500" : "text-destructive"
              }`}
            >
              {secilen === item.author ? "✅ Doğru tahmin!" : `❌ Cevap: ${item.author}`}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => tamamla("sol")}
              className="flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-border bg-card px-2 py-3 text-sm font-bold text-muted-foreground shadow-sm transition hover:bg-muted/70 hover:text-foreground active:scale-[0.98]"
            >
              <RotateCcw className="h-4 w-4 shrink-0 text-destructive" /> Tekrar Et
            </button>
            <button
              onClick={() => tamamla("sag")}
              className="flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-primary px-2 py-3 text-sm font-bold text-primary-foreground shadow-md transition hover:brightness-110 active:scale-[0.98]"
            >
              <Check className="h-4 w-4 shrink-0" /> Kaptım
            </button>
          </div>
        </div>
      )}

      {/* Alt Gezinme Okları */}
      <div className="mt-2.5 flex items-center justify-between shrink-0 px-1">
        <button
          onClick={onPrev}
          className="flex items-center gap-1 rounded-xl p-2 text-xs font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
          aria-label="Önceki kart"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          onClick={() => { if (!ucus && !intro) cevir(); }}
          className="rounded-xl px-3 py-1.5 text-sm font-bold text-primary transition hover:bg-primary/10"
        >
          {cevrildi ? "Ön Yüzü Gör" : "Arka Yüzü Gör"}
        </button>
        <button
          onClick={onNext}
          className="flex items-center gap-1 rounded-xl p-2 text-xs font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
          aria-label="Sonraki kart"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export function TamamlamaEkrani({ toplam, onSifirla }: { toplam: number; onSifirla: () => void }) {
  return (
    <div className="animate-rise rounded-3xl border border-border bg-card p-8 text-center shadow-xl max-w-sm mx-auto">
      <div className="mx-auto mb-5 grid h-18 w-18 place-items-center rounded-2xl bg-primary/10 text-primary animate-pop ring-1 ring-primary/25">
        <Trophy className="h-8 w-8" strokeWidth={1.75} />
      </div>
      <h2 className="font-serif text-2xl font-bold tracking-tight text-card-foreground">
        Desteyi Bitirdin! 🎉
      </h2>
      <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground">
        Seçtiğin dönemdeki kartları başarıyla tamamladın. Kutu durumların güncellendi!
      </p>
      <button
        onClick={onSifirla}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3.5 text-sm font-bold text-primary-foreground shadow-md transition hover:brightness-110 active:scale-[0.98]"
      >
        <RotateCcw className="h-4 w-4" /> Baştan Tekrar Et
      </button>
    </div>
  );
}
