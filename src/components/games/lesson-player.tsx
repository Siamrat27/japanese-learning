"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type {
  FillBlankContent,
  FinalExamContent,
  FlashcardsContent,
  Lesson,
  MatchingContent,
  MultipleChoiceContent,
  TypingContent,
} from "@/lib/types";
import { completeLesson, type ExamResult } from "@/lib/actions/learn";
import { ProgressBar } from "../progress";
import { Stars } from "../stars";
import { Petals } from "./shared";
import { Flashcards } from "./flashcards";
import { MultipleChoice } from "./multiple-choice";
import { Typing } from "./typing";
import { Matching } from "./matching";
import { FillBlank } from "./fill-blank";
import { FinalExam } from "./final-exam";

type Done =
  | { kind: "lesson"; score: number; progress?: number; error?: string }
  | { kind: "exam"; result: ExamResult }
  | { kind: "error"; error: string };

const LESSON_PASS = 60; // ต้องได้ >= 60% ถึงนับว่าบทนี้ผ่าน (ตรงกับ complete_lesson ใน DB)

export function LessonPlayer({
  lesson,
  passScore,
  backHref,
  nextHref,
}: {
  lesson: Lesson;
  passScore: number;
  backHref: string;
  nextHref: string | null;
}) {
  const router = useRouter();
  const [done, setDone] = useState<Done | null>(null);
  const [round, setRound] = useState(0); // เปลี่ยน key เพื่อเล่นใหม่

  const finishLesson = async (score: number) => {
    setDone({ kind: "lesson", score });
    const r = await completeLesson(lesson.id, score);
    setDone({ kind: "lesson", score, progress: r.progress, error: r.error });
    router.refresh();
  };

  const retry = () => {
    setDone(null);
    setRound((r) => r + 1);
  };

  if (done) return <ResultScreen done={done} xp={lesson.xp} passScore={passScore} backHref={backHref} nextHref={nextHref} onRetry={retry} />;

  const c = lesson.content;
  const props = { onFinish: finishLesson };
  switch (lesson.kind) {
    case "flashcards":
      return <Flashcards key={round} content={c as FlashcardsContent} {...props} />;
    case "multiple_choice":
      return <MultipleChoice key={round} content={c as MultipleChoiceContent} {...props} />;
    case "typing":
      return <Typing key={round} content={c as TypingContent} {...props} />;
    case "matching":
      return <Matching key={round} content={c as MatchingContent} {...props} />;
    case "fill_blank":
      return <FillBlank key={round} content={c as FillBlankContent} {...props} />;
    case "final_exam":
      return (
        <FinalExam
          key={round}
          lessonId={lesson.id}
          content={c as FinalExamContent}
          passScore={passScore}
          onResult={(r) => {
            setDone("error" in r ? { kind: "error", error: r.error } : { kind: "exam", result: r });
            router.refresh();
          }}
        />
      );
  }
}

function ResultScreen({
  done,
  xp,
  passScore,
  backHref,
  nextHref,
  onRetry,
}: {
  done: Done;
  xp: number;
  passScore: number;
  backHref: string;
  nextHref: string | null;
  onRetry: () => void;
}) {
  if (done.kind === "error")
    return (
      <div className="card p-8 text-center">
        <div className="text-5xl">😵</div>
        <p className="mt-3 text-bad">{done.error}</p>
        <Link href={backHref} className="btn-ghost mt-4">
          กลับ
        </Link>
      </div>
    );

  const score = done.kind === "exam" ? done.result.score : done.score;
  const passed = done.kind === "exam" ? done.result.passed : score >= LESSON_PASS;
  const progress = done.kind === "exam" ? done.result.progress : done.progress;
  const error = done.kind === "lesson" ? done.error : undefined;
  const courseDone = progress === 100;

  return (
    <div className="card anim-pop relative overflow-hidden p-8 text-center">
      {passed && <Petals count={courseDone ? 60 : 28} />}
      <div className="text-7xl">{courseDone ? "🎓" : passed ? "🎉" : "💪"}</div>
      <h2 className="mt-3 text-3xl font-extrabold">
        {courseDone ? "ยินดีด้วย! คุณเรียนจบคอร์สแล้ว" : passed ? "ผ่านแล้ว! よくできました" : "ยังไม่ผ่าน ลองอีกครั้งนะ"}
      </h2>
      {done.kind === "exam" ? (
        <>
          <div className="mt-4 text-5xl font-extrabold gradient-text">
            {done.result.correct}/{done.result.total}
          </div>
          <p className="mt-1 text-sm text-muted">
            ตอบถูก {done.result.correct} จาก {done.result.total} ข้อ
            {!passed && ` · ต้องถูกอย่างน้อย ${Math.ceil((passScore * done.result.total) / 100)} ข้อ`}
          </p>
        </>
      ) : (
        <>
          <Stars score={score} className="mt-4 text-5xl" />
          {!passed && <p className="mt-2 text-sm text-muted">ตอบถูกยังไม่ถึงเกณฑ์ ต้องได้อย่างน้อย 1 ดาว</p>}
        </>
      )}
      {passed && <div className="chip mt-3">+{xp} XP</div>}

      {progress != null && (
        <div className="mx-auto mt-6 max-w-xs text-left">
          <div className="mb-1 flex justify-between text-xs text-muted">
            <span>ความคืบหน้าคอร์ส</span>
            <span className="font-semibold text-primary">{progress}%</span>
          </div>
          <ProgressBar value={progress} />
        </div>
      )}
      {error && (
        <p className="mt-4 text-xs text-muted">
          (โหมดดูตัวอย่าง — ผลไม่ถูกบันทึก เพราะยังไม่ได้ลงทะเบียนคอร์สนี้)
        </p>
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button onClick={onRetry} className="btn-ghost">
          ทำอีกครั้ง
        </button>
        <Link href={backHref} className="btn-ghost">
          กลับหน้าคอร์ส
        </Link>
        {passed && nextHref && (
          <Link href={nextHref} className="btn-primary">
            บทถัดไป →
          </Link>
        )}
      </div>
    </div>
  );
}
