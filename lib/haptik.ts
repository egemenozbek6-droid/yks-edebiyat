// EdebiKart — Titreşim geri bildirimi (navigator.vibrate; Android'de VIBRATE izni gerekir)

export const HAPTIK = {
  kaptim: 22,
  tekrar: [18, 40, 18],
  dogru: 28,
  yanlis: [40, 35, 40],
} as const;

export function titret(desen: number | readonly number[]): void {
  try {
    if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
    navigator.vibrate(typeof desen === "number" ? desen : [...desen]);
  } catch {
    /* sessiz geç */
  }
}
