"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  TriangleAlert as AlertTriangle,
  Layers,
  NotebookPen,
  Swords,
  Info,
  X,
  ChevronDown,
  Volume2,
  VolumeX,
  Gift,
  Medal,
} from "lucide-react";
import Flashcard, { TamamlamaEkrani } from "@/components/Flashcard";
import TestModul from "@/components/TestModul";
import RuhHaliModal, { type RuhHali } from "@/components/RuhHaliModal";
import DueloModulu from "@/components/DueloModulu";
import ProfilModal from "@/components/ProfilModal";
import BugunModal, { useBekleyenGorev } from "@/components/BugunModal";
import GelisimModal from "@/components/GelisimModal";
import { rozetKontrol } from "@/lib/rozetler";
import LigAtlamaModal, { type LigAtlama } from "@/components/LigAtlamaModal";
import SplashEkran from "@/components/SplashEkran";
import { ensureAnonymousAuth } from "@/lib/firebase";
import OnboardingEkran from "@/components/OnboardingEkran";
import { anaDonemFiltrele, anaDonemler, type AnaDonem, type LiteratureItem } from "@/src/data";
import kadinYazarlarData from "@/src/data/kadin_yazarlar_test.json";
import { kartTekrarGerekiyorMu, kartHafizaGetir } from "@/lib/leitner";
import { useKartSeviyeleri } from "@/lib/useKartSeviyeleri";
import { sfxMuted, sfxMuteToggle } from "@/lib/sfx";
import { App as CapApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";

const APP_NAME = "EdebiKart";
const APP_SUBTITLE = "YKS Yazar Eser & Düello";

// 3'lü Mod Yapısı
type Mod = "kart" | "test" | "duelo";
type KategoriTuru = AnaDonem | "Tekrar Gerekenler" | "Kadın Yazarlar";

const modOeleri: { mod: Mod; etiket: string; ikon: typeof Layers; aktifKlass: string }[] = [
  { mod: "kart", etiket: "Kartlar", ikon: Layers, aktifKlass: "bg-primary text-primary-foreground shadow-sm" },
  { mod: "test", etiket: "Test", ikon: NotebookPen, aktifKlass: "bg-violet-600 text-white shadow-sm" },
  { mod: "duelo", etiket: "Düello", ikon: Swords, aktifKlass: "bg-duello text-duello-foreground shadow-sm" },
];

function karistir<T>(dizi: T[]): T[] {
  const kopya = [...dizi];
  for (let i = kopya.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kopya[i], kopya[j]] = [kopya[j], kopya[i]];
  }
  return kopya;
}

