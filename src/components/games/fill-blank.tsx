"use client";
import { useMemo, useState } from "react";
import type { FillBlankContent } from "@/lib/types";
import { cn, normalize, shuffle } from "@/lib/utils";
import { Feedback, GameHeader } from "./shared";

/** เติมคำในประโยค — มี choices = เลือก, ไม่มี = พิมพ์ */
export function FillBlank({ content, onFinish }: { content: FillBlankContent; onFinish: (score: number) => void }) {
  const questions = useMemo(
    () => shuffle(content.questions ?? []).map((q) => ({ ...q, choices: q.choices ? shuffle(q.choices) : undefined })),
    [content],
  );
  const [i, setI] = useState(0);
  const [value, setValue] = useState("");
  const [result, setResult] = useState<boolean | null>(null);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);

  if (questions.length === 0) return <p className="text-muted">ไม่มีคำถาม</p>;
  const q = questions[i];
  const [before, after] = q.sentence.split("___");

  const submit = (v: string) => {
    if (result !== null || !v.trim()) return;
    setValue(v);
    const ok = normalize(v) === normalize(q.answer);
    setResult(ok);
    if (ok) {
      setCorrect((x) => x + 1);
      setCombo((x) => x + 1);
    } else setCombo(0);
  };

  const next = () => {
    if (i + 1 >= questions.length) return onFinish(Math.round((correct / questions.length) * 100));
    setI(i + 1);
    setValue("");
    setResult(null);
  };

  return (
    <div>
      <GameHeader index={i} total={questions.length} combo={combo} />
      <div className="card p-8 text-center">
        <div className="text-xs font-semibold uppercase tracking-widest text-muted">เติมคำในช่องว่าง</div>
        <p className="jp mt-4 text-3xl font-bold leading-relaxed">
          {before}
          <span
            className={cn(
              "mx-1 inline-block min-w-24 rounded-lg border-b-4 px-2",
              result === null ? "border-primary text-primary" : result ? "border-good text-good" : "border-bad text-bad",
            )}
          >
            {value || " "}
          </span>
          {after}
        </p>
        {q.translation && <p className="mt-3 text-sm text-muted">{q.translation}</p>}
      </div>

      {q.choices ? (
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {q.choices.map((c) => (
            <button
              key={c}
              disabled={result !== null}
              onClick={() => submit(c)}
              className={cn(
                "card jp px-5 py-3 text-lg font-semibold transition cursor-pointer",
                result === null && "hover:-translate-y-0.5 hover:border-primary",
                result !== null && c === q.answer && "border-good bg-good/10",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(value);
          }}
          className="mt-5 flex gap-2"
        >
          <input className="input !py-3.5 text-lg" value={value} onChange={(e) => setValue(e.target.value)} disabled={result !== null} autoFocus />
          {result === null && <button className="btn-primary">ตรวจคำตอบ</button>}
        </form>
      )}
      {result !== null && <Feedback ok={result} answer={q.answer} onNext={next} />}
    </div>
  );
}
