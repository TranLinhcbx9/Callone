-- Module Học tiếng Anh (english): đồng bộ tiến độ theo tài khoản. Hợp đồng: docs/contracts/english-api.md.
--
-- Bảng và hàm nội bộ nằm trong schema `english`, không lộ qua API. Client đã đăng nhập chỉ gọi
-- public.en_get_state và public.en_save_state. Người dùng luôn lấy từ auth.uid(), không hàm nào nhận
-- user_id từ client.

create schema english;
comment on schema english is
  'Module Học tiếng Anh: bảng và hàm nội bộ. Không lộ qua API, anon và authenticated không có USAGE.';

revoke all on schema english from public, anon, authenticated;

create table english.state (
  user_id     uuid        not null references auth.users (id) on delete cascade,
  key         text        not null,
  data        jsonb       not null,
  rev         integer     not null default 1,
  updated_at  timestamptz not null default now(),
  primary key (user_id, key),
  constraint state_key_known check (
    key in ('progress', 'words', 'settings', 'days', 'talk', 'phrases', 'listen', 'dictation', 'speak', 'quick')
  ),
  constraint state_rev_positive check (rev >= 1),
  constraint state_data_size check (octet_length(data::text) <= 500000)
);

-- Không có policy: lớp chặn dự phòng, hàm security definer vẫn đọc ghi được.
alter table english.state enable row level security;

-- PostgREST đổi SQLSTATE 'PTxyz' thành HTTP status xyz, body { code, message: <mã lỗi>, details }.
create function english.fail(p_status integer, p_code text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  raise exception using errcode = 'PT' || p_status, message = p_code;
end;
$$;

create function public.en_get_state()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    perform english.fail(401, 'EN_AUTH_REQUIRED');
  end if;

  return jsonb_build_object(
    'v', 1,
    'keys', (
      select coalesce(jsonb_object_agg(s.key, jsonb_build_object('data', s.data, 'rev', s.rev)), '{}'::jsonb)
        from english.state s
       where s.user_id = v_user
    )
  );
end;
$$;

comment on function public.en_get_state() is 'Học tiếng Anh: mọi khóa tiến độ của người đang đăng nhập.';

revoke all on function public.en_get_state() from public, anon, authenticated;
grant execute on function public.en_get_state() to authenticated;

create function public.en_save_state(p_key text, p_data jsonb, p_expected_rev integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_rev  integer;
  v_data jsonb;
begin
  if v_user is null then
    perform english.fail(401, 'EN_AUTH_REQUIRED');
  end if;
  if p_key is null
     or p_key not in ('progress', 'words', 'settings', 'days', 'talk', 'phrases', 'listen', 'dictation', 'speak', 'quick')
     or p_data is null
     or jsonb_typeof(p_data) = 'null'
     or p_expected_rev is null
     or p_expected_rev < 0 then
    perform english.fail(422, 'EN_INVALID');
  end if;
  if octet_length(p_data::text) > 500000 then
    perform english.fail(422, 'EN_LIMIT');
  end if;

  -- Hai máy ghi cùng lúc: insert chờ nhau ở khóa chính, update xét lại rev sau khi chờ khóa dòng. Chỉ một
  -- bên thắng, bên kia rơi xuống nhánh so nội dung.
  if p_expected_rev = 0 then
    insert into english.state (user_id, key, data)
    values (v_user, p_key, p_data)
    on conflict (user_id, key) do nothing
    returning rev into v_rev;
  else
    update english.state s
       set data = p_data, rev = s.rev + 1, updated_at = now()
     where s.user_id = v_user and s.key = p_key and s.rev = p_expected_rev
    returning s.rev into v_rev;
  end if;

  if v_rev is null then
    -- Lệch rev: nội dung trên server đúng bằng nội dung gửi lên thì đây là lần gửi lại.
    select s.data, s.rev into v_data, v_rev from english.state s where s.user_id = v_user and s.key = p_key;
    if v_data is distinct from p_data then
      perform english.fail(409, 'EN_CONFLICT');
    end if;
  end if;

  return jsonb_build_object('v', 1, 'rev', v_rev);
end;
$$;

comment on function public.en_save_state(text, jsonb, integer) is
  'Học tiếng Anh: ghi một khóa tiến độ theo rev (0 là chưa có). Gửi lại an toàn.';

revoke all on function public.en_save_state(text, jsonb, integer) from public, anon, authenticated;
grant execute on function public.en_save_state(text, jsonb, integer) to authenticated;

revoke all on all tables    in schema english from public, anon, authenticated;
revoke all on all sequences in schema english from public, anon, authenticated;
revoke all on all functions in schema english from public, anon, authenticated;
