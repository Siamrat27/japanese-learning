import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Clock, Target } from "lucide-react";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { KIND_META, LEVEL_LABEL, activitiesLabel, type Course, type OutlineItem } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { EnrollButtons } from "./enroll-buttons";

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { user } = await getSession();

  const { data: course } = await supabase.from("courses").select("*").eq("slug", slug).maybeSingle<Course>();
  if (!course) notFound();

  const [{ data: outline }, enr, cart] = await Promise.all([
    supabase.rpc("course_outline_v2", { p_course: course.id }),
    user
      ? supabase.from("enrollments").select("progress,status").eq("course_id", course.id).eq("user_id", user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    user
      ? supabase.from("cart_items").select("course_id").eq("course_id", course.id).eq("user_id", user.id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const lessons = (outline ?? []) as OutlineItem[];
  const enrolled = !!enr.data && enr.data.status !== "cancelled";
  const totalXp = lessons.reduce((s, l) => s + l.xp, 0);

  return (
    <div className="bg-hero">
      <div className="container-x grid gap-8 py-10 lg:grid-cols-[1fr_340px]">
        <div>
          <Link href="/" className="text-sm text-muted hover:text-primary">
            ← คอร์สทั้งหมด
          </Link>
          <div className="mt-4 flex items-start gap-4">
            <div className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-primary-soft text-5xl shadow-inner">
              {course.emoji}
            </div>
            <div>
              <span className="chip">{LEVEL_LABEL[course.level]}</span>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">{course.title}</h1>
              {course.subtitle && <p className="mt-1 text-muted">{course.subtitle}</p>}
            </div>
          </div>

          {course.description && (
            <div className="card mt-6 whitespace-pre-line p-5 leading-relaxed">{course.description}</div>
          )}

          <h2 className="mb-3 mt-8 text-xl font-bold">เนื้อหาในคอร์ส</h2>
          <ol className="space-y-2">
            {lessons.map((l, i) => (
              <li key={l.id} className="card flex items-center gap-3 p-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-bg-2 text-sm font-bold text-muted">
                  {i + 1}
                </span>
                <span className="text-xl">{KIND_META[l.kind].emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{l.title}</div>
                  <div className="truncate text-xs text-muted">{activitiesLabel(l.kind, l.activities ?? [])}</div>
                </div>
                <span className="chip-muted">+{l.xp} XP</span>
              </li>
            ))}
            {lessons.length === 0 && <li className="card p-6 text-center text-muted">ยังไม่มีบทเรียน</li>}
          </ol>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5 shadow-lg">
            <div className="text-3xl font-extrabold text-primary">{formatPrice(course.price, course.currency)}</div>
            <ul className="my-5 space-y-2.5 text-sm">
              <li className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" /> {lessons.length} บทเรียน · {lessons.reduce((n, l) => n + (l.activities?.length || 1), 0)} กิจกรรม
              </li>
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" /> รวม {totalXp} XP
              </li>
              <li className="flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" /> สอบ Final Exam ได้ {course.pass_score}% ขึ้นไปเพื่อจบคอร์ส
              </li>
            </ul>
            <EnrollButtons
              courseId={course.id}
              slug={course.slug}
              loggedIn={!!user}
              enrolled={enrolled}
              inCart={!!cart.data}
              isFree={Number(course.price) === 0}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