export default function Page() {
  const [mod, setMod] = useState<Mod>("kart");
  const [infoAcik, setInfoAcik] = useState(false);
  const [ruhHali, setRuhHali] = useState<RuhHali | null>(null);
  const [profilAcik, setProfilAcik] = useState(false);
  const [bugunAcik, setBugunAcik] = useState(false);
  const [gelisimAcik, setGelisimAcik] = useState(false);
  const [rozetToast, setRozetToast] = useState<string | null>(null);
  const [ligAtlama, setLigAtlama] = useState<LigAtlama | null>(null);
  const bekleyenGorev = useBekleyenGorev();

  // Yeni rozet bildirimi + EP kaynaklı rozetler için kontrol
  useEffect(() => {
    let t: number | undefined;
    const dinle = (e: Event) => {
      const liste = (e as CustomEvent<{ rozetler: string[] }>).detail?.rozetler ?? [];
      if (!liste.length) return;
      setRozetToast(liste.join(", "));
      if (t) window.clearTimeout(t);
      t = window.setTimeout(() => setRozetToast(null), 3500);
    };
    const kontrol = () => rozetKontrol();
    window.addEventListener("rozetKazanildi", dinle);
    window.addEventListener("profileUpdated", kontrol);
    kontrol();
    return () => {
      window.removeEventListener("rozetKazanildi", dinle);
      window.removeEventListener("profileUpdated", kontrol);
      if (t) window.clearTimeout(t);
    };
  }, []);

  // Lig atlandığında (EP kaynağı: düello, görev, kart/test) konfetili ekran
  useEffect(() => {
    let t: number | undefined;
    const dinle = (e: Event) => {
      const detay = (e as CustomEvent<LigAtlama>).detail;
      if (!detay) return;
      if (t) window.clearTimeout(t);
      t = window.setTimeout(() => setLigAtlama(detay), 900);
    };
    window.addEventListener("ligAtlandi", dinle);
    return () => {
      window.removeEventListener("ligAtlandi", dinle);
      if (t) window.clearTimeout(t);
    };
  }, []);
  const [sfxSesli, setSfxSesli] = useState(!sfxMuted());

  // Navigation guard
  const [dueloAktif, setDueloAktif] = useState(false);
  const [cikisOnayAcik, setCikisOnayAcik] = useState(false);
  const [cikisMesaj, setCikisMesaj] = useState("");
  const cikisOnayCallback = useRef<(() => void) | null>(null);
  const sonGeriBasim = useRef(0);
  const [cikisToast, setCikisToast] = useState(false);
  const cikisToastTimer = useRef<number | null>(null);

  const [splashAktif, setSplashAktif] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => setSplashAktif(false), 1200);
    return () => clearTimeout(t);
  }, []);

  // Firebase Anonymous Auth — online düello için
  useEffect(() => {
    ensureAnonymousAuth().catch(() => {});
  }, []);
      const [onboardingHazir, setOnboardingHazir] = useState(false);
  const [onboardingAktif, setOnboardingAktif] = useState(false);

  useEffect(() => {
    try {
      const bitti = window.localStorage.getItem("edebikart-onboarding-done") === "1";
      setOnboardingAktif(!bitti);
    } catch {
      setOnboardingAktif(true);
    }
    setOnboardingHazir(true);
  }, []);

  const onboardingBitir = () => {
    try {
      window.localStorage.setItem("edebikart-onboarding-done", "1");
    } catch {
      /* sessiz */
    }
    setOnboardingAktif(false);
  };
  
  const [introAktif, setIntroAktif] = useState(false);
  const [modalKapandi, setModalKapandi] = useState(false);
  const introYapildi = useRef(false);

  useEffect(() => {
    if (modalKapandi && !introYapildi.current) {
      introYapildi.current = true;
      const t1 = window.setTimeout(() => {
        setIntroAktif(true);
        const t2 = window.setTimeout(() => setIntroAktif(false), 1900);
        return () => clearTimeout(t2);
      }, 200);
      return () => clearTimeout(t1);
    }
  }, [modalKapandi]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dueloAktif) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dueloAktif]);

  const cikisOnayGerekir = useCallback((mesaj: string, onOnayla: () => void) => {
    setCikisMesaj(mesaj);
    cikisOnayCallback.current = onOnayla;
    setCikisOnayAcik(true);
  }, []);

  const cikisOnayla = useCallback(() => {
    setCikisOnayAcik(false);
    if (cikisOnayCallback.current) {
      cikisOnayCallback.current();
      cikisOnayCallback.current = null;
    }
  }, []);

  const cikisReddet = useCallback(() => {
    setCikisOnayAcik(false);
    cikisOnayCallback.current = null;
  }, []);

  // Android geri tuşu: modal kapat / kartlara dön / çift basışta çık
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const sub = CapApp.addListener("backButton", () => {
      if (ligAtlama) {
        setLigAtlama(null);
        return;
      }
      if (gelisimAcik) {
        setGelisimAcik(false);
        return;
      }
      if (bugunAcik) {
        setBugunAcik(false);
        return;
      }
      if (infoAcik) {
        setInfoAcik(false);
        return;
      }
      if (profilAcik) {
        setProfilAcik(false);
        return;
      }
      if (cikisOnayAcik) {
        cikisReddet();
        return;
      }

      if (dueloAktif) {
        cikisOnayGerekir(
          "Düellodan ayrılırsanız maçı kaybetmiş sayılacaksınız!",
          () => {
            setDueloAktif(false);
            setMod("kart");
          },
        );
        return;
      }

      if (mod !== "kart") {
        setMod("kart");
        return;
      }

      const simdi = Date.now();
      if (simdi - sonGeriBasim.current < 2000) {
        CapApp.exitApp();
        return;
      }
      sonGeriBasim.current = simdi;
      setCikisToast(true);
      if (cikisToastTimer.current) window.clearTimeout(cikisToastTimer.current);
      cikisToastTimer.current = window.setTimeout(() => setCikisToast(false), 2000);
    });

    return () => {
      sub.then((s) => s.remove());
      if (cikisToastTimer.current) window.clearTimeout(cikisToastTimer.current);
    };
  }, [infoAcik, profilAcik, bugunAcik, gelisimAcik, ligAtlama, cikisOnayAcik, dueloAktif, mod, cikisOnayGerekir, cikisReddet]);

  const modDegistir = useCallback(
    (yeniMod: Mod) => {
      if (dueloAktif && yeniMod !== "duelo") {
        cikisOnayGerekir(
          "Düellodan ayrılırsanız maçı kaybetmiş sayılacaksınız!",
          () => {
            setDueloAktif(false);
            setMod(yeniMod);
          },
        );
        return;
      }
      setMod(yeniMod);
    },
    [dueloAktif, cikisOnayGerekir],
  );

  const [seciliKategori, setSeciliKategori] = useState<KategoriTuru>("Tüm Dönemler");

  const kartVerisi = useMemo(() => {
    if (seciliKategori === "Kadın Yazarlar") {
      return kadinYazarlarData as unknown as LiteratureItem[];
    }
    if (seciliKategori === "Tekrar Gerekenler") {
      const tumu = anaDonemFiltrele("Tüm Dönemler");
      const tekrarlar = tumu.filter((item) => {
        const hafiza = kartHafizaGetir(String(item.id));
        return hafiza.kutu === 1 || kartTekrarGerekiyorMu(String(item.id));
      });
      return tekrarlar.length > 0 ? tekrarlar : tumu;
    }
    return anaDonemFiltrele(seciliKategori as AnaDonem);
  }, [seciliKategori]);

  const [deste, setDeste] = useState<number[]>(() => karistir(kartVerisi.map((_, i) => i)));
  const [ogrenilenler, setOgrenilenler] = useState<Set<number>>(new Set());

  const { seviyeler, ogren, tekrar } = useKartSeviyeleri();
  const bitti = deste.length === 0;

  const kategoriSec = useCallback((yeniKategori: KategoriTuru) => {
    setSeciliKategori(yeniKategori);
    let liste: LiteratureItem[] = [];
    if (yeniKategori === "Kadın Yazarlar") {
      liste = kadinYazarlarData as unknown as LiteratureItem[];
    } else if (yeniKategori === "Tekrar Gerekenler") {
      const tumu = anaDonemFiltrele("Tüm Dönemler");
      const tekrarlar = tumu.filter((item) => {
        const hafiza = kartHafizaGetir(String(item.id));
        return hafiza.kutu === 1 || kartTekrarGerekiyorMu(String(item.id));
      });
      liste = tekrarlar.length > 0 ? tekrarlar : tumu;
    } else {
      liste = anaDonemFiltrele(yeniKategori as AnaDonem);
    }
    setDeste(karistir(liste.map((_, i) => i)));
    setOgrenilenler(new Set());
  }, []);

  const sifirla = useCallback(() => {
    setDeste(karistir(kartVerisi.map((_, i) => i)));
    setOgrenilenler(new Set());
  }, [kartVerisi]);

  const onOgrenildi = useCallback(() => {
    setDeste((onceki) => {
      if (onceki.length === 0) return onceki;
      const [ilk, ...geriKalan] = onceki;
      setOgrenilenler((s) => new Set(s).add(ilk));
      ogren(ilk);
      return geriKalan;
    });
  }, [ogren]);

  const onTekrar = useCallback(() => {
    setDeste((onceki) => {
      if (onceki.length <= 1) return onceki;
      const [ilk, ...geriKalan] = onceki;
      tekrar(ilk);
      return [...geriKalan, ilk];
    });
  }, [tekrar]);

  const onPrev = useCallback(() => {
    setDeste((onceki) => {
      if (onceki.length <= 1) return onceki;
      const son = onceki[onceki.length - 1];
      return [son, ...onceki.slice(0, -1)];
    });
  }, []);

  const onNext = useCallback(() => {
    setDeste((onceki) => {
      if (onceki.length <= 1) return onceki;
      const [ilk, ...geriKalan] = onceki;
      return [...geriKalan, ilk];
    });
  }, []);

  const aktifIndex = deste[0] ?? 0;
  const aktifItem = kartVerisi[aktifIndex];

  return (
    <div className="h-dvh overflow-hidden bg-background text-foreground font-sans flex flex-col" style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
      {splashAktif && <SplashEkran />}
      {onboardingHazir && onboardingAktif && (
  <OnboardingEkran onBitti={onboardingBitir} />
)}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.04]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 30%, currentColor 1px, transparent 1px), radial-gradient(circle at 80% 70%, currentColor 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Header */}
      <header className="relative z-30 backdrop-blur-xl bg-background/75 border-b border-border shrink-0">
        <div className="max-w-3xl mx-auto px-4 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shadow-md shrink-0 ring-1 ring-primary/30">
              <Layers className="w-4.5 h-4.5 text-primary-foreground" strokeWidth={1.5} />
            </div>
            <div className="leading-tight">
              <h1 className="font-serif font-bold text-base tracking-tight">{APP_NAME}</h1>
              <p className="text-xs text-muted-foreground">{APP_SUBTITLE}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSfxSesli(!sfxMuteToggle())}
              className="w-8 h-8 rounded-full glass-card shadow-sm flex items-center justify-center text-muted-foreground hover:text-primary transition shrink-0 ring-1 ring-border"
              aria-label={sfxSesli ? "Sesi kapat" : "Sesi aç"}
            >
              {sfxSesli ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setGelisimAcik(true)}
              className="w-8 h-8 rounded-full glass-card shadow-sm flex items-center justify-center text-muted-foreground hover:text-primary transition shrink-0 ring-1 ring-border"
              aria-label="Rozetler ve dönem ustalığı"
            >
              <Medal className="w-4 h-4" />
            </button>
            <button
              onClick={() => setBugunAcik(true)}
              className="relative w-8 h-8 rounded-full glass-card shadow-sm flex items-center justify-center text-muted-foreground hover:text-primary transition shrink-0 ring-1 ring-border"
              aria-label="Bugünün görevleri"
            >
              <Gift className="w-4 h-4" />
              {bekleyenGorev > 0 && (
                <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-xs font-bold leading-none text-white">
                  {bekleyenGorev}
                </span>
              )}
            </button>
            <button
              onClick={() => setInfoAcik(true)}
              className="w-8 h-8 rounded-full glass-card shadow-sm flex items-center justify-center text-muted-foreground hover:text-primary transition shrink-0 ring-1 ring-border"
              aria-label="Bilgi"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3'lü Mod Seçici Bar */}
        <div className="max-w-3xl mx-auto px-4 pb-2.5">
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-card border border-border rounded-xl">
            {modOeleri.map(({ mod: m, etiket, ikon: Ikon, aktifKlass }) => {
              const aktif = mod === m;
              return (
                <button
                  key={m}
                  onClick={() => modDegistir(m)}
                  aria-current={aktif ? "page" : undefined}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold transition ${
                    aktif ? aktifKlass : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  }`}
                >
                  <Ikon className="h-4.5 w-4.5" strokeWidth={aktif ? 2.4 : 1.8} />
                  {etiket}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Ana İçerik */}
      <main className="relative min-h-0 flex-1 overflow-hidden max-w-3xl mx-auto w-full px-4 py-2 flex flex-col">
        {ruhHali && mod !== "duelo" && (
          <div className="mb-2 flex items-center gap-2 rounded-xl glass-card px-2.5 py-1.5 ring-1 ring-border animate-rise shrink-0">
            <span className="text-base leading-none" aria-hidden="true">
              {ruhHali.emoji || "💬"}
            </span>
            <p className="min-w-0 flex-1 text-xs font-medium leading-snug text-accent-foreground line-clamp-2">
              {ruhHali.mesaj}
            </p>
            <button
              onClick={() => setRuhHali(null)}
              className="text-muted-foreground transition hover:text-primary shrink-0"
              aria-label="Mesajı kapat"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Kart Modu Kontrol Barı */}
        {mod === "kart" && (
          <div className="mb-2 shrink-0 flex items-center justify-between gap-2.5 rounded-2xl bg-card border border-border/80 p-1.5 shadow-sm">
            <div className="group relative flex-1 min-w-0">
              <div className="flex items-center gap-2 rounded-xl bg-muted/60 border border-border px-3 py-2 transition-all duration-200 group-hover:border-primary/50 group-hover:bg-muted/90 group-active:scale-[0.99] ring-1 ring-transparent group-hover:ring-primary/20">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary text-[11px]">
                  📚
                </span>
                <span className="flex-1 truncate text-xs font-bold text-foreground">
                  {seciliKategori}
                </span>
                <span className="shrink-0 text-xs font-extrabold text-primary tabular-nums">
                  {ogrenilenler.size}/{kartVerisi.length}
                </span>
                <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-background/80 border border-border/60 text-muted-foreground transition group-hover:text-primary group-hover:border-primary/40">
                  <ChevronDown className="h-3.5 w-3.5 stroke-[2.5]" />
                </div>
              </div>

              <select
                value={seciliKategori}
                onChange={(e) => kategoriSec(e.target.value as KategoriTuru)}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              >
                <optgroup label="Akıllı Tekrar & Özel Deste">
                  <option value="Tekrar Gerekenler">🔥 Tekrar Etmen Gerekenler</option>
                  <option value="Kadın Yazarlar">🌸 Kadın Yazarlar Özel Deste</option>
                </optgroup>
                <optgroup label="Edebi Dönemler">
                  {anaDonemler.map((donem) => (
                    <option key={donem} value={donem}>
                      {donem}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

          </div>
        )}

        {/* 3'lü Mod İçerikleri */}
        {mod === "kart" ? (
          bitti ? (
            <div className="flex-1 flex items-center justify-center">
              <TamamlamaEkrani toplam={kartVerisi.length} onSifirla={sifirla} />
            </div>
          ) : aktifItem ? (
            <Flashcard
              key={aktifItem.id}
              item={aktifItem}
              total={kartVerisi.length}
              ogrenilenSayi={ogrenilenler.size}
              onPrev={onPrev}
              onNext={onNext}
              onOgrenildi={onOgrenildi}
              onTekrar={onTekrar}
              introAktif={introAktif}
            />
          ) : null
        ) : mod === "test" ? (
          <div className="flex flex-1 min-h-0 flex-col">
            <TestModul />
          </div>
        ) : (
          <DueloModulu
            onCikis={() => {
              setDueloAktif(false);
              setMod("kart");
            }}
            onDueloAktifDegisti={setDueloAktif}
            onProfilAc={() => setProfilAcik(true)}
            onCikisOnayGerekir={cikisOnayGerekir}
          />
        )}
      </main>

            {onboardingHazir && !onboardingAktif && (
        <RuhHaliModal
          onSecim={(rh) => {
            setRuhHali(rh);
            window.setTimeout(() => setModalKapandi(true), 2800);
          }}
          onKapat={() => setModalKapandi(true)}
          onModSec={(hedefMod) => modDegistir(hedefMod)}
        />
      )}

      {bugunAcik && (
        <BugunModal
          onKapat={() => setBugunAcik(false)}
          onGit={(hedef) => {
            setBugunAcik(false);
            modDegistir(hedef);
          }}
        />
      )}

      {gelisimAcik && <GelisimModal onKapat={() => setGelisimAcik(false)} />}

      {rozetToast && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-[110] flex justify-center px-4">
          <div className="animate-pop rounded-2xl bg-amber-500 px-4 py-2 text-sm font-bold text-white shadow-lg">
            🏅 Yeni rozet: {rozetToast}
          </div>
        </div>
      )}

      {ligAtlama && <LigAtlamaModal veri={ligAtlama} onKapat={() => setLigAtlama(null)} />}

      {profilAcik && (
        <ProfilModal onKapat={() => setProfilAcik(false)} onGuncellendi={() => {}} />
      )}

      {cikisOnayAcik && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={cikisReddet}
        >
          <div
            className="glass-card rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-pop ring-1 ring-destructive/20"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-destructive/15 text-destructive ring-1 ring-destructive/30">
              <AlertTriangle className="h-7 w-7" strokeWidth={1.5} />
            </div>
            <p className="text-center text-sm font-semibold text-pretty text-card-foreground">
              {cikisMesaj}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                onClick={cikisReddet}
                className="rounded-xl bg-muted/60 py-3 text-sm font-semibold text-muted-foreground transition hover:text-foreground active:scale-[0.98]"
              >
                İptal
              </button>
              <button
                onClick={cikisOnayla}
                className="rounded-xl bg-destructive py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110 active:scale-[0.98]"
              >
                Ayrıl
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Info Modalı */}
      {infoAcik && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={() => setInfoAcik(false)}
        >
          <div
            className="glass-card rounded-2xl shadow-2xl max-w-md w-full p-6 animate-pop ring-1 ring-border max-h-[90vh] overflow-y-auto no-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="font-serif font-bold text-lg text-card-foreground">
                  Edebikart Nasıl Kullanılır?
                </h2>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  YKS/AYT edebiyat yazar-eser ezber & düello uygulaması
                </p>
              </div>
              <button
                onClick={() => setInfoAcik(false)}
                className="text-muted-foreground hover:text-primary transition shrink-0"
                aria-label="Kapat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-start gap-3 rounded-xl bg-slate-500/5 p-3.5 ring-1 ring-slate-500/15">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/20">
                  <Layers className="h-5 w-5" strokeWidth={1.8} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-card-foreground">Kartlar</p>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Dönem seç, kartları sağa/sola kaydırarak ezberle. Leitner akıllı tekrar sistemiyle öğren.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl bg-slate-500/5 p-3.5 ring-1 ring-slate-500/15">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-500/15 text-violet-500 ring-1 ring-violet-500/20">
                  <NotebookPen className="h-5 w-5" strokeWidth={1.8} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-card-foreground">Test & ÖSYM Sever</p>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Dönem testleri, kadın yazarlar seçkisi ve 20 soruluk ÖSYM banko sınav provasıyla kendini sına.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl bg-slate-500/5 p-3.5 ring-1 ring-slate-500/15">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-duello/15 text-duello ring-1 ring-duello/20">
                  <Swords className="h-5 w-5" strokeWidth={1.8} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-card-foreground">Düello & Rank</p>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Canlı rakiplerle yarış, EP kazan ve Günlük Görevleri tamamlayarak lig atla!
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {cikisToast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-8 z-[100] flex justify-center px-4">
          <div className="rounded-full bg-foreground/90 px-4 py-2 text-xs font-semibold text-background shadow-lg">
            Çıkmak için tekrar basın
          </div>
        </div>
      )}
    </div>
  );
}
