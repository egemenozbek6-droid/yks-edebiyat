// ============================================================
// EdebiKart — Rozetler + çalışma serisi
// ============================================================

import { oku, yaz } from "./storage";
import { yerelTarih } from "./ep";
import { mevcutIstatistik } from "./user";

const YOL = "rozetler";
const OSYM_EN_IYI_KEY = "edebikart-osym-eniyi";

type Kayit = {
  kaptim: number;
  test: number;
  sandik: number;
  mukemmel: number;
  osymEnIyi: number;
  sonGun: string;
  seri: number;
  enUzunSeri: number;
  acilan: Record<string, number>;
};

const BOS: Kayit = {
  kaptim: 0,
  test: 0,
  sandik: 0,
  mukemmel: 0,
  osymEnIyi: 0,
  sonGun: "",
  seri: 0,
  enUzunSeri: 0,
  acilan: {},
};

export type Rozet = {
  id: string;
  ad: string;
  ikon: string;
  aciklama: string;
  hedef: number;
  deger: (k: Kayit, ep: number) => number;
};

export const ROZETLER: Rozet[] = [
  { id: "kart_100", ad: "Yüzlük", ikon: "🃏", aciklama: "100 kartı kaptım de", hedef: 100, deger: (k) => k.kaptim },
  { id: "kart_500", ad: "Kart Efendisi", ikon: "🎴", aciklama: "500 kartı kaptım de", hedef: 500, deger: (k) => k.kaptim },
  { id: "seri_3", ad: "Isınıyorum", ikon: "🔥", aciklama: "3 gün üst üste çalış", hedef: 3, deger: (k) => k.enUzunSeri },
  { id: "seri_7", ad: "Haftalık Seri", ikon: "📅", aciklama: "7 gün üst üste çalış", hedef: 7, deger: (k) => k.enUzunSeri },
  { id: "seri_30", ad: "Vazgeçmeyen", ikon: "🏔️", aciklama: "30 gün üst üste çalış", hedef: 30, deger: (k) => k.enUzunSeri },
  { id: "test_10", ad: "Prova Ustası", ikon: "📝", aciklama: "10 test bitir", hedef: 10, deger: (k) => k.test },
  { id: "mukemmel", ad: "Kusursuz", ikon: "💎", aciklama: "Bir testi hatasız bitir", hedef: 1, deger: (k) => k.mukemmel },
  { id: "osym_20", ad: "ÖSYM Sever", ikon: "🎯", aciklama: "ÖSYM Sever'de 20/20 yap", hedef: 20, deger: (k) => k.osymEnIyi },
  { id: "sandik", ad: "Sandık Avcısı", ikon: "🎁", aciklama: "Günün sandığını aç", hedef: 1, deger: (k) => k.sandik },
  { id: "lig_2", ad: "Eser Çırağı", ikon: "📖", aciklama: "100 EP'ye ulaş", hedef: 100, deger: (_k, ep) => ep },
  { id: "lig_3", ad: "Banko Avcısı", ikon: "🏹", aciklama: "250 EP'ye ulaş", hedef: 250, deger: (_k, ep) => ep },
  { id: "lig_5", ad: "Derece Adayı", ikon: "🏆", aciklama: "750 EP'ye ulaş", hedef: 750, deger: (_k, ep) => ep },
];

function kayitOku(): Kayit {
  const k = { ...BOS, ...oku<Kayit>(YOL, BOS) };
  // Eski ÖSYM en iyi skoru
  try {
    const eski = Number(window.localStorage.getItem(OSYM_EN_IYI_KEY) || 0);
    if (eski > k.osymEnIyi) k.osymEnIyi = eski;
  } catch {
    /* sessiz */
  }
  return k;
}

function dunTarih(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return yerelTarih(d);
}

/** Yeni açılan rozetleri bulur, kaydeder ve "rozetKazanildi" olayı yayınlar */
export function rozetKontrol(): void {
  if (typeof window === "undefined") return;
  const k = kayitOku();
  const ep = mevcutIstatistik().puan;
  const yeniler = ROZETLER.filter((r) => !k.acilan[r.id] && r.deger(k, ep) >= r.hedef);
  if (yeniler.length === 0) return;
  const simdi = Date.now();
  yeniler.forEach((r) => (k.acilan[r.id] = simdi));
  yaz(YOL, k);
  window.dispatchEvent(new CustomEvent("rozetKazanildi", { detail: { rozetler: yeniler.map((r) => `${r.ikon} ${r.ad}`) } }));
}

export type CalismaOlayi = "kaptim" | "tekrar" | "test" | "sandik";

/** Sayaçları ve seriyi günceller. test için: { mukemmel, osym } */
export function calisildi(olay: CalismaOlayi, ek?: { mukemmel?: boolean; osym?: number }): void {
  if (typeof window === "undefined") return;
  const k = kayitOku();

  if (olay === "kaptim") k.kaptim += 1;
  if (olay === "test") {
    k.test += 1;
    if (ek?.mukemmel) k.mukemmel += 1;
    if (ek?.osym !== undefined) k.osymEnIyi = Math.max(k.osymEnIyi, ek.osym);
  }
  if (olay === "sandik") k.sandik += 1;

  if (olay !== "sandik") {
    const bugun = yerelTarih();
    if (k.sonGun !== bugun) {
      k.seri = k.sonGun === dunTarih() ? k.seri + 1 : 1;
      k.sonGun = bugun;
    }
    k.enUzunSeri = Math.max(k.enUzunSeri, k.seri);
  }

  yaz(YOL, k);
  rozetKontrol();
}

export type RozetDurum = Rozet & { deger_: number; acik: boolean };

export function rozetDurumlari(): { liste: RozetDurum[]; seri: number } {
  const k = kayitOku();
  const ep = mevcutIstatistik().puan;
  const seriGecerli = k.sonGun === yerelTarih() || k.sonGun === dunTarih();
  return {
    seri: seriGecerli ? k.seri : 0,
    liste: ROZETLER.map((r) => {
      const d = r.deger(k, ep);
      return { ...r, deger_: Math.min(d, r.hedef), acik: !!k.acilan[r.id] || d >= r.hedef };
    }),
  };
}
