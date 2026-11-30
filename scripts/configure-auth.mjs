// ตั้งค่า Supabase Auth ผ่าน Management API:
//  - Site URL + Redirect URLs
//  - Email templates (Confirm signup / Magic Link) ให้ส่งรหัส OTP 6 หลัก
//
// ใช้: npm run configure:auth   (อ่านค่าจาก .env.local)
// ต้องมี SUPABASE_ACCESS_TOKEN (สร้างที่ https://supabase.com/dashboard/account/tokens)
const token = process.env.SUPABASE_ACCESS_TOKEN;
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const siteUrl = (process.env.PRODUCTION_URL || process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");

if (!token || !supabaseUrl || !siteUrl) {
  console.error("Missing SUPABASE_ACCESS_TOKEN, NEXT_PUBLIC_SUPABASE_URL or PRODUCTION_URL in .env.local");
  process.exit(1);
}

const ref = new URL(supabaseUrl).hostname.split(".")[0];

const template = (title) => `<div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px">
  <h2 style="margin:0 0 8px">Nihongo Go 🌸</h2>
  <p style="color:#555">${title}</p>
  <p style="font-size:36px;font-weight:bold;letter-spacing:10px;margin:24px 0">{{ .Token }}</p>
  <p style="color:#888;font-size:13px">กรอกรหัสนี้ในหน้าเว็บ (หมดอายุใน 1 ชั่วโมง)<br>
  หรือ <a href="{{ .ConfirmationURL }}">คลิกที่นี่</a> (เปิดในเบราว์เซอร์เดียวกับที่ขอรหัส)</p>
</div>`;

async function patch(body) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/config/auth`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  return { ok: res.ok, status: res.status, json: res.ok ? JSON.parse(text) : null, text };
}

// 1) URL config — ใช้ได้ทุก plan
const urls = await patch({
  site_url: siteUrl,
  uri_allow_list: [`${siteUrl}/auth/callback`, `${siteUrl}/**`, "http://localhost:3000/auth/callback", "http://localhost:3000/**"].join(","),
  mailer_otp_length: 6,
});
if (!urls.ok) {
  console.error(`URL config failed (${urls.status}):`, urls.text);
  process.exit(1);
}
console.log("✔ site_url        =", urls.json.site_url);
console.log("✔ uri_allow_list  =", urls.json.uri_allow_list);

// 2) Email templates — free plan ต้องตั้ง custom SMTP ก่อน
const tpl = await patch({
  mailer_subjects_confirmation: "รหัสยืนยันการสมัคร Nihongo Go",
  mailer_templates_confirmation_content: template("รหัสยืนยันการสมัครสมาชิกของคุณ"),
  mailer_subjects_magic_link: "รหัสเข้าสู่ระบบ Nihongo Go",
  mailer_templates_magic_link_content: template("รหัสเข้าสู่ระบบของคุณ"),
});
if (tpl.ok) {
  console.log("✔ email templates = OTP 6 หลัก ({{ .Token }})");
} else if (tpl.text.includes("entitlement_required")) {
  console.warn("⚠ ข้าม email templates: free plan ต้องตั้ง custom SMTP ก่อน (Authentication → SMTP Settings) แล้วรันสคริปต์นี้อีกครั้ง");
} else {
  console.error(`Template config failed (${tpl.status}):`, tpl.text);
  process.exit(1);
}
