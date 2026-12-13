// ============================================================
// EdebiKart — EP ekleme yardımcıları (kart/test çalışması + görev ödülleri)
// ============================================================

import { oku, yaz } from "./storage";
import { istatistikYaz, mevcutIstatistik } from "./user";

/** Kart + test çalışmasından günde en fazla bu kadar EP */
export const CALISMA_EP_LIMIT = 30;
const YOL = "calisma-ep";
const OLAY = "calismaEPGuncellendi";

type Kayit = { tarih: string; toplam: number };

export function yerelTarih(d: Date = new Date()): string {
  const a = String(d.getMonth() + 1).padStart(2, "0");
  const g = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${a}-${g}`;
}

/** Sınırsız EP ekler (görev / sandık ödülü) */
export function epVer(miktar: number): void {
  if (typeof window === "undefined" || miktar <= 0) return;
  const m = mevcutIstatistik();
  istatistikYaz({ ...m, puan: m.puan + miktar });
}

export function bugunCalismaEP(): number {
  if (typeof window === "undefined") return 0;
  const k = oku<Kayit>(YOL, { tarih: "", toplam: 0 });
  return k.tarih === yerelTarih() ? k.toplam : 0;
}

/** Çalışma EP'si (günlük limitli). Verilen EP'yi döndürür. */
export function calismaEPKazan(miktar: number): number {
  if (typeof window === "undefined") return 0;
  const bugun = yerelTarih();
  const k = oku<Kayit>(YOL, { tarih: "", toplam: 0 });
  const mevcut = k.tarih === bugun ? k.toplam : 0;
  const verilecek = Math.max(0, Math.min(miktar, CALISMA_EP_LIMIT - mevcut));
  if (verilecek === 0) return 0;
  yaz(YOL, { tarih: bugun, toplam: mevcut + verilecek });
  epVer(verilecek);
  window.dispatchEvent(new Event(OLAY));
  return verilecek;
}
