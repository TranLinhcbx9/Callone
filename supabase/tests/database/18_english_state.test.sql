-- Học tiếng Anh: đồng bộ tiến độ (docs/contracts/english-api.md). Người này không đọc, ghi được của người kia.
begin;
set local search_path = public, extensions;

select plan(39);

create function pg_temp.err(p_sql text) returns text
language plpgsql
as $$
begin
  execute p_sql;
  return null;
exception when others then
  return sqlstate || ' ' || sqlerrm;
end;
$$;

create function pg_temp.login(p_n integer) returns void
language sql
as $$
  select set_config('request.jwt.claims',
    case when p_n is null then '' else jsonb_build_object('sub', 'bbbbbbbb-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::text end, true);
$$;

insert into auth.users (id) values ('bbbbbbbb-0000-4000-8000-000000000001'), ('bbbbbbbb-0000-4000-8000-000000000002');

select is(has_schema_privilege(r, 'english', 'usage'), false, r || ' không có USAGE trên english')
from unnest(array['anon', 'authenticated']) r;
select is(
  (select count(*) from pg_class c cross join unnest(array['anon', 'authenticated']) r
    where c.relnamespace = 'english'::regnamespace and c.relkind = 'r'
      and has_table_privilege(r, c.oid, 'select,insert,update,delete,truncate')),
  0::bigint, 'không quyền bảng nào'
);
select is((select relrowsecurity from pg_class where oid = 'english.state'::regclass), true, 'RLS bật');
select is(
  (select count(*) from pg_proc p cross join unnest(array['anon', 'authenticated']) r
    where p.pronamespace = 'english'::regnamespace and has_function_privilege(r, p.oid, 'execute')),
  0::bigint, 'không gọi được hàm nội bộ'
);
select is(
  (select count(*) from pg_proc
    where (pronamespace = 'english'::regnamespace or proname like 'en\_%' and pronamespace = 'public'::regnamespace)
      and not (prosecdef and coalesce(proconfig, '{}') @> array['search_path=""'])),
  0::bigint, 'mọi hàm security definer, search_path rỗng'
);

set local role anon;
select matches(pg_temp.err($$select public.en_get_state()$$), '^42501', 'anon không đọc');
select matches(pg_temp.err($$select public.en_save_state('days', '[]', 0)$$), '^42501', 'anon không ghi');

set local role authenticated;
select is(pg_temp.err($$select public.en_get_state()$$), 'PT401 EN_AUTH_REQUIRED', 'thiếu sub: đọc');
select is(pg_temp.err($$select public.en_save_state('days', '[]', 0)$$), 'PT401 EN_AUTH_REQUIRED', 'thiếu sub: ghi');

do $$ begin perform pg_temp.login(1); end $$;
select is(public.en_get_state(), '{"v": 1, "keys": {}}'::jsonb, 'chưa có gì');
select is(public.en_save_state('days', '["2027-01-01"]', 0), '{"v": 1, "rev": 1}'::jsonb, 'tạo');
select is(public.en_save_state('days', '["2027-01-01"]', 0), '{"v": 1, "rev": 1}'::jsonb, 'gửi lại lần tạo');
select is(pg_temp.err($$select public.en_save_state('days', '["khác"]', 0)$$), 'PT409 EN_CONFLICT', 'rev 0 khi đã có');
select is(public.en_save_state('days', '["2027-01-02"]', 1), '{"v": 1, "rev": 2}'::jsonb, 'sửa');
select is(public.en_save_state('days', '["2027-01-02"]', 1), '{"v": 1, "rev": 2}'::jsonb, 'gửi lại lần sửa');
select is(pg_temp.err($$select public.en_save_state('days', '["cũ"]', 1)$$), 'PT409 EN_CONFLICT', 'rev cũ');
select is(pg_temp.err($$select public.en_save_state('words', '{}', 3)$$), 'PT409 EN_CONFLICT', 'rev > 0 khi chưa có');
select is(pg_temp.err(format('select public.en_save_state(%L, %L::jsonb, %L::integer)', c.k, c.d, c.r)), 'PT422 EN_INVALID', 'EN_INVALID: ' || c.label)
from (values
  ('khóa lạ', 'sync', '{}', '0'),
  ('khóa null', null, '{}', '0'),
  ('data null', 'words', null, '0'),
  ('data JSON null', 'words', 'null', '0'),
  ('rev null', 'words', '{}', null),
  ('rev âm', 'words', '{}', '-1')
) as c(label, k, d, r);
select is(pg_temp.err($$select public.en_save_state('words', to_jsonb(repeat('a', 499999)), 0)$$), 'PT422 EN_LIMIT', 'quá 500000 byte');
select is(pg_temp.err($$select public.en_save_state('words', to_jsonb(repeat('a', 499998)), 0)$$), null, 'đúng 500000 byte');
select lives_ok(format('select public.en_save_state(%L, ''{}'', 0)', k), 'khóa ' || k)
from unnest(array['progress', 'settings', 'talk', 'phrases', 'listen', 'dictation', 'speak', 'quick']) k;

-- Người thứ hai
do $$ begin perform pg_temp.login(2); end $$;
select is(public.en_get_state(), '{"v": 1, "keys": {}}'::jsonb, 'người khác không đọc được');
select is(pg_temp.err($$select public.en_save_state('days', '["trộm"]', 2)$$), 'PT409 EN_CONFLICT', 'người khác không sửa được theo rev của người kia');
select is(public.en_save_state('days', '["của B"]', 0), '{"v": 1, "rev": 1}'::jsonb, 'cùng khóa, dòng riêng');
do $$ begin perform pg_temp.login(1); end $$;
select is(public.en_get_state() #> '{keys,days}', '{"rev": 2, "data": ["2027-01-02"]}'::jsonb, 'dữ liệu người thứ nhất còn nguyên');

reset role;
delete from auth.users where id = 'bbbbbbbb-0000-4000-8000-000000000001';
select is((select count(*) from english.state where user_id = 'bbbbbbbb-0000-4000-8000-000000000001'), 0::bigint, 'xóa tài khoản: xóa tiến độ');

select * from finish();
rollback;
