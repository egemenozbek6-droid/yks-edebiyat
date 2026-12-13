// EdebiKart — Dönem ustalığı (Leitner kutularından)

import { anaDonemFiltrele, anaDonemSirasi } from "@/src/data";
import { leitnerVerileriniGetir } from "./leitner";

export type DonemUstalik = {
  donem: string;
  toplam: number;
  gorulen: number;
  kutu3: number;
  yuzde: number;
  unvan: string;
};

function unvanBul(yuzde: number, gorulen: number): string {
  if (gorulen === 0) return "Başlanmadı";
  if (yuzde >= 80) return "Usta";
  if (yuzde >= 50) return "Kalfa";
  if (yuzde >= 20) return "Çırak";
  return "Başlangıç";
}

/** Yüzde: Kutu 3 kartlar tam, Kutu 2 yarım puan; görülmemiş ve Kutu 1 sıfır sayılır */
export function ustalikHesapla(): DonemUstalik[] {
  const hafizalar = leitnerVerileriniGetir();
  return anaDonemSirasi.map((donem) => {
    const kartlar = anaDonemFiltrele(donem);
    let gorulen = 0;
    let kutu3 = 0;
    let puan = 0;
    for (const item of kartlar) {
      const h = hafizalar[String(item.id)];
      if (!h || h.sonTekrar === 0) continue;
      gorulen += 1;
      if (h.kutu === 3) {
        kutu3 += 1;
        puan += 1;
      } else if (h.kutu === 2) {
        puan += 0.5;
      }
    }
    const yuzde = kartlar.length ? Math.round((puan / kartlar.length) * 100) : 0;
    return { donem, toplam: kartlar.length, gorulen, kutu3, yuzde, unvan: unvanBul(yuzde, gorulen) };
  });
}
