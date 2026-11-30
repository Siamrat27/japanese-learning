-- =====================================================================
-- XP / Level ของผู้ใช้
-- ได้ XP เมื่อผ่านบทเรียน "ครั้งแรก" (lesson_progress.completed false → true)
-- Level = floor(xp / 50) + 1 (คำนวณฝั่งแอป)
-- =====================================================================
alter table public.profiles add column if not exists xp int not null default 0;

create or replace function public.award_xp()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.completed and (tg_op = 'INSERT' or not old.completed) then
    update public.profiles
       set xp = xp + coalesce((select l.xp from public.lessons l where l.id = new.lesson_id), 0)
     where id = new.user_id;
  end if;
  return new;
end $$;
revoke execute on function public.award_xp() from anon, authenticated, public;

drop trigger if exists t_lesson_progress_xp on public.lesson_progress;
create trigger t_lesson_progress_xp after insert or update of completed on public.lesson_progress
  for each row execute function public.award_xp();

-- user แก้ role / is_active / email / xp ของตัวเองไม่ได้
-- (ยกเว้นการเพิ่ม xp ที่มาจาก trigger award_xp → pg_trigger_depth() > 1)
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.role() <> 'service_role' then
    new.role := old.role;
    new.is_active := old.is_active;
    new.email := old.email;
    if pg_trigger_depth() <= 1 then new.xp := old.xp; end if;
  end if;
  return new;
end $$;

-- เติม XP ย้อนหลังจากบทที่ผ่านไปแล้ว
update public.profiles p
   set xp = coalesce((
     select sum(l.xp) from public.lesson_progress lp join public.lessons l on l.id = lp.lesson_id
      where lp.user_id = p.id and lp.completed), 0);
