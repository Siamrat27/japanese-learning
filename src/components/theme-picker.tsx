"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { Monitor, Moon, Palette, Sun } from "lucide-react";
import { saveTheme } from "@/lib/actions/profile";
import type { ThemeAccent, ThemeMode, ThemePref } from "@/lib/types";
import { cn } from "@/lib/utils";

export const ACCENTS: { id: ThemeAccent; name: string; color: string }[] = [
  { id: "sakura", name: "Sakura 🌸", color: "#e8578a" },
  { id: "matcha", name: "Matcha 🍵", color: "#4d8b31" },
  { id: "ocean", name: "Ocean 🌊", color: "#0e7fc0" },
  { id: "sunset", name: "Sunset 🌅", color: "#ea6a1f" },
  { id: "indigo", name: "Indigo 🎐", color: "#4f46e5" },
  { id: "mono", name: "Sumi 🖌️", color: "#27272a" },
];

const MODES: { id: ThemeMode; icon: React.ReactNode; label: string }[] = [
  { id: "light", icon: <Sun className="h-4 w-4" />, label: "สว่าง" },
  { id: "dark", icon: <Moon className="h-4 w-4" />, label: "มืด" },
  { id: "system", icon: <Monitor className="h-4 w-4" />, label: "ตามระบบ" },
];

export function applyTheme(t: ThemePref) {
  const d = document.documentElement;
  d.dataset.accent = t.accent;
  d.dataset.mode = t.mode;
  try {
    localStorage.setItem("theme", JSON.stringify(t));
  } catch {}
}

export function useTheme(loggedIn: boolean, initial?: ThemePref) {
  const [theme, setTheme] = useState<ThemePref>(initial ?? { accent: "sakura", mode: "system" });
  const [, start] = useTransition();

  useEffect(() => {
    const d = document.documentElement;
    setTheme({ accent: (d.dataset.accent as ThemeAccent) ?? "sakura", mode: (d.dataset.mode as ThemeMode) ?? "system" });
  }, []);

  const update = (patch: Partial<ThemePref>) => {
    const next = { ...theme, ...patch };
    setTheme(next);
    applyTheme(next);
    if (loggedIn) start(() => void saveTheme(next));
  };
  return { theme, update };
}

export function ThemePicker({ loggedIn, initial }: { loggedIn: boolean; initial?: ThemePref }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { theme, update } = useTheme(loggedIn, initial);

  useEffect(() => {
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="btn-ghost !px-2.5" aria-label="เปลี่ยนธีม">
        <Palette className="h-4 w-4" />
      </button>
      {open && (
        <div className="card anim-pop absolute right-0 mt-2 w-64 p-3 shadow-xl">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">สีธีม</div>
          <div className="grid grid-cols-3 gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                onClick={() => update({ accent: a.id })}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] transition cursor-pointer",
                  theme.accent === a.id ? "border-primary bg-primary-soft" : "border-border hover:bg-bg-2",
                )}
              >
                <span className="h-6 w-6 rounded-full shadow-inner" style={{ background: a.color }} />
                {a.name}
              </button>
            ))}
          </div>
          <div className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-muted">โหมด</div>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-bg-2 p-1">
            {MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => update({ mode: m.id })}
                className={cn(
                  "flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs transition cursor-pointer",
                  theme.mode === m.id ? "bg-card font-semibold shadow-sm" : "text-muted",
                )}
              >
                {m.icon}
                {m.label}
              </button>
            ))}
          </div>
          {!loggedIn && <p className="mt-3 text-[11px] text-muted">เข้าสู่ระบบเพื่อบันทึกธีมไว้กับบัญชีของคุณ</p>}
        </div>
      )}
    </div>
  );
}
