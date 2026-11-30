"use client";
import { useState, useTransition } from "react";
import type { FinalExamContent } from "@/lib/types";
import { submitExam, type ExamResult, type XpChange } from "@/lib/actions/learn";
import { cn } from "@/lib/utils";
import { GameHeader } from "./shared";

/** Final exam: ตอบทุกข้อแล้วส่ง — ตรวจคะแนนที่ DB (เฉลยไม่ถูกส่งมาฝั่ง client) */
export function FinalExam({
  lessonId,
  content,
  passScore,
  onResult,
}: {
  lessonId: string;
  content: FinalExamContent;
  passScore: number;
  onResult: (r: ({ result: ExamResult } & XpChange) | { error: string }) => void;
}) {
  const questions = content.questions ?? [];
  const [i, setI] = useState(-1); // -1 = intro
  const [answers, setAnswers] = useState<string[]>(() => questions.map(() => ""));
  const [pending, start] = useTransition();

  if (questions.length === 0) return <p className="text-muted">ยังไม่มีข้อสอบ</p>;

  if (i === -1)
    return (
      <div className="card anim-pop p-8 text-center">
        <div className="text-6xl">🏆</div>
        <h2 className="mt-3 text-2xl font-extrabold">Final Exam</h2>
        <p className="mt-2 text-muted">
          {questions.length} ข้อ · ต้องได้อย่างน้อย <b className="text-primary">{passScore}%</b> เพื่อจบคอร์ส
        </p>
        <p className="mt-1 text-sm text-muted">สอบใหม่ได้ไม่จำกัดครั้ง</p>
        <button onClick={() => setI(0)} className="btn-primary mt-6 px-8">
          เริ่มสอบ
        </button>
      </div>
    );

  const q = questions[i];
  const set = (v: string) => setAnswers((a) => a.map((x, k) => (k === i ? v : x)));
  const last = i === questions.length - 1;
  const answeredAll = answers.every((a) => a.trim());

  const submit = () =>
    start(async () => {
      const r = await submitExam(lessonId, answers);
      onResult("result" in r && r.result ? { result: r.result, xpBefore: r.xpBefore, xpAfter: r.xpAfter } : { error: r.error ?? "unknown error" });
    });

  return (
    <div>
      <GameHeader index={i} total={questions.length} />
      <div className="card p-8 text-center">
        <div className="text-xs font-semibold text-muted">ข้อ {i + 1}</div>
        <h2 className="jp mt-2 text-3xl font-bold">{q.prompt}</h2>
      </div>

      {q.type === "mc" && q.choices ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {q.choices.map((c) => (
            <button
              key={c}
              onClick={() => set(c)}
              className={cn(
                "card jp p-4 text-left text-lg font-semibold transition cursor-pointer",
                answers[i] === c ? "border-primary bg-primary-soft ring-4 ring-primary-soft" : "hover:border-primary",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      ) : (
        <input
          className="input mt-5 !py-3.5 text-lg"
          value={answers[i]}
          onChange={(e) => set(e.target.value)}
          placeholder="พิมพ์คำตอบ"
          autoFocus
          autoComplete="off"
          onKeyDown={(e) => e.key === "Enter" && !last && answers[i].trim() && setI(i + 1)}
        />
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <button className="btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}>
          ← ก่อนหน้า
        </button>
        <div className="hidden gap-1 sm:flex">
          {questions.map((_, k) => (
            <button
              key={k}
              onClick={() => setI(k)}
              className={cn(
                "h-2.5 w-2.5 rounded-full cursor-pointer",
                k === i ? "bg-primary" : answers[k] ? "bg-primary-2" : "bg-bg-2",
              )}
              aria-label={`ข้อ ${k + 1}`}
            />
          ))}
        </div>
        {last ? (
          <button className="btn-primary" disabled={!answeredAll || pending} onClick={submit}>
            {pending ? "กำลังตรวจ..." : "ส่งข้อสอบ"}
          </button>
        ) : (
          <button className="btn-primary" disabled={!answers[i].trim()} onClick={() => setI(i + 1)}>
            ถัดไป →
          </button>
        )}
      </div>
    </div>
  );
}
