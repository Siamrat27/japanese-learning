"use client";
import { useState } from "react";
import { RotateCcw, ThumbsUp } from "lucide-react";
import type { FlashcardsContent } from "@/lib/types";
import { cn } from "@/lib/utils";
import { GameHeader, SpeakButton } from "./shared";

/** การ์ดพลิก: กด "จำได้" หรือ "ทวนอีกรอบ" — การ์ดที่ยังไม่แม่นจะวนกลับมาท้ายกอง */
export function Flashcards({ content, onFinish }: { content: FlashcardsContent; onFinish: (score: number) => void }) {
  const cards = content.cards ?? [];
  const [queue, setQueue] = useState(() => cards.map((_, i) => i));
  const [flipped, setFlipped] = useState(false);
  const [missed, setMissed] = useState<Set<number>>(new Set());
  const [doneCount, setDoneCount] = useState(0);

  if (cards.length === 0) return <p className="text-muted">ไม่มีการ์ด</p>;
  const card = cards[queue[0]];

  const answer = (known: boolean) => {
    const [head, ...rest] = queue;
    setFlipped(false);
    if (!known) {
      setMissed((m) => new Set(m).add(head));
      setTimeout(() => setQueue([...rest, head]), 150);
      return;
    }
    setDoneCount((d) => d + 1);
    if (rest.length === 0) {
      onFinish(Math.round(((cards.length - missed.size) / cards.length) * 100));
      return;
    }
    setTimeout(() => setQueue(rest), 150);
  };

  return (
    <div>
      <GameHeader index={doneCount} total={cards.length} />
      <div className={cn("flip mx-auto h-80 w-full max-w-md cursor-pointer select-none", flipped && "is-flipped")} onClick={() => setFlipped((f) => !f)}>
        <div className="flip-inner relative h-full w-full">
          <div className="flip-face card absolute inset-0 grid place-items-center p-6 text-center shadow-xl">
            <div>
              <div className="jp text-6xl font-bold sm:text-7xl">{card.front}</div>
              <div className="mt-6 text-sm text-muted">แตะเพื่อพลิกการ์ด</div>
            </div>
            <SpeakButton text={card.front} className="absolute right-4 top-4" />
          </div>
          <div className="flip-face flip-back card absolute inset-0 grid place-items-center bg-gradient-to-br from-primary-soft to-card p-6 text-center shadow-xl">
            <div>
              {card.reading && <div className="text-lg font-semibold text-primary">{card.reading}</div>}
              <div className="mt-1 text-3xl font-extrabold">{card.back}</div>
              {card.example && <div className="jp mt-4 text-sm text-muted">{card.example}</div>}
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-3">
        <button onClick={() => answer(false)} className="btn-ghost py-3.5">
          <RotateCcw className="h-4 w-4" /> ทวนอีกรอบ
        </button>
        <button onClick={() => answer(true)} className="btn-primary py-3.5">
          <ThumbsUp className="h-4 w-4" /> จำได้แล้ว
        </button>
      </div>
    </div>
  );
}
