"use client";
import { useEffect, useMemo, useState } from "react";
import { Timer } from "lucide-react";
import type { MatchingContent } from "@/lib/types";
import { cn, shuffle } from "@/lib/utils";
import { GameHeader } from "./shared";

/** จับคู่: แตะซ้าย 1 ตัว ขวา 1 ตัว — จับเวลา + นับครั้งที่ผิด */
export function Matching({ content, onFinish }: { content: MatchingContent; onFinish: (score: number) => void }) {
  const pairs = content.pairs ?? [];
  const left = useMemo(() => shuffle(pairs.map((p, i) => ({ id: i, text: p.left }))), [pairs]);
  const right = useMemo(() => shuffle(pairs.map((p, i) => ({ id: i, text: p.right }))), [pairs]);
  const [selL, setSelL] = useState<number | null>(null);
  const [selR, setSelR] = useState<number | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [wrong, setWrong] = useState<[number, number] | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (selL === null || selR === null) return;
    if (selL === selR) {
      const m = new Set(matched).add(selL);
      setMatched(m);
      setSelL(null);
      setSelR(null);
      if (m.size === pairs.length) {
        setTimeout(() => onFinish(Math.round((pairs.length / (pairs.length + mistakes)) * 100)), 500);
      }
    } else {
      setWrong([selL, selR]);
      setMistakes((x) => x + 1);
      const t = setTimeout(() => {
        setWrong(null);
        setSelL(null);
        setSelR(null);
      }, 500);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selL, selR]);

  if (pairs.length === 0) return <p className="text-muted">ไม่มีคู่</p>;

  const tile = (side: "L" | "R", id: number, text: string) => {
    const sel = side === "L" ? selL === id : selR === id;
    const isWrong = wrong && (side === "L" ? wrong[0] === id : wrong[1] === id);
    const done = matched.has(id);
    return (
      <button
        key={side + id}
        disabled={done || !!wrong}
        onClick={() => (side === "L" ? setSelL(id) : setSelR(id))}
        className={cn(
          "card jp min-h-16 w-full p-3 text-center text-lg font-semibold transition cursor-pointer",
          done && "scale-95 border-good bg-good/10 text-good opacity-50",
          sel && !isWrong && "border-primary bg-primary-soft ring-4 ring-primary-soft",
          isWrong && "anim-shake border-bad bg-bad/10 text-bad",
          !done && !sel && "hover:-translate-y-0.5 hover:shadow-md",
        )}
      >
        {text}
      </button>
    );
  };

  return (
    <div>
      <GameHeader index={matched.size} total={pairs.length} />
      <div className="mb-4 flex justify-between text-sm text-muted">
        <span className="inline-flex items-center gap-1">
          <Timer className="h-4 w-4" /> {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </span>
        <span>ผิด {mistakes} ครั้ง</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-3">{left.map((t) => tile("L", t.id, t.text))}</div>
        <div className="space-y-3">{right.map((t) => tile("R", t.id, t.text))}</div>
      </div>
    </div>
  );
}
