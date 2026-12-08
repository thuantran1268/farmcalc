-- FARMCALC · ĐỒNG BỘ "BÁO CÁO NGÀY" VÀ "GIẤY ỦY QUYỀN" THEO TÀI KHOẢN (dùng được trên mọi máy)
-- Cách chạy: Supabase → SQL Editor → New query → dán TOÀN BỘ file này → Run. Chạy lại nhiều lần vẫn an toàn.
-- Mỗi tài khoản đã đăng nhập chỉ đọc/ghi được dữ liệu CỦA CHÍNH MÌNH. Web không đọc thẳng bảng, chỉ qua 2 hàm bên dưới.

create table if not exists public.farmcalc_bcn_data (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.farmcalc_bcn_data enable row level security;
revoke all on public.farmcalc_bcn_data from anon, authenticated;

create or replace function public.farmcalc_bcn_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if auth.uid() is null then raise exception 'not_logged_in'; end if;
  select data into r from public.farmcalc_bcn_data where user_id = auth.uid();
  return jsonb_build_object('data', coalesce(r, '{}'::jsonb));
end $$;

-- Gộp theo từng mục: mục nào có dấu thời gian "t" mới hơn thì thắng
create or replace function public.farmcalc_bcn_save(p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cur jsonb; merged jsonb; k text; v jsonb;
begin
  if auth.uid() is null then raise exception 'not_logged_in'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then raise exception 'bad_data'; end if;
  if octet_length(p_data::text) > 10000000 then raise exception 'too_big'; end if;
  select data into cur from public.farmcalc_bcn_data where user_id = auth.uid();
  merged := coalesce(cur, '{}'::jsonb);
  for k, v in select * from jsonb_each(p_data) loop
    if k not in ('bc_custom','bc_draft','bc_plans','bc_week','bc_lastplan','uq_ck','uq_km') then continue; end if;
    if jsonb_typeof(v) <> 'object' or not (v ? 't') or not (v ? 'v') then continue; end if;
    if not (merged ? k) or coalesce((merged->k->>'t')::numeric, 0) <= coalesce((v->>'t')::numeric, 0) then
      merged := jsonb_set(merged, array[k], v);
    end if;
  end loop;
  insert into public.farmcalc_bcn_data as d (user_id, data, updated_at) values (auth.uid(), merged, now())
  on conflict (user_id) do update set data = excluded.data, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.farmcalc_bcn_get() from public, anon;
revoke all on function public.farmcalc_bcn_save(jsonb) from public, anon;
grant execute on function public.farmcalc_bcn_get() to authenticated;
grant execute on function public.farmcalc_bcn_save(jsonb) to authenticated;
