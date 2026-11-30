-- =====================================================================
-- Parts: บทเรียน 1 part มีได้หลายกิจกรรม (lessons.kind = 'mixed')
-- content = { "sections": [ { "type": "flashcards", "cards": [...] }, { "type": "multiple_choice", "questions": [...] } ] }
--
-- ⚠ รันบรรทัด alter type แยกก่อน 1 ครั้ง (Postgres ไม่ให้ใช้ enum value ใหม่ใน transaction เดียวกัน)
-- =====================================================================
alter type public.lesson_kind add value if not exists 'mixed';

-- ---------------------------------------------------------------------
-- progress = part ที่ผ่าน / part ทั้งหมด (รวม final exam) — ยังไม่ผ่าน exam ค้างที่ ≤ 99%
-- p_touch = false เมื่อคำนวณใหม่เพราะ admin แก้คอร์ส (ไม่นับเป็น activity ของผู้เรียน)
-- ---------------------------------------------------------------------
create or replace function public.recalc_progress_ex(p_user uuid, p_course uuid, p_touch boolean)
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
  if has_exam and not exam_passed then pct := least(pct, 99); end if;

  update public.enrollments
     set progress = pct,
         last_activity_at = case when p_touch then now() else last_activity_at end,
         status = case
                    when pct = 100 then 'completed'::enrollment_status
                    when status = 'completed' then 'active'::enrollment_status
                    else status end,
         completed_at = case when pct = 100 then coalesce(completed_at, now()) else null end
   where user_id = p_user and course_id = p_course and status <> 'cancelled';
  return pct;
end $$;
revoke execute on function public.recalc_progress_ex(uuid, uuid, boolean) from anon, authenticated, public;

-- ตัวเดิม (ใช้โดย complete_lesson / submit_exam) → เรียกตัวใหม่
create or replace function public.recalc_progress(p_user uuid, p_course uuid)
returns int language sql security definer set search_path = public as $$
  select public.recalc_progress_ex(p_user, p_course, true);
$$;
revoke execute on function public.recalc_progress(uuid, uuid) from anon, authenticated, public;

-- admin เพิ่ม/ลบ part → คำนวณ progress ของผู้เรียนทุกคนในคอร์สใหม่
create or replace function public.recalc_course_enrollments()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_course uuid := coalesce(new.course_id, old.course_id); r record;
begin
  for r in select user_id from public.enrollments where course_id = v_course loop
    perform public.recalc_progress_ex(r.user_id, v_course, false);
  end loop;
  return null;
end $$;
revoke execute on function public.recalc_course_enrollments() from anon, authenticated, public;

drop trigger if exists t_lessons_recalc on public.lessons;
create trigger t_lessons_recalc after insert or delete on public.lessons
  for each row execute function public.recalc_course_enrollments();

-- ---------------------------------------------------------------------
-- outline สาธารณะ + รายการกิจกรรมในแต่ละ part (ไม่เปิดเผยโจทย์/เฉลย)
-- ---------------------------------------------------------------------
create or replace function public.course_outline_v2(p_course uuid)
returns table (id uuid, "position" int, title text, kind lesson_kind, xp int, activities text[])
language sql stable security definer set search_path = public as $$
  select l.id, l.position, l.title, l.kind, l.xp,
         case when l.kind = 'mixed'
              then array(select s->>'type' from jsonb_array_elements(coalesce(l.content->'sections', '[]'::jsonb)) s)
              else array[l.kind::text] end
  from public.lessons l
  join public.courses c on c.id = l.course_id
  where l.course_id = p_course and (c.is_published or public.is_admin())
  order by l.position;
$$;
grant execute on function public.course_outline_v2(uuid) to anon, authenticated;
