import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Course, FinalExamContent, Lesson } from "@/lib/types";
import { LessonPlayer } from "@/components/games/lesson-player";
import { computeUnlocks } from "../unlock";

export default async function LessonPage({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params;
  const { user, profile } = await requireUser(`/learn/${slug}/${lessonId}`);
  const supabase = await createClient();

  const { data: course } = await supabase.from("courses").select("*").eq("slug", slug).maybeSingle<Course>();
  if (!course) notFound();

  const [{ data: lessons }, { data: lp }] = await Promise.all([
    supabase.from("lessons").select("*").eq("course_id", course.id).order("position"),
    supabase.from("lesson_progress").select("lesson_id,completed").eq("user_id", user.id).eq("course_id", course.id),
  ]);
  const list = (lessons ?? []) as Lesson[];
  const idx = list.findIndex((l) => l.id === lessonId);
  if (idx < 0) redirect(`/learn/${slug}`); // ไม่พบ หรือไม่ได้ลงทะเบียน (RLS)

  const isAdmin = profile.role === "admin";
  const unlocked = computeUnlocks(list, new Map((lp ?? []).map((p) => [p.lesson_id, p])), isAdmin);
  if (!unlocked[idx]) redirect(`/learn/${slug}`);

  const lesson = list[idx];
  // ไม่ส่งเฉลยข้อสอบไปฝั่ง client — ตรวจใน DB (submit_exam)
  if (lesson.kind === "final_exam") {
    const c = lesson.content as FinalExamContent;
    lesson.content = {
      questions: (c.questions ?? []).map((q) => ({ type: q.type, prompt: q.prompt, choices: q.choices })),
    };
  }

  const next = list[idx + 1];

  return (
    <div className="container-x max-w-2xl py-6">
      <div className="mb-4 flex items-center justify-between text-sm">
        <Link href={`/learn/${slug}`} className="text-muted hover:text-primary">
          ✕ ออกจากบทเรียน
        </Link>
        <span className="font-semibold text-muted">
          {course.emoji} {course.title} · บทที่ {idx + 1}/{list.length}
        </span>
      </div>
      <LessonPlayer
        lesson={lesson}
        passScore={course.pass_score}
        backHref={`/learn/${slug}`}
        nextHref={next ? `/learn/${slug}/${next.id}` : null}
      />
    </div>
  );
}
