-- FARMCALC · ĐỒNG BỘ "BÁO CÁO NGÀY" THEO TÀI KHOẢN
-- Cách chạy: Supabase → SQL Editor → New query → dán TOÀN BỘ file này → Run.
-- Cần đã chạy schema-bang-gia.sql trước (bảng farmcalc_members).
-- Dữ liệu của mỗi tài khoản nằm riêng, không ai đọc được dữ liệu của người khác.
-- Chạy lại nhiều lần vẫn an toàn.

create table if not exists public.farmcalc_baocao (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  doc        jsonb not null default '{}'::jsonb check (jsonb_typeof(doc) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.farmcalc_baocao enable row level security;
revoke all on public.farmcalc_baocao from anon, authenticated;   -- chỉ truy cập qua 2 hàm bên dưới

-- Lấy dữ liệu của chính mình (phải đã được admin duyệt)
create or replace function public.farmcalc_baocao_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; u timestamptz;
begin
  if auth.uid() is null then raise exception 'not_logged_in'; end if;
  if not exists(select 1 from public.farmcalc_members where user_id = auth.uid() and status = 'approved')
    then raise exception 'not_approved'; end if;
  select doc, updated_at into d, u from public.farmcalc_baocao where user_id = auth.uid();
  return jsonb_build_object('doc', coalesce(d, '{}'::jsonb), 'updated_at', u);
end $$;

-- Lưu dữ liệu của chính mình (tối đa ~2 MB)
create or replace function public.farmcalc_baocao_set(p_doc jsonb) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare t timestamptz := now();
begin
  if auth.uid() is null then raise exception 'not_logged_in'; end if;
  if not exists(select 1 from public.farmcalc_members where user_id = auth.uid() and status = 'approved')
    then raise exception 'not_approved'; end if;
  if jsonb_typeof(p_doc) is distinct from 'object' then raise exception 'bad_doc'; end if;
  if pg_column_size(p_doc) > 2000000 then raise exception 'too_big'; end if;
  insert into public.farmcalc_baocao(user_id, doc, updated_at) values (auth.uid(), p_doc, t)
  on conflict (user_id) do update set doc = excluded.doc, updated_at = t;
  return t;
end $$;

revoke all on function public.farmcalc_baocao_get()       from public, anon;
revoke all on function public.farmcalc_baocao_set(jsonb)  from public, anon;
grant execute on function public.farmcalc_baocao_get()      to authenticated;
grant execute on function public.farmcalc_baocao_set(jsonb) to authenticated;
