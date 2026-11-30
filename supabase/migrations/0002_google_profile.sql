-- Google Login: ดึงชื่อ + รูปโปรไฟล์จาก Google มาใส่ profiles อัตโนมัติ
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, email, display_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(m->>'display_name', m->>'full_name', m->>'name', split_part(new.email, '@', 1)),
    coalesce(m->>'avatar_url', m->>'picture')
  )
  on conflict (id) do nothing;
  return new;
end $$;

revoke execute on function public.handle_new_user() from anon, authenticated, public;

-- user เดิม (สมัครด้วยอีเมล) ที่มา login ด้วย Google ทีหลัง → เติมรูปโปรไฟล์ให้
create or replace function public.sync_profile_from_auth()
returns trigger language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  update public.profiles
     set avatar_url = coalesce(avatar_url, m->>'avatar_url', m->>'picture')
   where id = new.id and avatar_url is null;
  return new;
end $$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated after update of raw_user_meta_data on auth.users
  for each row execute function public.sync_profile_from_auth();

revoke execute on function public.sync_profile_from_auth() from anon, authenticated, public;
