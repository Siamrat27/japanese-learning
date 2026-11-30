"use server";
import { createAdminClient } from "@/lib/supabase/admin";
import { EMAIL_RE, MIN_PASSWORD } from "@/lib/validation";

/**
 * สมัครด้วยอีเมล + รหัสผ่าน (ไม่ต้องยืนยันอีเมล)
 * สร้างบัญชีฝั่ง server แบบ email_confirm = true แล้วให้ client login ต่อด้วย signInWithPassword
 */
export async function registerWithPassword(input: { name: string; email: string; password: string }) {
  const name = input.name.trim().slice(0, 60);
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!name) return { error: "กรุณาใส่ชื่อที่แสดง" };
  if (!EMAIL_RE.test(email)) return { error: "รูปแบบอีเมลไม่ถูกต้อง" };
  if (password.length < MIN_PASSWORD) return { error: `รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD} ตัวอักษร` };

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: name },
  });

  if (error) {
    if (/already|exists|registered/i.test(error.message)) return { error: "อีเมลนี้มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบ" };
    return { error: "สมัครไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
  }
  return { ok: true };
}
