"use client";
import { useTransition } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { deleteCourse, deleteLesson, moveLesson } from "@/lib/actions/admin";

export function LessonRowActions({ id, courseId, first, last }: { id: string; courseId: string; first: boolean; last: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex gap-1">
      <button disabled={pending || first} onClick={() => start(() => moveLesson(id, courseId, -1))} className="btn-ghost btn-sm" aria-label="เลื่อนขึ้น">
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <button disabled={pending || last} onClick={() => start(() => moveLesson(id, courseId, 1))} className="btn-ghost btn-sm" aria-label="เลื่อนลง">
        <ArrowDown className="h-3.5 w-3.5" />
      </button>
      <button
        disabled={pending}
        onClick={() => confirm("ลบบทเรียนนี้?") && start(() => deleteLesson(id, courseId))}
        className="btn-ghost btn-sm text-bad"
        aria-label="ลบ"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function DeleteCourseButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() =>
        confirm("ลบคอร์สนี้? บทเรียนและ progress ของผู้เรียนจะถูกลบทั้งหมด") &&
        start(async () => {
          const r = await deleteCourse(id);
          if (r?.error) alert(r.error);
        })
      }
      className="btn-danger btn-sm"
    >
      <Trash2 className="h-3.5 w-3.5" /> ลบคอร์ส
    </button>
  );
}
