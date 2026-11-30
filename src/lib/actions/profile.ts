"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ThemePref } from "@/lib/types";

const ACCENTS = ["sakura", "matcha", "ocean", "sunset", "indigo", "mono"];
const MODES = ["light", "dark", "system"];

export async function saveTheme(theme: ThemePref) {
  if (!ACCENTS.includes(theme.accent) || !MODES.includes(theme.mode)) return { error: "invalid theme" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "not authenticated" };
  const { error } = await supabase.from("profiles").update({ theme }).eq("id", user.id);
  return { error: error?.message };
}

export async function updateProfile(_: unknown, formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "not authenticated" };
  const display_name = String(formData.get("display_name") ?? "").trim().slice(0, 60);
  if (!display_name) return { error: "กรุณาใส่ชื่อ" };
  const { error } = await supabase.from("profiles").update({ display_name }).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}
