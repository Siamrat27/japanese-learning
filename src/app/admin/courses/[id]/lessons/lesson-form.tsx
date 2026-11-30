"use client";
import { useActionState, useState } from "react";
import { saveLesson } from "@/lib/actions/admin";
import { KIND_META, KIND_TEMPLATE, type Lesson, type LessonKind } from "@/lib/types";

/**
 * ตอนนี้แก้ content เป็น JSON (มี template ให้ตามชนิด)
 * TODO: ทำ visual editor แยกตามชนิดบทเรียน
 */
export function LessonForm({ courseId, lesson, nextPosition }: { courseId: string; lesson?: Lesson; nextPosition: number }) {
  const [state, action, pending] = useActionState(saveLesson, undefined);
  const [kind, setKind] = useState<LessonKind>(lesson?.kind ?? "flashcards");
  const [content, setContent] = useState(JSON.stringify(lesson?.content ?? KIND_TEMPLATE[kind], null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);

  const changeKind = (k: LessonKind) => {
    setKind(k);
    if (!lesson) setContent(JSON.stringify(KIND_TEMPLATE[k], null, 2));
  };

  const validate = (v: string) => {
    setContent(v);
    try {
      JSON.parse(v);
      setJsonError(null);
    } catch (e) {
      setJsonError((e as Error).message);
    }
  };

  return (
    <form action={action} className="card grid gap-4 p-6 sm:grid-cols-[1fr_120px_120px]">
      {lesson && <input type="hidden" name="id" value={lesson.id} />}
      <input type="hidden" name="course_id" value={courseId} />
      <div>
        <label className="label">ชื่อบทเรียน *</label>
        <input className="input" name="title" required defaultValue={lesson?.title} />
      </div>
      <div>
        <label className="label">XP</label>
        <input className="input" name="xp" type="number" min={0} defaultValue={lesson?.xp ?? 10} />
      </div>
      <div>
        <label className="label">ลำดับ</label>
        <input className="input" name="position" type="number" min={0} defaultValue={lesson?.position ?? nextPosition} />
      </div>

      <div className="sm:col-span-3">
        <label className="label">ชนิดบทเรียน</label>
        <input type="hidden" name="kind" value={kind} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(Object.keys(KIND_META) as LessonKind[]).map((k) => (
            <button
              type="button"
              key={k}
              onClick={() => changeKind(k)}
              className={`flex items-center gap-2 rounded-xl border p-3 text-sm transition cursor-pointer ${
                kind === k ? "border-primary bg-primary-soft font-semibold text-primary" : "border-border hover:bg-bg-2"
              }`}
            >
              <span className="text-lg">{KIND_META[k].emoji}</span> {KIND_META[k].label}
            </button>
          ))}
        </div>
      </div>

      <div className="sm:col-span-3">
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-sm font-medium">Content (JSON)</label>
          <button type="button" className="text-xs font-semibold text-primary cursor-pointer" onClick={() => validate(JSON.stringify(KIND_TEMPLATE[kind], null, 2))}>
            ใช้ template
          </button>
        </div>
        <textarea
          name="content"
          value={content}
          onChange={(e) => validate(e.target.value)}
          spellCheck={false}
          className="input jp min-h-80 font-mono text-xs leading-relaxed"
        />
        {jsonError && <p className="mt-1 text-xs text-bad">JSON error: {jsonError}</p>}
        {kind === "final_exam" && (
          <p className="mt-1 text-xs text-muted">
            type: &quot;mc&quot; (เลือกตอบ ต้องมี choices) หรือ &quot;typing&quot; (พิมพ์ตอบ, accept = คำตอบอื่นที่ยอมรับ)
          </p>
        )}
        {kind === "fill_blank" && <p className="mt-1 text-xs text-muted">ใช้ ___ (ขีดล่าง 3 ตัว) แทนช่องว่างในประโยค</p>}
      </div>

      <div className="flex items-center gap-3 sm:col-span-3">
        <button className="btn-primary" disabled={pending || !!jsonError}>
          {pending ? "กำลังบันทึก..." : lesson ? "บันทึก" : "เพิ่มบทเรียน"}
        </button>
        {state?.error && <span className="text-sm text-bad">{state.error}</span>}
      </div>
    </form>
  );
}
