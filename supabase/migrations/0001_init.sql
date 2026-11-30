-- =====================================================================
-- Japanese Learning — initial schema
-- รันใน Supabase SQL Editor (หรือ `supabase db push`)
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- enums ----------
do $$ begin
  create type user_role as enum ('admin', 'user');
exception when duplicate_object then null; end $$;

do $$ begin
  create type course_level as enum ('beginner', 'n5', 'n4', 'n3', 'n2', 'n1');
exception when duplicate_object then null; end $$;

-- ชนิดบทเรียน / เกม
do $$ begin
  create type lesson_kind as enum (
    'flashcards',      -- การ์ดคำศัพท์ / ประโยค (พลิกการ์ด)
    'multiple_choice', -- เลือกตอบ
    'typing',          -- พิมพ์ตอบ
    'matching',        -- จับคู่
    'fill_blank',      -- เติมคำในประโยค
    'final_exam'       -- สอบปลายคอร์ส (ต้องได้ >= pass_score)
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type enrollment_status as enum ('active', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type order_status as enum ('pending', 'paid', 'cancelled', 'refunded');
exception when duplicate_object then null; end $$;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text not null unique,
  display_name text,
  avatar_url   text,
  role         user_role not null default 'user',
  is_active    boolean not null default true,
  -- theme ต่อ user: { "accent": "sakura", "mode": "system" }
  theme        jsonb not null default '{"accent":"sakura","mode":"system"}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------- courses ----------
create table if not exists public.courses (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  subtitle     text,
  description  text,
  level        course_level not null default 'beginner',
  emoji        text default '🌸',
  cover_url    text,
  tags         text[] not null default '{}',
  -- เผื่อขายคอร์สในอนาคต (ตอนนี้ 0 = ฟรี)
  price        numeric(10,2) not null default 0,
  currency     text not null default 'THB',
  pass_score   int not null default 80 check (pass_score between 0 and 100),
  is_published boolean not null default false,
  created_by   uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------- lessons ----------
-- content เป็น jsonb ตามชนิด (ดู src/lib/types.ts)
create table if not exists public.lessons (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid not null references public.courses(id) on delete cascade,
  position    int not null default 0,
  title       text not null,
  kind        lesson_kind not null,
  xp          int not null default 10,
  content     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists lessons_course_idx on public.lessons(course_id, position);

-- ---------- enrollments ----------
create table if not exists public.enrollments (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  course_id    uuid not null references public.courses(id) on delete cascade,
  status       enrollment_status not null default 'active',
  progress     int not null default 0 check (progress between 0 and 100),
  source       text not null default 'free', -- free | purchase | admin
  order_id     uuid,
  enrolled_at  timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id, course_id)
);

-- ---------- lesson progress ----------
create table if not exists public.lesson_progress (
  user_id      uuid not null references public.profiles(id) on delete cascade,
  lesson_id    uuid not null references public.lessons(id) on delete cascade,
  course_id    uuid not null references public.courses(id) on delete cascade,
  best_score   int not null default 0,
  attempts     int not null default 0,
  completed    boolean not null default false,
  updated_at   timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- ---------- exam attempts ----------
create table if not exists public.exam_attempts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  course_id  uuid not null references public.courses(id) on delete cascade,
  lesson_id  uuid not null references public.lessons(id) on delete cascade,
  score      int not null,
  passed     boolean not null,
  answers    jsonb,
  created_at timestamptz not null default now()
);

-- ---------- cart / orders (เผื่อระบบซื้อคอร์ส) ----------
create table if not exists public.cart_items (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  course_id  uuid not null references public.courses(id) on delete cascade,
  added_at   timestamptz not null default now(),
  primary key (user_id, course_id)
);

create table if not exists public.orders (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  status      order_status not null default 'pending',
  total       numeric(10,2) not null default 0,
  currency    text not null default 'THB',
  provider    text,          -- e.g. 'free', 'stripe', 'omise' (อนาคต)
  provider_ref text,
  created_at  timestamptz not null default now(),
  paid_at     timestamptz
);

create table if not exists public.order_items (
  order_id   uuid not null references public.orders(id) on delete cascade,
  course_id  uuid not null references public.courses(id) on delete restrict,
  price      numeric(10,2) not null default 0,
  primary key (order_id, course_id)
);

-- =====================================================================
-- helpers
-- =====================================================================
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and is_active);
$$;

create or replace function public.is_enrolled(p_course uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.enrollments
    where user_id = auth.uid() and course_id = p_course and status <> 'cancelled'
  );
$$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists t_profiles_touch on public.profiles;
create trigger t_profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
drop trigger if exists t_courses_touch on public.courses;
create trigger t_courses_touch before update on public.courses
  for each row execute function public.touch_updated_at();
drop trigger if exists t_lessons_touch on public.lessons;
create trigger t_lessons_touch before update on public.lessons
  for each row execute function public.touch_updated_at();

-- สร้าง profile อัตโนมัติเมื่อมี user ใหม่ใน auth.users
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- กัน user ธรรมดาแก้ role / is_active ของตัวเอง
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.role() <> 'service_role' then
    new.role := old.role;
    new.is_active := old.is_active;
    new.email := old.email;
  end if;
  return new;
end $$;

drop trigger if exists t_profiles_guard on public.profiles;
create trigger t_profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

-- โครงคอร์สแบบ public (ชื่อบท/ชนิด) — ไม่เปิดเผย content
create or replace function public.course_outline(p_course uuid)
returns table (id uuid, "position" int, title text, kind lesson_kind, xp int)
language sql stable security definer set search_path = public as $$
  select l.id, l.position, l.title, l.kind, l.xp
  from public.lessons l
  join public.courses c on c.id = l.course_id
  where l.course_id = p_course and (c.is_published or public.is_admin())
  order by l.position;
$$;

-- คำนวณ progress: (บทที่ผ่าน + สอบผ่าน) / (จำนวนบททั้งหมด รวม final exam)
create or replace function public.recalc_progress(p_user uuid, p_course uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  total int; done int; pct int; exam_passed boolean; has_exam boolean;
begin
  select count(*) into total from public.lessons where course_id = p_course;
  select count(*) into done from public.lesson_progress lp
    join public.lessons l on l.id = lp.lesson_id
    where lp.user_id = p_user and lp.course_id = p_course and lp.completed;
  select exists(select 1 from public.lessons where course_id = p_course and kind = 'final_exam') into has_exam;
  select exists(select 1 from public.exam_attempts where user_id = p_user and course_id = p_course and passed) into exam_passed;

  pct := case when total = 0 then 0 else floor(done * 100.0 / total) end;
  -- ยังไม่ผ่าน final exam → ค้างที่สูงสุด 99%
  if has_exam and not exam_passed then pct := least(pct, 99); end if;

  update public.enrollments
     set progress = pct,
         last_activity_at = now(),
         status = case when pct = 100 then 'completed'::enrollment_status else status end,
         completed_at = case when pct = 100 and completed_at is null then now() else completed_at end
   where user_id = p_user and course_id = p_course;
  return pct;
end $$;

-- บันทึกผลบทเรียน (เรียกจาก server action)
create or replace function public.complete_lesson(p_lesson uuid, p_score int)
returns int language plpgsql security definer set search_path = public as $$
declare v_course uuid; v_kind lesson_kind;
begin
  select course_id, kind into v_course, v_kind from public.lessons where id = p_lesson;
  if v_course is null then raise exception 'lesson not found'; end if;
  if not public.is_enrolled(v_course) then raise exception 'not enrolled'; end if;
  if v_kind = 'final_exam' then raise exception 'use submit_exam for final exam'; end if;

  insert into public.lesson_progress (user_id, lesson_id, course_id, best_score, attempts, completed)
  values (auth.uid(), p_lesson, v_course, greatest(0, least(p_score, 100)), 1, p_score >= 60)
  on conflict (user_id, lesson_id) do update
    set best_score = greatest(lesson_progress.best_score, excluded.best_score),
        attempts   = lesson_progress.attempts + 1,
        completed  = lesson_progress.completed or excluded.completed,
        updated_at = now();

  return public.recalc_progress(auth.uid(), v_course);
end $$;

-- =====================================================================
-- RLS
-- =====================================================================
alter table public.profiles        enable row level security;
alter table public.courses         enable row level security;
alter table public.lessons         enable row level security;
alter table public.enrollments     enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.exam_attempts   enable row level security;
alter table public.cart_items      enable row level security;
alter table public.orders          enable row level security;
alter table public.order_items     enable row level security;

-- profiles
drop policy if exists "profiles self read" on public.profiles;
create policy "profiles self read" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles for update
  using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles admin delete" on public.profiles;
create policy "profiles admin delete" on public.profiles for delete
  using (public.is_admin());

-- courses: ทุกคน (รวม anon) เห็นคอร์สที่ publish
drop policy if exists "courses public read" on public.courses;
create policy "courses public read" on public.courses for select
  using (is_published or public.is_admin());
drop policy if exists "courses admin write" on public.courses;
create policy "courses admin write" on public.courses for all
  using (public.is_admin()) with check (public.is_admin());

-- lessons: content เห็นได้เฉพาะคนที่ลงทะเบียน หรือ admin
drop policy if exists "lessons enrolled read" on public.lessons;
create policy "lessons enrolled read" on public.lessons for select
  using (public.is_admin() or public.is_enrolled(course_id));
drop policy if exists "lessons admin write" on public.lessons;
create policy "lessons admin write" on public.lessons for all
  using (public.is_admin()) with check (public.is_admin());

-- enrollments
drop policy if exists "enroll self read" on public.enrollments;
create policy "enroll self read" on public.enrollments for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "enroll admin write" on public.enrollments;
create policy "enroll admin write" on public.enrollments for all
  using (public.is_admin()) with check (public.is_admin());
-- (user ลงทะเบียนผ่าน function enroll_free / checkout เท่านั้น)

-- lesson progress / exam attempts: อ่านของตัวเอง เขียนผ่าน function
drop policy if exists "lp self read" on public.lesson_progress;
create policy "lp self read" on public.lesson_progress for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "exam self read" on public.exam_attempts;
create policy "exam self read" on public.exam_attempts for select
  using (user_id = auth.uid() or public.is_admin());

-- cart
drop policy if exists "cart self all" on public.cart_items;
create policy "cart self all" on public.cart_items for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- orders
drop policy if exists "orders self read" on public.orders;
create policy "orders self read" on public.orders for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "order items self read" on public.order_items;
create policy "order items self read" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

-- =====================================================================
-- enroll / checkout functions
-- =====================================================================
-- สมัครคอร์สฟรีทันที
create or replace function public.enroll_free(p_course uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_price numeric; v_pub boolean;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select price, is_published into v_price, v_pub from public.courses where id = p_course;
  if not coalesce(v_pub, false) then raise exception 'course not available'; end if;
  if v_price > 0 then raise exception 'course is not free'; end if;
  insert into public.enrollments (user_id, course_id, source)
  values (auth.uid(), p_course, 'free')
  on conflict (user_id, course_id) do update set status = 'active'
    where enrollments.status = 'cancelled';
  delete from public.cart_items where user_id = auth.uid() and course_id = p_course;
end $$;

-- checkout ตะกร้า: ตอนนี้รองรับเฉพาะคอร์สฟรี (total = 0) → paid ทันที
-- ถ้ามีคอร์สเสียเงิน จะสร้าง order 'pending' ไว้ให้ payment provider มายืนยันภายหลัง
create or replace function public.checkout_cart()
returns uuid language plpgsql security definer set search_path = public as $$
declare v_order uuid; v_total numeric;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;

  select coalesce(sum(c.price), 0) into v_total
    from public.cart_items ci join public.courses c on c.id = ci.course_id
   where ci.user_id = auth.uid() and c.is_published;

  if not exists (select 1 from public.cart_items where user_id = auth.uid()) then
    raise exception 'cart is empty';
  end if;

  insert into public.orders (user_id, status, total, provider, paid_at)
  values (auth.uid(),
          case when v_total = 0 then 'paid'::order_status else 'pending'::order_status end,
          v_total,
          case when v_total = 0 then 'free' else null end,
          case when v_total = 0 then now() else null end)
  returning id into v_order;

  insert into public.order_items (order_id, course_id, price)
  select v_order, c.id, c.price
    from public.cart_items ci join public.courses c on c.id = ci.course_id
   where ci.user_id = auth.uid() and c.is_published;

  if v_total = 0 then
    insert into public.enrollments (user_id, course_id, source, order_id)
    select auth.uid(), oi.course_id, 'purchase', v_order from public.order_items oi where oi.order_id = v_order
    on conflict (user_id, course_id) do update set status = 'active', order_id = excluded.order_id;
    delete from public.cart_items where user_id = auth.uid();
  end if;

  return v_order;
end $$;

grant execute on function public.course_outline(uuid) to anon, authenticated;
grant execute on function public.enroll_free(uuid) to authenticated;
grant execute on function public.checkout_cart() to authenticated;
grant execute on function public.complete_lesson(uuid, int) to authenticated;
revoke execute on function public.recalc_progress(uuid, uuid) from anon, authenticated, public;

-- ส่ง final exam: ตรวจคำตอบฝั่ง DB (กันโกงคะแนน)
-- content = { "questions": [ { "type":"mc"|"typing", "prompt":"...", "choices":[...], "answer":"...", "accept":["..."] } ] }
-- p_answers = ["ans1","ans2",...] ตามลำดับคำถาม
create or replace function public.submit_exam(p_lesson uuid, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_course uuid; v_kind lesson_kind; v_content jsonb; v_pass int;
  q jsonb; i int := 0; total int; correct int := 0; given text; score int; ok boolean;
begin
  select l.course_id, l.kind, l.content, c.pass_score
    into v_course, v_kind, v_content, v_pass
    from public.lessons l join public.courses c on c.id = l.course_id
   where l.id = p_lesson;
  if v_course is null then raise exception 'lesson not found'; end if;
  if v_kind <> 'final_exam' then raise exception 'not an exam'; end if;
  if not public.is_enrolled(v_course) then raise exception 'not enrolled'; end if;

  total := coalesce(jsonb_array_length(v_content->'questions'), 0);
  if total = 0 then raise exception 'exam has no questions'; end if;

  for q in select * from jsonb_array_elements(v_content->'questions') loop
    given := lower(btrim(coalesce(p_answers->>i, '')));
    ok := given <> '' and (
      given = lower(btrim(q->>'answer'))
      or exists (select 1 from jsonb_array_elements_text(coalesce(q->'accept','[]'::jsonb)) a
                 where lower(btrim(a)) = given)
    );
    if ok then correct := correct + 1; end if;
    i := i + 1;
  end loop;

  score := floor(correct * 100.0 / total);

  insert into public.exam_attempts (user_id, course_id, lesson_id, score, passed, answers)
  values (auth.uid(), v_course, p_lesson, score, score >= v_pass, p_answers);

  insert into public.lesson_progress (user_id, lesson_id, course_id, best_score, attempts, completed)
  values (auth.uid(), p_lesson, v_course, score, 1, score >= v_pass)
  on conflict (user_id, lesson_id) do update
    set best_score = greatest(lesson_progress.best_score, excluded.best_score),
        attempts   = lesson_progress.attempts + 1,
        completed  = lesson_progress.completed or excluded.completed,
        updated_at = now();

  return jsonb_build_object(
    'score', score, 'correct', correct, 'total', total,
    'passed', score >= v_pass, 'pass_score', v_pass,
    'progress', public.recalc_progress(auth.uid(), v_course)
  );
end $$;

grant execute on function public.submit_exam(uuid, jsonb) to authenticated;

-- จำนวนบทเรียนต่อคอร์ส (public, ไม่เปิดเผย content)
create or replace function public.course_lesson_counts()
returns table (course_id uuid, lesson_count int)
language sql stable security definer set search_path = public as $$
  select l.course_id, count(*)::int
  from public.lessons l join public.courses c on c.id = l.course_id
  where c.is_published or public.is_admin()
  group by l.course_id;
$$;
grant execute on function public.course_lesson_counts() to anon, authenticated;

-- =====================================================================
-- hardening: ปิดไม่ให้ guest/user เรียก function ภายในผ่าน API ตรงๆ
-- =====================================================================
revoke execute on function public.handle_new_user() from anon, authenticated, public;
revoke execute on function public.guard_profile_update() from anon, authenticated, public;
revoke execute on function public.enroll_free(uuid) from anon, public;
revoke execute on function public.checkout_cart() from anon, public;
revoke execute on function public.complete_lesson(uuid, int) from anon, public;
revoke execute on function public.submit_exam(uuid, jsonb) from anon, public;
