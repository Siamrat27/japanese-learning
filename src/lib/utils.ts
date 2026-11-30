import clsx, { type ClassValue } from "clsx";

export const cn = (...c: ClassValue[]) => clsx(c);

export function formatPrice(price: number, currency = "THB") {
  if (!price || Number(price) === 0) return "ฟรี";
  return new Intl.NumberFormat("th-TH", { style: "currency", currency }).format(Number(price));
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
