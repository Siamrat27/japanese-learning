"use client";
import { useMemo, useState } from "react";
import type { MultipleChoiceContent } from "@/lib/types";
import { cn, shuffle } from "@/lib/utils";
import { Feedback, GameHeader, SpeakButton } from "./shared";

export function MultipleChoice({ content, onFinish }: { content: MultipleChoiceContent; onFinish: (score: number) => void }) {
  const questions = useMemo(() => shuffle(content.questions ?? []).map((q) => ({ ...q, choices: shuffle(q.choices) })), [content]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);

  if (questions.length === 0) return <p className="text-muted">ไม่มีคำถาม</p>;
  const q = questions[i];
  const isRight = picked === q.answer;

  const choose = (c: string) => {
    if (picked) return;
    setPicked(c);
    if (c === q.answer) {
      setCorrect((x) => x + 1);
      setCombo((x) => x + 1);
    } else setCombo(0);
  };

  const next = () => {
    if (i + 1 >= questions.length) return onFinish(Math.round((correct / questions.length) * 100));
    setI(i + 1);
    setPicked(null);
  };

  return (
    <div>
      <GameHeader index={i} total={questions.length} combo={combo} />
      <div className="card flex min-h-40 items-center justify-center gap-3 p-8 text-center">
        <h2 className="jp text-3xl font-bold">{q.prompt}</h2>
        <SpeakButton text={q.prompt} />
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {q.choices.map((c, k) => (
          <button
            key={c}
            onClick={() => choose(c)}
            className={cn(
              "card jp flex items-center gap-3 p-4 text-left text-lg font-semibold transition cursor-pointer",
              !picked && "hover:-translate-y-0.5 hover:border-primary hover:shadow-md",
              picked && c === q.answer && "border-good bg-good/10 text-good",
              picked === c && c !== q.answer && "anim-shake border-bad bg-bad/10 text-bad",
            )}
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-bg-2 text-sm text-muted">{k + 1}</span>
            {c}
          </button>
        ))}
      </div>
      {picked && <Feedback ok={isRight} answer={q.answer} onNext={next} />}
    </div>
  );
}
