-- FARMCALC · BẢNG XẾP HẠNG MINI GAME "Gom đàn về trại"
-- Cách chạy: Supabase → SQL Editor → New query → dán TOÀN BỘ file này → Run.
-- Chạy SAU schema-bang-gia.sql (dùng lại hàm farmcalc_quick_email_ok). Chạy lại nhiều lần vẫn an toàn.
-- Ai được lưu điểm: tài khoản đăng ký (đã đăng nhập) và email công ty vào nhanh.
-- Lưu ý: điểm do trình duyệt gửi lên nên người rành máy tính vẫn có thể gian lận; máy chủ chỉ chặn số điểm vô lý.

-- 1) Bảng điểm: mỗi email một dòng (web không đọc thẳng được, chỉ qua các hàm bên dưới)
create table if not exists public.farmcalc_game_scores (
  email      text primary key,
  nickname   text,
  best       int  not null default 0,
  level      int  not null default 0,
  plays      int  not null default 0,
  best_at    timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.farmcalc_game_scores enable row level security;
revoke all on public.farmcalc_game_scores from anon, authenticated;
create unique index if not exists farmcalc_game_nick_uq on public.farmcalc_game_scores (lower(nickname)) where nickname is not null;

-- 2) Xác định người chơi: đã đăng nhập thì lấy email tài khoản; chưa thì phải là email công ty hợp lệ
create or replace function public.farmcalc_game_who(p_email text) returns text
language plpgsql stable security definer set search_path = public as $$
declare e text;
begin
  if auth.uid() is not null then
    select lower(u.email) into e from auth.users u where u.id = auth.uid();
    if e is not null and e <> '' then return e; end if;
  end if;
  if public.farmcalc_quick_email_ok(p_email) then return lower(trim(p_email)); end if;
  raise exception 'not_allowed';
end $$;
revoke all on function public.farmcalc_game_who(text) from public, anon, authenticated;

-- 3) Thông tin của tôi: biệt danh, kỷ lục, màn đang chơi dở, hạng hiện tại
create or replace function public.farmcalc_game_me(p_email text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := public.farmcalc_game_who(p_email); r public.farmcalc_game_scores; rk int;
begin
  select * into r from public.farmcalc_game_scores where email = e;
  if not found then return jsonb_build_object('nickname', null, 'best', 0, 'level', 0, 'rank', null); end if;
  if r.best > 0 and r.nickname is not null then
    select count(*) + 1 into rk from public.farmcalc_game_scores s
     where s.nickname is not null and (s.best > r.best or (s.best = r.best and s.best_at < r.best_at));
  end if;
  return jsonb_build_object('nickname', r.nickname, 'best', r.best, 'level', r.level, 'rank', rk);
end $$;

-- 4) Lưu điểm sau mỗi màn / khi kết thúc lượt chơi (chỉ giữ điểm cao nhất)
create or replace function public.farmcalc_game_save(p_email text, p_score int, p_level int, p_finished boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := public.farmcalc_game_who(p_email);
begin
  if p_score is null or p_score < 0 or p_score > 60000 then raise exception 'bad_score'; end if;
  if p_level is null or p_level < 0 or p_level > 2 then raise exception 'bad_level'; end if;
  insert into public.farmcalc_game_scores as s (email, best, level, plays, best_at, updated_at)
  values (e, p_score, p_level, case when p_finished then 1 else 0 end, case when p_score > 0 then now() end, now())
  on conflict (email) do update set
    best    = greatest(s.best, excluded.best),
    best_at = case when excluded.best > s.best then now() else s.best_at end,
    level   = excluded.level,
    plays   = s.plays + case when p_finished then 1 else 0 end,
    updated_at = now();
  return public.farmcalc_game_me(p_email);
end $$;

-- 5) Đặt / đổi biệt danh (2–20 ký tự, không trùng người khác)
create or replace function public.farmcalc_game_set_name(p_email text, p_nickname text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := public.farmcalc_game_who(p_email); n text := regexp_replace(trim(coalesce(p_nickname, '')), '\s+', ' ', 'g');
begin
  if char_length(n) < 2 or char_length(n) > 20 then raise exception 'bad_name'; end if;
  if exists (select 1 from public.farmcalc_game_scores where lower(nickname) = lower(n) and email <> e) then raise exception 'name_taken'; end if;
  insert into public.farmcalc_game_scores as s (email, nickname) values (e, n)
  on conflict (email) do update set nickname = excluded.nickname, updated_at = now();
  return public.farmcalc_game_me(p_email);
end $$;

-- 6) Top 10 (chỉ hiện biệt danh và điểm, không lộ email)
create or replace function public.farmcalc_game_top(p_email text default null)
returns table(nickname text, best int, best_at timestamptz)
language sql stable security definer set search_path = public as $$
  select s.nickname, s.best, s.best_at from public.farmcalc_game_scores s
   where s.nickname is not null and s.best > 0
   order by s.best desc, s.best_at asc
   limit 10;
$$;

-- 7) Quyền gọi hàm: cả khách (email công ty vào nhanh) và tài khoản đã đăng nhập
do $$
declare f text;
begin
  foreach f in array array[
    'farmcalc_game_me(text)', 'farmcalc_game_save(text,int,int,boolean)',
    'farmcalc_game_set_name(text,text)', 'farmcalc_game_top(text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;
