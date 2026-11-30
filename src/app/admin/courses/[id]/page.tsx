import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { KIND_META, activitiesLabel, toSections, type Course, type Lesson } from "@/lib/types";
import { CourseForm } from "../course-form";
import { DeleteCourseButton, LessonRowActions } from "./row-actions";

export default async function EditCoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: course }, { data: lessons }] = await Promise.all([
    supabase.from("courses").select("*").eq("id", id).maybeSingle<Course>(),
    supabase.from("lessons").select("id,title,kind,xp,position,content").eq("course_id", id).order("position"),
  ]);
  if (!course) notFound();
  const list = (lessons ?? []) as Omit<Lesson, "course_id">[];
  const hasExam = list.some((l) => l.kind === "final_exam");

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin/courses" className="text-sm text-muted hover:text-primary">
          ← คอร์สทั้งหมด
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold">
            {course.emoji} {course.title}
          </h1>
          <div className="flex gap-2">
            <Link href={`/courses/${course.slug}`} target="_blank" className="btn-ghost btn-sm">
              <ExternalLink className="h-3.5 w-3.5" /> ดูหน้าคอร์ส
            </Link>
            <DeleteCourseButton id={course.id} />
          </div>
        </div>
      </div>

      <CourseForm course={course} />

      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">บทเรียน ({list.length} part)</h2>
            {list.length > 0 && (
              <p className="text-xs text-muted">
                ผ่าน 1 part = ความคืบหน้าเพิ่ม {Math.round((100 / list.length) * 10) / 10}% · ระบบคำนวณให้อัตโนมัติ
              </p>
            )}
          </div>
          <Link href={`/admin/courses/${id}/lessons/new`} className="btn-primary btn-sm">
            <Plus className="h-3.5 w-3.5" /> เพิ่มบทเรียน
          </Link>
        </div>
        {!hasExam && (
          <p className="mb-3 rounded-xl bg-primary-soft px-3 py-2 text-sm text-primary">
            💡 คอร์สนี้ยังไม่มี Final Exam — ผู้เรียนจะจบคอร์สได้เมื่อผ่านทุกบท
          </p>
        )}
        <div className="card divide-y divide-border">
          {list.map((l, i) => (
            <div key={l.id} className="flex items-center gap-3 p-3">
              <span className="w-6 text-center text-sm font-bold text-muted">{i + 1}</span>
              <span className="text-xl">{KIND_META[l.kind].emoji}</span>
              <Link href={`/admin/courses/${id}/lessons/${l.id}`} className="min-w-0 flex-1 hover:text-primary">
                <div className="truncate font-medium">{l.title}</div>
                <div className="text-xs text-muted">
                  {activitiesLabel(l.kind, toSections(l.kind, l.content).map((s) => s.type))} · {l.xp} XP
                </div>
              </Link>
              <LessonRowActions id={l.id} courseId={id} first={i === 0} last={i === list.length - 1} />
            </div>
          ))}
          {list.length === 0 && <div className="p-8 text-center text-sm text-muted">ยังไม่มีบทเรียน</div>}
        </div>
      </section>
    </div>
  );
}
