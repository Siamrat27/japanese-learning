import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Lesson } from "@/lib/types";
import { LessonForm } from "../lesson-form";

export default async function EditLessonPage({ params }: { params: Promise<{ id: string; lessonId: string }> }) {
  const { id, lessonId } = await params;
  const supabase = await createClient();
  const { data: lesson } = await supabase.from("lessons").select("*").eq("id", lessonId).maybeSingle<Lesson>();
  if (!lesson) notFound();
  return (
    <div>
      <Link href={`/admin/courses/${id}`} className="text-sm text-muted hover:text-primary">
        ← กลับไปที่คอร์ส
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-extrabold">แก้ไข: {lesson.title}</h1>
      <LessonForm courseId={id} lesson={lesson} nextPosition={lesson.position} />
    </div>
  );
}
