"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KIND_META, toSections, type FinalExamContent, type Lesson, type Section } from "@/lib/types";
import { cn } from "@/lib/utils";
import { completeLesson, type ExamResult, type XpChange } from "@/lib/actions/learn";
import { levelOf } from "@/lib/level";
import { LevelBar } from "../level";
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
  | ({ kind: "lesson"; score: number; progress?: number; error?: string } & Partial<XpChange>)
  | ({ kind: "exam"; result: ExamResult } & XpChange)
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
    setDone({ kind: "lesson", score, progress: r.progress, error: r.error, xpBefore: r.xpBefore, xpAfter: r.xpAfter });
    router.refresh();
  };

  const retry = () => {
    setDone(null);
    setRound((r) => r + 1);
  };

  if (done) return <ResultScreen done={done} xp={lesson.xp} passScore={passScore} backHref={backHref} nextHref={nextHref} onRetry={retry} />;

  if (lesson.kind === "final_exam")
    return (
      <FinalExam
        key={round}
        lessonId={lesson.id}
        content={lesson.content as FinalExamContent}
        passScore={passScore}
        onResult={(r) => {
          setDone("error" in r ? { kind: "error", error: r.error } : { kind: "exam", ...r });
          router.refresh();
        }}
      />
    );

  // บทเรียนทั่วไป (mixed หรือแบบเก่า 1 กิจกรรม) → เล่นทีละกิจกรรมตามลำดับ
  return <SectionsPlayer key={round} sections={toSections(lesson.kind, lesson.content)} onFinish={finishLesson} />;
}

/** เล่นกิจกรรมใน part ตามลำดับ · คะแนน part = ค่าเฉลี่ยของทุกกิจกรรม */
function SectionsPlayer({ sections, onFinish }: { sections: Section[]; onFinish: (score: number) => void }) {
  const [i, setI] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [between, setBetween] = useState(false); // หน้าคั่นระหว่างกิจกรรม

  if (sections.length === 0) return <div className="card p-8 text-center text-muted">บทเรียนนี้ยังไม่มีเนื้อหา</div>;

  const finishSection = (score: number) => {
    const all = [...scores, score];
    setScores(all);
    if (i + 1 >= sections.length) onFinish(Math.round(all.reduce((a, b) => a + b, 0) / all.length));
    else setBetween(true);
  };

  const s = sections[i];
  const multi = sections.length > 1;

  if (between) {
    const nextS = sections[i + 1];
    return (
      <div className="card anim-pop p-8 text-center">
        <div className="text-5xl">✨</div>
        <h2 className="mt-3 text-xl font-bold">{KIND_META[s.type].label} เสร็จแล้ว</h2>
        <p className="mt-1 text-sm text-muted">
          กิจกรรมถัดไป ({i + 2}/{sections.length}): {KIND_META[nextS.type].emoji} {KIND_META[nextS.type].label}
        </p>
        <button
          autoFocus
          onClick={() => {
            setI(i + 1);
            setBetween(false);
          }}
          className="btn-primary mt-6 px-8"
        >
          ไปต่อ →
        </button>
      </div>
    );
  }

  return (
    <div>
      {multi && (
        <div className="mb-4 flex items-center gap-2 overflow-x-auto text-xs">
          {sections.map((x, k) => (
            <span
              key={k}
              className={cn(
                "whitespace-nowrap rounded-full px-2.5 py-1 font-medium",
                k === i ? "bg-primary text-primary-fg" : k < i ? "bg-good/15 text-good" : "bg-bg-2 text-muted",
              )}
            >
              {k < i ? "✓" : KIND_META[x.type].emoji} {KIND_META[x.type].label}
            </span>
          ))}
        </div>
      )}
      <Activity key={i} section={s} onFinish={finishSection} />
    </div>
  );
}

function Activity({ section: s, onFinish }: { section: Section; onFinish: (score: number) => void }) {
  switch (s.type) {
    case "flashcards":
      return <Flashcards content={s} onFinish={onFinish} />;
    case "multiple_choice":
      return <MultipleChoice content={s} onFinish={onFinish} />;
    case "typing":
      return <Typing content={s} onFinish={onFinish} />;
    case "matching":
      return <Matching content={s} onFinish={onFinish} />;
    case "fill_blank":
      return <FillBlank content={s} onFinish={onFinish} />;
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
  const xpBefore = done.xpBefore;
  const xpAfter = done.xpAfter;
  const gained = xpBefore != null && xpAfter != null ? xpAfter - xpBefore : 0;
  const leveledUp = gained > 0 && levelOf(xpAfter!).level > levelOf(xpBefore!).level;

  return (
    <div className="card anim-pop relative overflow-hidden p-8 text-center">
      {passed && <Petals count={courseDone || leveledUp ? 60 : 28} />}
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
      {gained > 0 && <div className="chip anim-pop mt-3">+{gained} XP</div>}
      {passed && gained === 0 && xpAfter != null && <p className="mt-2 text-xs text-muted">ผ่านบทนี้ไปแล้ว ทำซ้ำไม่ได้ XP เพิ่ม</p>}

      {xpAfter != null && (
        <div className="mx-auto mt-5 max-w-xs rounded-2xl border border-border bg-bg-2/50 p-3 text-left">
          {leveledUp && (
            <div className="anim-pop mb-2 text-center text-sm font-extrabold text-orange-500">
              🎊 LEVEL UP! ขึ้นเป็น Lv.{levelOf(xpAfter).level}
            </div>
          )}
          <LevelBar xp={xpAfter} compact />
        </div>
      )}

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
