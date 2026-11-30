"use client";
import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { grantCourse, revokeEnrollment } from "@/lib/actions/admin";

export function GrantCourse({ userId, courses }: { userId: string; courses: { id: string; title: string; emoji: string | null }[] }) {
  const [courseId, setCourseId] = useState("");
  const [pending, start] = useTransition();
  if (courses.length === 0) return null;
  return (
    <div className="flex gap-2">
      <select className="input !py-1.5 text-xs" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
        <option value="">— เลือกคอร์ส —</option>
        {courses.map((c) => (
          <option key={c.id} value={c.id}>
            {c.emoji} {c.title}
          </option>
        ))}
      </select>
      <button
        disabled={!courseId || pending}
        onClick={() =>
          start(async () => {
            const r = await grantCourse(userId, courseId);
            if (r.error) alert(r.error);
            setCourseId("");
          })
        }
        className="btn-primary btn-sm whitespace-nowrap"
      >
        <Plus className="h-3.5 w-3.5" /> ให้สิทธิ์
      </button>
    </div>
  );
}

export function RevokeButton({ userId, courseId }: { userId: string; courseId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => confirm("ยกเลิกการลงทะเบียนคอร์สนี้?") && start(() => revokeEnrollment(userId, courseId))}
      className="btn-ghost btn-sm text-bad"
      aria-label="ยกเลิก"
    >
      <X className="h-3.5 w-3.5" />
    </button>
  );
}
