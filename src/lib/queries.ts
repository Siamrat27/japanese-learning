import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Course } from "@/lib/types";

export interface CourseWithMeta extends Course {
  lesson_count: number;
  enrolled: boolean;
  in_cart: boolean;
  progress: number | null;
}

/** Published courses + lesson counts + current user's enrollment/cart state. */
export async function getCatalog(userId?: string | null): Promise<CourseWithMeta[]> {
  const supabase = await createClient();
  const [{ data: courses }, { data: counts }, enr, cart] = await Promise.all([
    supabase.from("courses").select("*").eq("is_published", true).order("created_at"),
    supabase.rpc("course_lesson_counts"),
    userId
      ? supabase.from("enrollments").select("course_id, progress, status").eq("user_id", userId)
      : Promise.resolve({ data: [] as { course_id: string; progress: number; status: string }[] }),
    userId
      ? supabase.from("cart_items").select("course_id").eq("user_id", userId)
      : Promise.resolve({ data: [] as { course_id: string }[] }),
  ]);

  const countMap = new Map<string, number>(
    ((counts ?? []) as { course_id: string; lesson_count: number }[]).map((c) => [c.course_id, c.lesson_count]),
  );
  const enrMap = new Map((enr.data ?? []).filter((e) => e.status !== "cancelled").map((e) => [e.course_id, e.progress]));
  const cartSet = new Set((cart.data ?? []).map((c) => c.course_id));

  return ((courses ?? []) as Course[]).map((c) => ({
    ...c,
    lesson_count: countMap.get(c.id) ?? 0,
    enrolled: enrMap.has(c.id),
    in_cart: cartSet.has(c.id),
    progress: enrMap.get(c.id) ?? null,
  }));
}
