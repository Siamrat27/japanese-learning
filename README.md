# 🌸 Nihongo Go — เว็บเรียนภาษาญี่ปุ่น

เว็บเรียนภาษาญี่ปุ่นแบบเกม มีการ์ดคำศัพท์ มินิเกม และ Final Exam ใช้ได้ 2 role คือ admin กับ user

**Stack (ฟรีทั้งหมด):** Next.js 15 (App Router) · Supabase (Postgres + Auth Google + RLS) · Tailwind CSS v4 · Vercel

---

## ✨ Features

| ส่วน | รายละเอียด |
|---|---|
| Guest | ดูคอร์สทั้งหมดและรายละเอียดได้โดยไม่ต้อง login ถ้ากดสมัคร/ใส่ตะกร้า ระบบจะพาไปหน้า login ก่อน |
| Auth | สมัคร/เข้าสู่ระบบด้วย **Google** หรือ **อีเมล + รหัสผ่าน** (ไม่ต้องยืนยันอีเมล) |
| User | สมัครคอร์สทันที / ใส่ตะกร้าแล้ว checkout · หน้า "คอร์สของฉัน" มี filter (สถานะ / ระดับ / ค้นหา / เรียงลำดับ) |
| เรียน | 🃏 Flashcards (พลิกการ์ด + ฟังเสียง) · 🔘 เลือกตอบ · ⌨️ พิมพ์ตอบ · 🧩 จับคู่ (จับเวลา) · ✍️ เติมคำ · 🏆 Final Exam |
| Progress | 0–100% ต่อคอร์ส บทเรียนปลดล็อกทีละบท ต้องผ่าน Final Exam ≥ 80% (ตั้งค่าได้ต่อคอร์ส) จึงจะจบคอร์ส |
| Theme | ผู้ใช้เลือกได้ 6 สี (Sakura / Matcha / Ocean / Sunset / Indigo / Sumi) และโหมด สว่าง/มืด/ตามระบบ บันทึกไว้กับบัญชี |
| Admin | Dashboard · CRUD คอร์ส + บทเรียน (เรียงลำดับ, publish) · จัดการ user (เพิ่ม, ลบ, เปลี่ยน role, ระงับ, ให้สิทธิ์/ถอนคอร์ส, ดูผลสอบ) |
| ซื้อคอร์ส | ตอนนี้ทุกคอร์สฟรี แต่มีโครงรองรับการขายไว้แล้ว (`price`, `cart_items`, `orders`, `order_items`) |

## 🚀 Setup (Local)

### 1. สร้างโปรเจกต์ Supabase (ฟรี)
1. สมัครที่ <https://supabase.com> แล้วสร้าง project ใหม่
2. ไปที่ **SQL Editor** แล้วรันไฟล์ตามลำดับนี้
   - `supabase/migrations/0001_init.sql` สำหรับ schema, RLS และ functions
   - `supabase/seed.sql` สำหรับคอร์สตัวอย่าง (ไม่บังคับ)
3. **Google Login**
   - Google Cloud Console → APIs & Services → Credentials → **Create OAuth client ID** (Web application)
   - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
   - นำ Client ID / Secret ไปใส่ที่ Supabase → **Authentication → Sign In / Providers → Google** แล้วเปิดใช้งาน
4. **Authentication → URL Configuration**: Site URL = โดเมน Vercel และเพิ่ม Redirect URL `https://<your-app>.vercel.app/auth/callback` กับ `http://localhost:3000/auth/callback` (หรือรัน `npm run configure:auth`)
5. รัน `supabase/migrations/0002_google_profile.sql` ด้วย (ดึงชื่อ/รูปจาก Google)

### 2. ตั้งค่า env
```bash
cp .env.example .env.local
# ใส่ค่าจาก Supabase → Project Settings → API
```

### 3. Install, สร้าง admin แล้วรัน
```bash
npm install
npm run seed:admin   # สร้าง admin จาก ADMIN_EMAIL / ADMIN_PASSWORD ใน .env.local
npm run seed:kana    # สร้างคอร์สฮิรางานะ/คาตาคานะครบทุกตัว (แทนที่บทเรียนเดิมของ 2 คอร์สนี้)
npm run dev
```

> **หมายเหตุ admin:** `admin@admin.local` ไม่ใช่บัญชี Google จึงเข้าผ่าน **"เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน"** ในหน้า login ส่วน user ทั่วไปใช้ Google
> ⚠️ ควรเปลี่ยนรหัสผ่าน admin หลัง deploy จริง

## ☁️ Deploy (ฟรี)

1. Push ขึ้น GitHub
2. ไปที่ <https://vercel.com> → **Add New Project** → import repo นี้
3. ใส่ Environment Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`
4. Deploy แล้วนำ URL ไปเพิ่มใน Supabase → Auth → URL Configuration

> Supabase free tier จะ pause project ถ้าไม่มีการใช้งาน 7 วัน (กด Restore ได้ฟรี)

## 🗂 โครงสร้าง

```
src/
├─ app/
│  ├─ page.tsx                 # หน้ารวมคอร์ส (public)
│  ├─ courses/[slug]/          # รายละเอียดคอร์ส + ปุ่มสมัคร/ใส่ตะกร้า
│  ├─ login/ register/         # Google Login (+ รหัสผ่านสำหรับ admin)
│  ├─ auth/callback|signout    # magic link fallback / logout
│  ├─ cart/                    # ตะกร้า + checkout
│  ├─ my-courses/              # คอร์สของฉัน + filter
│  ├─ learn/[slug]/            # learning path + progress
│  ├─ learn/[slug]/[lessonId]/ # ตัวเล่นบทเรียน / เกม / exam
│  ├─ settings/                # โปรไฟล์ + ธีม
│  └─ admin/                   # dashboard, courses, users
├─ components/
│  ├─ games/                   # flashcards, multiple-choice, typing, matching, fill-blank, final-exam
│  └─ ...                      # navbar, theme-picker, course-card, progress
├─ lib/
│  ├─ actions/                 # server actions (enroll, learn, profile, admin)
│  ├─ supabase/                # client / server / admin / middleware
│  └─ types.ts                 # types + รูปแบบ JSON ของบทเรียนแต่ละชนิด
supabase/
├─ migrations/0001_init.sql    # schema + RLS + functions
└─ seed.sql                    # คอร์สตัวอย่าง
```

## 🔐 Security
- ทุกตารางเปิด **RLS** เนื้อหาบทเรียนอ่านได้เฉพาะคนที่ลงทะเบียนคอร์สนั้นหรือ admin
- คะแนน Final Exam ตรวจใน DB (`submit_exam`) และไม่ส่งเฉลยไปฝั่ง client
- user แก้ `role` / `is_active` ของตัวเองไม่ได้ (มี trigger กันไว้)
- `SUPABASE_SERVICE_ROLE_KEY` ใช้เฉพาะฝั่ง server ในการทำงานของ admin

## 🧩 รูปแบบ Content ของบทเรียน (JSON)
ดู `KIND_TEMPLATE` ใน `src/lib/types.ts` ฝั่ง admin มีปุ่ม "ใช้ template" ให้กดใช้ได้ทันที
