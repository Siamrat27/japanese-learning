"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { LessonKind, Role } from "@/lib/types";
import { slugify } from "@/lib/utils";

export type ActionState = { error?: string; ok?: boolean } | undefined;

/* ============================ COURSES ============================ */

export async function saveCourse(_: ActionState, fd: FormData): Promise<ActionState> {
  const { profile } = await requireAdmin();
  const supabase = await createClient();
  const id = String(fd.get("id") ?? "");
  const title = String(fd.get("title") ?? "").trim();
  if (!title) return { error: "กรุณาใส่ชื่อคอร์ส" };

  const row = {
    title,
    slug: slugify(String(fd.get("slug") || title)) || `course-${Date.now()}`,
    subtitle: String(fd.get("subtitle") ?? "").trim() || null,
    description: String(fd.get("description") ?? "").trim() || null,
    level: String(fd.get("level") ?? "beginner"),
    emoji: String(fd.get("emoji") ?? "").trim() || "🌸",
    cover_url: String(fd.get("cover_url") ?? "").trim() || null,
    tags: String(fd.get("tags") ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    price: Number(fd.get("price") ?? 0) || 0,
    pass_score: Math.min(100, Math.max(0, Number(fd.get("pass_score") ?? 80) || 80)),
    is_published: fd.get("is_published") === "on",
  };

  if (id) {
    const { error } = await supabase.from("courses").update(row).eq("id", id);
    if (error) return { error: error.message };
    revalidatePath("/", "layout");
    return { ok: true };
  }

  const { data, error } = await supabase
    .from("courses")
    .insert({ ...row, created_by: profile.id })
    .select("id")
    .single();
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  redirect(`/admin/courses/${data.id}`);
}

export async function deleteCourse(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("courses").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  redirect("/admin/courses");
}

export async function togglePublish(id: string, publish: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from("courses").update({ is_published: publish }).eq("id", id);
  revalidatePath("/", "layout");
}

/* ============================ LESSONS ============================ */

export async function saveLesson(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const id = String(fd.get("id") ?? "");
  const course_id = String(fd.get("course_id") ?? "");
  const title = String(fd.get("title") ?? "").trim();
  const kind = String(fd.get("kind") ?? "mixed") as LessonKind;
  if (!title) return { error: "กรุณาใส่ชื่อบทเรียน" };
  if (!["mixed", "final_exam", "flashcards", "multiple_choice", "typing", "matching", "fill_blank"].includes(kind))
    return { error: "ชนิดบทเรียนไม่ถูกต้อง" };

  let content: unknown;
  try {
    content = JSON.parse(String(fd.get("content") ?? "{}"));
  } catch {
    return { error: "Content ไม่ใช่ JSON ที่ถูกต้อง" };
  }
  const c = content as { sections?: unknown[]; questions?: unknown[] };
  if (kind === "mixed" && !c?.sections?.length) return { error: "เพิ่มกิจกรรมอย่างน้อย 1 อย่าง" };
  if (kind === "final_exam" && !c?.questions?.length) return { error: "เพิ่มข้อสอบอย่างน้อย 1 ข้อ" };

  const row = {
    course_id,
    title,
    kind,
    xp: Number(fd.get("xp") ?? 10) || 10,
    position: Number(fd.get("position") ?? 0) || 0,
    content,
  };

  const { error } = id
    ? await supabase.from("lessons").update(row).eq("id", id)
    : await supabase.from("lessons").insert(row);
  if (error) return { error: error.message };
  revalidatePath(`/admin/courses/${course_id}`);
  redirect(`/admin/courses/${course_id}`);
}

export async function deleteLesson(id: string, courseId: string) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from("lessons").delete().eq("id", id);
  revalidatePath(`/admin/courses/${courseId}`);
}

export async function moveLesson(id: string, courseId: string, dir: -1 | 1) {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("lessons").select("id, position").eq("course_id", courseId).order("position");
  if (!data) return;
  const idx = data.findIndex((l) => l.id === id);
  const swap = idx + dir;
  if (idx < 0 || swap < 0 || swap >= data.length) return;
  const ordered = [...data];
  [ordered[idx], ordered[swap]] = [ordered[swap], ordered[idx]];
  await Promise.all(ordered.map((l, i) => supabase.from("lessons").update({ position: i + 1 }).eq("id", l.id)));
  revalidatePath(`/admin/courses/${courseId}`);
}

/* ============================= USERS ============================= */

export async function setUserRole(userId: string, role: Role) {
  const { profile } = await requireAdmin();
  if (userId === profile.id) return { error: "ไม่สามารถเปลี่ยน role ของตัวเองได้" };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  revalidatePath("/admin/users");
  return { error: error?.message };
}

export async function setUserActive(userId: string, active: boolean) {
  const { profile } = await requireAdmin();
  if (userId === profile.id) return { error: "ไม่สามารถระงับบัญชีตัวเองได้" };
  const admin = createAdminClient();
  await admin.from("profiles").update({ is_active: active }).eq("id", userId);
  // ban ที่ระดับ auth ด้วย เพื่อให้ login ไม่ได้
  await admin.auth.admin.updateUserById(userId, { ban_duration: active ? "none" : "876000h" });
  revalidatePath("/admin/users");
}

export async function deleteUser(userId: string) {
  const { profile } = await requireAdmin();
  if (userId === profile.id) return { error: "ไม่สามารถลบบัญชีตัวเองได้" };
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(userId); // profiles ลบตาม cascade
  revalidatePath("/admin/users");
  return { error: error?.message };
}

export async function createUser(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const display_name = String(fd.get("display_name") ?? "").trim();
  const role = (String(fd.get("role") ?? "user") as Role) === "admin" ? "admin" : "user";
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "อีเมลไม่ถูกต้อง" };

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { display_name: display_name || email.split("@")[0] },
  });
  if (error) return { error: error.message };
  if (role === "admin") await admin.from("profiles").update({ role }).eq("id", data.user.id);
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function grantCourse(userId: string, courseId: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("enrollments")
    .upsert({ user_id: userId, course_id: courseId, source: "admin", status: "active" }, { onConflict: "user_id,course_id" });
  revalidatePath(`/admin/users/${userId}`);
  return { error: error?.message };
}

export async function revokeEnrollment(userId: string, courseId: string) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase.from("enrollments").delete().eq("user_id", userId).eq("course_id", courseId);
  revalidatePath(`/admin/users/${userId}`);
}
