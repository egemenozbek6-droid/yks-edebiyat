// ============================================================
// EdebiKart — Günlük çalışma: seri, günlük hedef, YKS geri sayımı,
// Bugünün Destesi
// ============================================================

import { useEffect, useState } from "react";
import { oku, yaz } from "./storage";
import { anaDonemFiltrele, type LiteratureItem } from "@/src/data";
import { KUTU_ARALIKLARI, leitnerVerileriniGetir } from "./leitner";

export const GUNLUK_HEDEF = 20;

/** YKS 2027 TYT: 19 Haziran 2027 (ay 0-tabanlı). Resmî takvim değişirse buradan güncelle. */
export const YKS_TARIHI = new Date(2027, 5, 19);

const YOL = "calisma";
const OLAY = "calismaGuncellendi";

type Kayit = { sonGun: string; seri: number; gunlukSayi: number };
const BOS: Kayit = { sonGun: "", seri: 0, gunlukSayi: 0 };

function yerelTarih(d: Date = new Date()): string {
  const a = String(d.getMonth() + 1).padStart(2, "0");
  const g = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${a}-${g}`;
}

function dunTarih(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return yerelTarih(d);
}

/** Kaptım / Tekrar Et'te çağrılır */
export function kartCalisildi(): void {
  if (typeof window === "undefined") return;
  const k = { ...oku<Kayit>(YOL, BOS) };
  const bugun = yerelTarih();
  if (k.sonGun !== bugun) {
    k.seri = k.sonGun === dunTarih() ? k.seri + 1 : 1;
    k.gunlukSayi = 0;
    k.sonGun = bugun;
  }
  k.gunlukSayi += 1;
  yaz(YOL, k);
  window.dispatchEvent(new Event(OLAY));
}

export function yksKalanGun(): number | null {
  const b = new Date();
  b.setHours(0, 0, 0, 0);
  const fark = Math.round((YKS_TARIHI.getTime() - b.getTime()) / 86_400_000);
  return fark >= 0 ? fark : null;
}

/**
 * Bugünün Destesi: önce tekrarı gelmiş kartlar (düşük kutu, en eski önce),
 * sonra yeni kartlar (banko önce). Bugün çalışılanlar hariç.
 */
export function bugunDesteListesi(): LiteratureItem[] {
  const tumu = anaDonemFiltrele("Tüm Dönemler");
  const hafizalar = leitnerVerileriniGetir();
  const bugunBas = new Date();
  bugunBas.setHours(0, 0, 0, 0);
  const simdi = Date.now();
  const tohum = Math.floor(bugunBas.getTime() / 86_400_000);

  const gorulmus: { item: LiteratureItem; kutu: number; son: number }[] = [];
  const yeni: { item: LiteratureItem; banko: number; r: number }[] = [];

  for (const item of tumu) {
    const h = hafizalar[String(item.id)];
    if (!h || h.sonTekrar === 0) {
      yeni.push({
        item,
        banko: item.osym_stats?.is_banko ? 0 : 1,
        r: (item.id * 7919 + tohum * 104729) % 1009,
      });
    } else if (h.sonTekrar < bugunBas.getTime() && simdi - h.sonTekrar >= KUTU_ARALIKLARI[h.kutu]) {
      gorulmus.push({ item, kutu: h.kutu, son: h.sonTekrar });
    }
  }

  gorulmus.sort((a, b) => a.kutu - b.kutu || a.son - b.son);
  yeni.sort((a, b) => a.banko - b.banko || a.r - b.r);

  return [...gorulmus.map((x) => x.item), ...yeni.map((x) => x.item)].slice(0, GUNLUK_HEDEF);
}

export type CalismaDurumu = {
  bugun: number;
  hedef: number;
  seri: number;
  kalanGun: number | null;
  desteSayisi: number;
};

function durumOku(): CalismaDurumu {
  const k = oku<Kayit>(YOL, BOS);
  const bugunCalisti = k.sonGun === yerelTarih();
  return {
    bugun: bugunCalisti ? k.gunlukSayi : 0,
    hedef: GUNLUK_HEDEF,
    seri: bugunCalisti || k.sonGun === dunTarih() ? k.seri : 0,
    kalanGun: yksKalanGun(),
    desteSayisi: bugunDesteListesi().length,
  };
}

export function useCalisma(): CalismaDurumu {
  const [durum, setDurum] = useState<CalismaDurumu>({
    bugun: 0,
    hedef: GUNLUK_HEDEF,
    seri: 0,
    kalanGun: null,
    desteSayisi: 0,
  });

  useEffect(() => {
    const yenile = () => setDurum(durumOku());
    yenile();
    window.addEventListener(OLAY, yenile);
    window.addEventListener("focus", yenile);
    return () => {
      window.removeEventListener(OLAY, yenile);
      window.removeEventListener("focus", yenile);
    };
  }, []);

  return durum;
}
