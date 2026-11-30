import type { LessonKind } from "@/lib/types";

/**
 * บทเรียนปลดล็อกทีละบท: บทแรกเปิดเสมอ, บทถัดไปเปิดเมื่อบทก่อนหน้าผ่าน
 * Final exam เปิดเมื่อบทที่ไม่ใช่ exam ผ่านครบทุกบท
 */
export function computeUnlocks(
  lessons: { id: string; kind: LessonKind }[],
  progress: Map<string, { completed: boolean }>,
  isAdmin = false,
): boolean[] {
  if (isAdmin) return lessons.map(() => true);
  const allNonExamDone = lessons.filter((l) => l.kind !== "final_exam").every((l) => progress.get(l.id)?.completed);
  return lessons.map((l, i) => {
    if (l.kind === "final_exam") return allNonExamDone;
    if (i === 0) return true;
    return !!progress.get(lessons[i - 1].id)?.completed;
  });
}
