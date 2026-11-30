// สร้างบัญชี admin คนแรก (ใช้ service role key)
// ใช้: npm run seed:admin   (อ่านค่าจาก .env.local)
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.ADMIN_EMAIL ?? "admin@admin.local";
const password = process.env.ADMIN_PASSWORD;

if (!url || !key || !password) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or ADMIN_PASSWORD");
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false } });

let userId;
const { data: created, error } = await sb.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { display_name: "Admin" },
});

if (error) {
  if (!/already/i.test(error.message)) throw error;
  const { data: list } = await sb.auth.admin.listUsers({ perPage: 1000 });
  userId = list.users.find((u) => u.email === email)?.id;
  console.log("Admin user already exists:", email);
} else {
  userId = created.user.id;
  console.log("Created admin user:", email);
}

if (!userId) throw new Error("Cannot resolve admin user id");

const { error: upErr } = await sb
  .from("profiles")
  .upsert({ id: userId, email, display_name: "Admin", role: "admin", is_active: true });
if (upErr) throw upErr;

console.log("✔ role = admin");
