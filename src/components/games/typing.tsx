"use client";
import { useMemo, useRef, useState } from "react";
import { Lightbulb } from "lucide-react";
import type { TypingContent } from "@/lib/types";
import { cn, normalize, shuffle } from "@/lib/utils";
import { Feedback, GameHeader, SpeakButton } from "./shared";

export function Typing({ content, onFinish }: { content: TypingContent; onFinish: (score: number) => void }) {
  const questions = useMemo(() => shuffle(content.questions ?? []), [content]);
  const [i, setI] = useState(0);
  const [value, setValue] = useState("");
  const [result, setResult] = useState<boolean | null>(null);
  const [hint, setHint] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  if (questions.length === 0) return <p className="text-muted">ไม่มีคำถาม</p>;
  const q = questions[i];

  const check = (e: React.FormEvent) => {
    e.preventDefault();
    if (result !== null || !value.trim()) return;
    const ok = [q.answer, ...(q.accept ?? [])].some((a) => normalize(a) === normalize(value));
    setResult(ok);
    if (ok) {
      setCorrect((x) => x + (hint ? 0.5 : 1));
      setCombo((x) => x + 1);
    } else setCombo(0);
  };

  const next = () => {
    if (i + 1 >= questions.length) return onFinish(Math.round((correct / questions.length) * 100));
    setI(i + 1);
    setValue("");
    setResult(null);
    setHint(false);
    setTimeout(() => input.current?.focus(), 50);
  };

  return (
    <div>
      <GameHeader index={i} total={questions.length} combo={combo} />
      <div className="card relative grid min-h-48 place-items-center p-8 text-center">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-muted">พิมพ์คำตอบ</div>
          <h2 className="jp mt-2 text-5xl font-bold">{q.prompt}</h2>
          {hint && q.hint && <div className="anim-pop mt-3 text-sm text-primary">💡 {q.hint}</div>}
        </div>
        <SpeakButton text={q.prompt} className="absolute right-4 top-4" />
      </div>
      <form onSubmit={check} className="mt-5 flex gap-2">
        <input
          ref={input}
          autoFocus
          value={value}
          disabled={result !== null}
          onChange={(e) => setValue(e.target.value)}
          className={cn(
            "input !py-3.5 text-lg",
            result === true && "!border-good",
            result === false && "anim-shake !border-bad",
          )}
          placeholder="พิมพ์ที่นี่แล้วกด Enter"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        {q.hint && result === null && (
          <button type="button" onClick={() => setHint(true)} className="btn-ghost" title="ดูคำใบ้ (ข้อนี้จะได้คะแนนครึ่งเดียว)">
            <Lightbulb className="h-4 w-4" />
          </button>
        )}
        {result === null && <button className="btn-primary">ตรวจคำตอบ</button>}
      </form>
      {result !== null && <Feedback ok={result} answer={q.answer} onNext={next} />}
    </div>
  );
}
