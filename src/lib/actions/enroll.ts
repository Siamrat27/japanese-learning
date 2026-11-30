"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function authed(next: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { supabase, user };
}

/** สมัครเรียนทันที (คอร์สฟรี) แล้วพาไปหน้าเรียน */
export async function enrollNow(courseId: string, slug: string) {
  const { supabase } = await authed(`/courses/${slug}`);
  const { error } = await supabase.rpc("enroll_free", { p_course: courseId });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  redirect(`/learn/${slug}`);
}

export async function addToCart(courseId: string, slug: string) {
  const { supabase, user } = await authed(`/courses/${slug}`);
  const { error } = await supabase
    .from("cart_items")
    .upsert({ user_id: user.id, course_id: courseId }, { onConflict: "user_id,course_id", ignoreDuplicates: true });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeFromCart(courseId: string) {
  const { supabase, user } = await authed("/cart");
  await supabase.from("cart_items").delete().eq("user_id", user.id).eq("course_id", courseId);
  revalidatePath("/", "layout");
}

export async function checkout() {
  const { supabase, user } = await authed("/cart");

  // ยังไม่มีระบบชำระเงิน → ตะกร้าที่มีคอร์สเสียเงินจะยังซื้อไม่ได้
  const { data: items } = await supabase
    .from("cart_items")
    .select("courses!inner(price)")
    .eq("user_id", user.id);
  const total = (items ?? []).reduce((s, r) => s + Number((r.courses as unknown as { price: number }).price), 0);
  if (total > 0) {
    return { error: "ระบบชำระเงินยังไม่เปิดให้บริการ ตอนนี้ยังซื้อคอร์สที่มีราคาไม่ได้ (คอร์สฟรีกด \"สมัครเรียนทันที\" ที่หน้าคอร์สได้เลย)" };
  }

  const { error } = await supabase.rpc("checkout_cart");
  if (error) return { error: error.message };
  // TODO(payment): เมื่อมี payment provider → สร้าง order pending แล้ว redirect ไปหน้าชำระเงิน
  revalidatePath("/", "layout");
  redirect("/my-courses?checkout=success");
}
