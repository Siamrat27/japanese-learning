"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function completeLesson(lessonId: string, score: number) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("complete_lesson", {
    p_lesson: lessonId,
    p_score: Math.round(Math.max(0, Math.min(100, score))),
  });
  if (error) return { error: error.message };
  revalidatePath("/learn", "layout");
  revalidatePath("/my-courses");
  return { progress: data as number };
}

export interface ExamResult {
  score: number;
  correct: number;
  total: number;
  passed: boolean;
  pass_score: number;
  progress: number;
}

/** ตรวจข้อสอบฝั่ง database (ดู submit_exam ใน migration) */
export async function submitExam(lessonId: string, answers: string[]) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_exam", { p_lesson: lessonId, p_answers: answers });
  if (error) return { error: error.message };
  revalidatePath("/learn", "layout");
  revalidatePath("/my-courses");
  return { result: data as ExamResult };
}
