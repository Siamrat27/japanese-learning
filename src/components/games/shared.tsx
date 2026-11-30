"use client";
import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** แถบบนสุดของเกม: progress + combo */
export function GameHeader({ index, total, combo }: { index: number; total: number; combo?: number }) {
  return (
    <div className="mb-6 flex items-center gap-3">
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-bg-2">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary to-primary-2 transition-all duration-500"
          style={{ width: `${(index / Math.max(total, 1)) * 100}%` }}
        />
      </div>
      {!!combo && combo >= 2 && <span className="chip anim-pop">🔥 x{combo}</span>}
      <span className="text-xs font-semibold text-muted">
        {Math.min(index + 1, total)}/{total}
      </span>
    </div>
  );
}

/** อ่านออกเสียงภาษาญี่ปุ่นด้วย Web Speech API (ฟรี ไม่ต้องใช้ API key) */
export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ja-JP";
  u.rate = 0.85;
  window.speechSynthesis.speak(u);
}

export function SpeakButton({ text, className }: { text: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speak(text);
      }}
      className={cn("grid h-10 w-10 place-items-center rounded-full bg-primary-soft text-primary transition hover:scale-110 cursor-pointer", className)}
      aria-label="ฟังเสียง"
    >
      <Volume2 className="h-5 w-5" />
    </button>
  );
}

export function Feedback({ ok, answer, onNext }: { ok: boolean; answer?: string; onNext: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Enter" && onNext();
    const t = setTimeout(() => window.addEventListener("keydown", h), 150);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", h);
    };
  }, [onNext]);
  return (
    <div
      className={cn(
        "anim-pop mt-6 flex items-center justify-between gap-3 rounded-2xl p-4",
        ok ? "bg-good/15 text-good" : "bg-bad/10 text-bad",
      )}
    >
      <div>
        <div className="font-bold">{ok ? pick(PRAISE) : "ยังไม่ถูก ไม่เป็นไรนะ จำไว้ข้อนี้"}</div>
        {!ok && answer && (
          <div className="text-sm">
            คำตอบที่ถูก: <span className="jp font-semibold">{answer}</span>
          </div>
        )}
      </div>
      <button onClick={onNext} className={cn("btn", ok ? "bg-good text-white" : "bg-bad text-white")}>
        ต่อไป →
      </button>
    </div>
  );
}

const PRAISE = ["すごい！ เก่งมาก!", "正解！ ถูกต้อง!", "いいね！ เยี่ยม!", "完璧！ เพอร์เฟกต์!"];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/** กลีบซากุระโปรยตอนจบบท */
export function Petals({ count = 28 }: { count?: number }) {
  const [items, setItems] = useState<{ left: number; dur: number; delay: number; size: number; emoji: string }[]>([]);
  useEffect(() => {
    setItems(
      Array.from({ length: count }, () => ({
        left: Math.random() * 100,
        dur: 3 + Math.random() * 3,
        delay: Math.random() * 1.5,
        size: 14 + Math.random() * 16,
        emoji: pick(["🌸", "🌸", "✨", "🎉"]),
      })),
    );
  }, [count]);
  return (
    <>
      {items.map((p, i) => (
        <span
          key={i}
          className="petal"
          style={{ left: `${p.left}vw`, fontSize: p.size, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }}
        >
          {p.emoji}
        </span>
      ))}
    </>
  );
}
