import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Lock, Play } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { KIND_META, LEVEL_LABEL, activitiesLabel, toSections, type Course, type Lesson } from "@/lib/types";
import { ProgressRing } from "@/components/progress";
import { Stars } from "@/components/stars";
import { cn } from "@/lib/utils";
import { computeUnlocks } from "./unlock";

export default async function LearnCoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, profile } = await requireUser(`/learn/${slug}`);
  const supabase = await createClient();

  const { data: course } = await supabase.from("courses").select("*").eq("slug", slug).maybeSingle<Course>();
  if (!course) notFound();

  const [{ data: enr }, { data: lessons }, { data: lp }] = await Promise.all([
    supabase.from("enrollments").select("progress,status").eq("user_id", user.id).eq("course_id", course.id).maybeSingle(),
    supabase.from("lessons").select("id,position,title,kind,xp,course_id,content").eq("course_id", course.id).order("position"),
    supabase.from("lesson_progress").select("lesson_id,best_score,completed").eq("user_id", user.id).eq("course_id", course.id),
  ]);

  const isAdmin = profile.role === "admin";
  if ((!enr || enr.status === "cancelled") && !isAdmin) {
    return (
      <div className="container-x py-20 text-center">
        <div className="text-5xl">🔒</div>
        <p className="mt-3 text-muted">คุณยังไม่ได้ลงทะเบียนคอร์สนี้</p>
        <Link href={`/courses/${slug}`} className="btn-primary mt-4">
          ไปหน้าคอร์ส
        </Link>
      </div>
    );
  }

  const list = (lessons ?? []) as Lesson[];
  const progressMap = new Map((lp ?? []).map((p) => [p.lesson_id, p]));
  const unlocked = computeUnlocks(list, progressMap, isAdmin);
  const progress = enr?.progress ?? 0;
  const nextLesson = list.find((l, i) => unlocked[i] && !progressMap.get(l.id)?.completed);
  const earnedXp = list.filter((l) => progressMap.get(l.id)?.completed).reduce((s, l) => s + l.xp, 0);

  return (
    <div className="bg-hero">
      <div className="container-x max-w-3xl py-10">
        <Link href="/my-courses" className="text-sm text-muted hover:text-primary">
          ← คอร์สของฉัน
        </Link>
        <div className="card mt-4 flex flex-col items-center gap-6 p-6 sm:flex-row">
          <ProgressRing value={progress} size={110} />
          <div className="flex-1 text-center sm:text-left">
            <span className="chip">
              {course.emoji} {LEVEL_LABEL[course.level]}
            </span>
            <h1 className="mt-2 text-2xl font-extrabold">{course.title}</h1>
            <p className="text-sm text-muted">
              ⭐ {earnedXp} XP · {progress === 100 ? "🎉 คุณเรียนจบคอร์สนี้แล้ว" : `สอบ Final Exam ให้ได้ ${course.pass_score}% ขึ้นไปเพื่อจบคอร์ส`}
            </p>
          </div>
          {nextLesson && (
            <Link href={`/learn/${slug}/${nextLesson.id}`} className="btn-primary">
              <Play className="h-4 w-4" /> {progressMap.size === 0 ? "เริ่มเรียน" : "เรียนต่อ"}
            </Link>
          )}
        </div>

        {/* learning path */}
        <ol className="relative mt-10 space-y-5">
          {list.map((l, i) => {
            const p = progressMap.get(l.id);
            const open = unlocked[i];
            const done = !!p?.completed;
            const offset = ["sm:ml-0", "sm:ml-16", "sm:ml-28", "sm:ml-16"][i % 4];
            const node = (
              <div
                className={cn(
                  "card flex items-center gap-4 p-4 transition",
                  offset,
                  "sm:max-w-md",
                  open ? "hover:-translate-y-0.5 hover:shadow-lg" : "opacity-60",
                  l.kind === "final_exam" && "border-primary/50 ring-4 ring-primary-soft",
                )}
              >
                <div
                  className={cn(
                    "grid h-14 w-14 shrink-0 place-items-center rounded-full text-2xl shadow-md",
                    done ? "bg-good text-white" : open ? "bg-gradient-to-br from-primary to-primary-2 text-primary-fg" : "bg-bg-2",
                  )}
                >
                  {done ? <Check className="h-7 w-7" /> : open ? KIND_META[l.kind].emoji : <Lock className="h-5 w-5 text-muted" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{l.title}</div>
                  <div className="text-xs text-muted">
                    {activitiesLabel(l.kind, toSections(l.kind, l.content).map((s) => s.type))} · +{l.xp} XP
                  </div>
                </div>
                {p &&
                  (l.kind === "final_exam" ? (
                    <span className={done ? "chip" : "chip-muted"}>{done ? "สอบผ่านแล้ว" : "ยังไม่ผ่าน"}</span>
                  ) : (
                    <Stars score={p.best_score} className="shrink-0 text-base" />
                  ))}
              </div>
            );
            return <li key={l.id}>{open ? <Link href={`/learn/${slug}/${l.id}`}>{node}</Link> : node}</li>;
          })}
        </ol>
      </div>
    </div>
  );
}
