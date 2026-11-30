"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type SB = Awaited<ReturnType<typeof createClient>>;

/** XP สะสมของผู้ใช้ปัจจุบัน (null ถ้าอ่านไม่ได้) */
async function myXp(supabase: SB): Promise<number | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("xp").eq("id", user.id).single();
  return data?.xp ?? null;
}

export interface XpChange {
  xpBefore: number;
  xpAfter: number;
}

export async function completeLesson(lessonId: string, score: number) {
  const supabase = await createClient();
  const xpBefore = await myXp(supabase);
  const { data, error } = await supabase.rpc("complete_lesson", {
    p_lesson: lessonId,
    p_score: Math.round(Math.max(0, Math.min(100, score))),
  });
  if (error) return { error: error.message };
  const xpAfter = await myXp(supabase);
  revalidatePath("/", "layout");
  return { progress: data as number, xpBefore: xpBefore ?? 0, xpAfter: xpAfter ?? 0 };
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
  const xpBefore = await myXp(supabase);
  const { data, error } = await supabase.rpc("submit_exam", { p_lesson: lessonId, p_answers: answers });
  if (error) return { error: error.message };
  const xpAfter = await myXp(supabase);
  revalidatePath("/", "layout");
  return { result: data as ExamResult, xpBefore: xpBefore ?? 0, xpAfter: xpAfter ?? 0 };
}
