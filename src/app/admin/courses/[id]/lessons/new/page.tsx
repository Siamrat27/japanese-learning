import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { LessonForm } from "../lesson-form";

export default async function NewLessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { count } = await supabase.from("lessons").select("*", { count: "exact", head: true }).eq("course_id", id);
  return (
    <div>
      <Link href={`/admin/courses/${id}`} className="text-sm text-muted hover:text-primary">
        ← กลับไปที่คอร์ส
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-extrabold">เพิ่มบทเรียน</h1>
      <LessonForm courseId={id} nextPosition={(count ?? 0) + 1} />
    </div>
  );
}
