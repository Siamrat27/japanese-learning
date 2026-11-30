"use client";
import { useActionState } from "react";
import { saveCourse } from "@/lib/actions/admin";
import { LEVEL_LABEL, type Course } from "@/lib/types";

export function CourseForm({ course }: { course?: Course }) {
  const [state, action, pending] = useActionState(saveCourse, undefined);
  return (
    <form action={action} className="card grid gap-4 p-6 sm:grid-cols-2">
      {course && <input type="hidden" name="id" value={course.id} />}
      <div className="sm:col-span-2">
        <label className="label">ชื่อคอร์ส *</label>
        <input className="input" name="title" required defaultValue={course?.title} />
      </div>
      <div>
        <label className="label">Slug (URL)</label>
        <input className="input" name="slug" defaultValue={course?.slug} placeholder="เว้นว่างเพื่อสร้างจากชื่อคอร์ส" />
      </div>
      <div>
        <label className="label">Emoji</label>
        <input className="input" name="emoji" defaultValue={course?.emoji ?? "🌸"} />
      </div>
      <div className="sm:col-span-2">
        <label className="label">คำอธิบายสั้น</label>
        <input className="input" name="subtitle" defaultValue={course?.subtitle ?? ""} />
      </div>
      <div className="sm:col-span-2">
        <label className="label">รายละเอียด</label>
        <textarea className="input min-h-32" name="description" defaultValue={course?.description ?? ""} />
      </div>
      <div>
        <label className="label">ระดับ</label>
        <select className="input" name="level" defaultValue={course?.level ?? "beginner"}>
          {Object.entries(LEVEL_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Tags (คั่นด้วย ,)</label>
        <input className="input" name="tags" defaultValue={course?.tags?.join(", ")} />
      </div>
      <div>
        <label className="label">ราคา (บาท) · ใส่ 0 = ฟรี</label>
        <input className="input" name="price" type="number" min={0} step="0.01" defaultValue={course?.price ?? 0} />
      </div>
      <div>
        <label className="label">เกณฑ์ผ่าน Final Exam (%)</label>
        <input className="input" name="pass_score" type="number" min={0} max={100} defaultValue={course?.pass_score ?? 80} />
      </div>
      <div className="sm:col-span-2">
        <label className="label">Cover URL (ไม่บังคับ)</label>
        <input className="input" name="cover_url" defaultValue={course?.cover_url ?? ""} />
      </div>
      <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
        <input type="checkbox" name="is_published" defaultChecked={course?.is_published} className="h-4 w-4 accent-[var(--primary)]" />
        เผยแพร่ให้ผู้ใช้เห็น
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className="btn-primary" disabled={pending}>
          {pending ? "กำลังบันทึก..." : course ? "บันทึกการแก้ไข" : "สร้างคอร์ส"}
        </button>
        {state?.ok && <span className="text-sm text-good">บันทึกแล้ว ✓</span>}
        {state?.error && <span className="text-sm text-bad">{state.error}</span>}
      </div>
    </form>
  );
}
