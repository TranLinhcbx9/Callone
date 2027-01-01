-- Quán ăn: phân quyền, lọc dữ liệu cho người xem và cô lập giữa các danh sách (hợp đồng
-- docs/contracts/places-api.md, mục 1, 2, 4 và 9).
--   * anon và authenticated không có USAGE trên places, anon gọi được đúng 11 hàm pl_*, authenticated 16 (cùng bs_* và en_*).
--   * Người xem nhận đúng tập khóa ở mục 4, không thấy quán muốn thử hay đã ẩn, không ghi được gì.
--   * Danh sách A không đọc, sửa hay xóa được quán của danh sách B dù trùng id.
begin;
set local search_path = public, extensions;

select plan(121);

-- ---------------------------------------------------------------------------
-- Helper (chỉ tồn tại trong transaction này)
-- ---------------------------------------------------------------------------

-- Chạy một câu SQL bằng quyền của role hiện tại: trả null nếu thành công, nếu lỗi thì trả
-- { state, message, detail } (detail parse thành JSON nếu được).
create function pg_temp.err(p_sql text) returns jsonb
language plpgsql
as $$
declare
  v_detail text;
  v_json   jsonb;
begin
  execute p_sql;
  return null;
exception when others then
  get stacked diagnostics v_detail = pg_exception_detail;
  if coalesce(v_detail, '') = '' then
    v_json := null;
  else
    begin
      v_json := v_detail::jsonb;
    exception when others then
      v_json := to_jsonb(v_detail);
    end;
  end if;
  return jsonb_build_object('state', sqlstate, 'message', sqlerrm, 'detail', v_json);
end;
$$;

create function pg_temp.throws(p_sql text, p_state text, p_message text, p_detail jsonb, p_desc text) returns text
language sql
as $$
  select is(
    pg_temp.err(p_sql),
    jsonb_build_object('state', p_state, 'message', p_message, 'detail', p_detail),
    p_desc
  );
$$;

-- PL_LIST_NOT_FOUND: PT404, không có details.
create function pg_temp.not_found(p_sql text, p_desc text) returns text
language sql
as $$
  select pg_temp.throws(p_sql, 'PT404', 'PL_LIST_NOT_FOUND', null, p_desc);
$$;

create function pg_temp.missing_place(p_sql text, p_desc text) returns text
language sql
as $$
  select pg_temp.throws(p_sql, 'PT404', 'PL_NOT_FOUND', '{"entity": "place"}', p_desc);
$$;

create function pg_temp.put(p_key text, p_value text) returns void
language sql
as $$
  select set_config('t.' || p_key, p_value, true);
$$;

create function pg_temp.get(p_key text) returns text
language sql
stable
as $$
  select current_setting('t.' || p_key);
$$;

create function pg_temp.keys(p_json jsonb) returns text[]
language sql
immutable
as $$
  select array_agg(k order by k) from jsonb_object_keys(p_json) as k;
$$;

-- Token sửa của ba danh sách dùng trong file (24 ký tự).
create function pg_temp.ta() returns text language sql immutable as $$ select 'test-list-a-token-000001' $$;
create function pg_temp.tb() returns text language sql immutable as $$ select 'test-list-b-token-000001' $$;
create function pg_temp.tc() returns text language sql immutable as $$ select 'test-list-c-token-000001' $$;

-- Công thức token xem của hợp đồng (mục 1), viết lại độc lập với hàm trong schema places.
create function pg_temp.vt(p_token text, p_version integer default 1) returns text
language sql
immutable
as $$
  select substr(translate(encode(sha256(convert_to('callone:places:view:' || p_version || ':' || p_token, 'UTF8')), 'base64'), '+/', '-_'), 1, 24);
$$;

create function pg_temp.pid(p_n integer) returns uuid
language sql
immutable
as $$
  select ('00000000-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid;
$$;

-- Quán có đủ mọi trường.
create function pg_temp.full_place(p_name text, p_status text default 'eaten', p_hidden boolean default false) returns jsonb
language sql
immutable
as $$
  select jsonb_build_object(
    'name', p_name, 'city', 'Huế', 'status', p_status, 'rating', 5, 'dish', 'bò gân', 'price_band', '30_60',
    'meal_times', jsonb_build_array('morning', 'noon'), 'tags', jsonb_build_array('bún phở'), 'address', '1 Lê Lợi',
    'maps_url', 'https://maps.app.goo.gl/AbC123', 'lat', 16.4637, 'lng', 107.5909, 'visited_month', '2026-03',
    'note', 'đi sớm', 'hidden', p_hidden
  );
$$;

create function pg_temp.snap(p_token text) returns jsonb
language sql
as $$
  select public.pl_get_list(p_token);
$$;

-- Một quán trong snapshot của token, theo số id. Null nếu không thấy.
create function pg_temp.place(p_token text, p_n integer) returns jsonb
language sql
as $$
  select p.value
    from jsonb_array_elements(public.pl_get_list(p_token) -> 'places') as p(value)
   where p.value ->> 'id' = pg_temp.pid(p_n)::text;
$$;

-- Số token (sống hay đã nghỉ) của danh sách mà token sửa này thuộc về, đọc bằng quyền owner.
create function pg_temp.token_rows(p_token text) returns text
language sql
security definer
as $$
  select count(*) || ' dòng, ' || count(*) filter (where t.retired_at is null) || ' còn sống'
    from places.tokens t
   where t.list_id = (select x.list_id from places.tokens x where x.hash = sha256(convert_to(p_token, 'UTF8')));
$$;

-- Giới hạn tạo danh sách không liên quan tới file này.
delete from places.settings;
delete from places.create_log;
insert into places.settings (key, value) values ('create_limit_client', 1000000), ('create_limit_global', 1000000);

-- ===========================================================================
-- Schema places không lộ ra API
-- ===========================================================================
select has_schema('places', 'schema places tồn tại');
select is(has_schema_privilege('anon', 'places', 'usage'), false, 'anon không có USAGE trên places');
select is(has_schema_privilege('authenticated', 'places', 'usage'), false, 'authenticated không có USAGE trên places');
select is(has_schema_privilege('anon', 'places', 'create'), false, 'anon không có CREATE trên places');
select is(has_schema_privilege('authenticated', 'places', 'create'), false, 'authenticated không có CREATE trên places');
select is(
  (select count(*)
     from pg_namespace n
    cross join lateral aclexplode(coalesce(n.nspacl, acldefault('n', n.nspowner))) a
    where n.nspname = 'places' and a.grantee = 0),
  0::bigint,
  'PUBLIC không có quyền nào trên schema places'
);

select is(
  (select array_agg(c.relname::text order by c.relname) from pg_class c
    where c.relnamespace = 'places'::regnamespace and c.relkind = 'r'),
  array['create_log', 'lists', 'places', 'profiles', 'settings', 'tokens'],
  'places có đúng 6 bảng'
);
select is(
  (select count(*)
     from pg_class c
    cross join (values ('anon'), ('authenticated')) as r(role_name)
    cross join (values ('select'), ('insert'), ('update'), ('delete'), ('truncate'), ('references'), ('trigger')) as p(priv)
    where c.relnamespace = 'places'::regnamespace
      and c.relkind = 'r'
      and has_table_privilege(r.role_name, c.oid, p.priv)),
  0::bigint,
  'anon và authenticated không có quyền bảng nào trên places'
);
select is(
  (select count(*)
     from pg_class c
    cross join (values ('anon'), ('authenticated')) as r(role_name)
    where c.relnamespace = 'places'::regnamespace
      and c.relkind = 'r'
      and has_any_column_privilege(r.role_name, c.oid, 'select,insert,update,references')),
  0::bigint,
  'anon và authenticated không có quyền cột nào trên places'
);
select is(
  (select count(*)
     from pg_class c
    cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
    where c.relnamespace = 'places'::regnamespace and c.relkind = 'r' and a.grantee = 0),
  0::bigint,
  'PUBLIC không có quyền nào trên bảng của places'
);
select is(
  (select count(*) from pg_class c where c.relnamespace = 'places'::regnamespace and c.relkind = 'r' and not c.relrowsecurity),
  0::bigint,
  'RLS bật trên mọi bảng places'
);
select is(
  (select count(*) from pg_policy p join pg_class c on c.oid = p.polrelid where c.relnamespace = 'places'::regnamespace),
  0::bigint,
  'places không có policy nào'
);
select is(
  (select count(*)
     from pg_class c
    cross join (values ('anon'), ('authenticated')) as r(role_name)
    where c.relnamespace = 'places'::regnamespace
      and c.relkind = 'S'
      and has_sequence_privilege(r.role_name, c.oid, 'usage,select,update')),
  0::bigint,
  'anon và authenticated không có quyền nào trên sequence của places (create_log.id)'
);

set local role anon;

select is(
  pg_temp.err(format('select * from places.%I', t)) ->> 'state',
  '42501',
  'anon không đọc được places.' || t
)
from unnest(array['lists', 'tokens', 'places', 'settings', 'create_log']) as t;
select is(
  pg_temp.err($$insert into places.tokens (hash, kind) values (sha256('x'::bytea), 'edit')$$) ->> 'state',
  '42501',
  'anon không ghi được vào sổ token'
);
select is(pg_temp.err($$update places.places set hidden = false$$) ->> 'state', '42501', 'anon không sửa được places.places');
select is(pg_temp.err($$update places.settings set value = 1000000$$) ->> 'state', '42501', 'anon không tự nâng được giới hạn');
select is(pg_temp.err($$delete from places.create_log$$) ->> 'state', '42501', 'anon không xóa được dấu vết tạo danh sách');
select is(pg_temp.err($$select places.build_snapshot(gen_random_uuid(), 'x', 'edit')$$) ->> 'state', '42501', 'anon không gọi được places.build_snapshot');
select is(pg_temp.err($$select places.view_token('test-list-a-token-000001', 1)$$) ->> 'state', '42501', 'anon không gọi được places.view_token');
select is(pg_temp.err($$select places.lock_list('test-list-a-token-000001')$$) ->> 'state', '42501', 'anon không gọi được places.lock_list');

set local role authenticated;

select is(
  pg_temp.err(format('select * from places.%I', t)) ->> 'state',
  '42501',
  'authenticated không đọc được places.' || t
)
from unnest(array['lists', 'tokens', 'places', 'settings', 'create_log']) as t;
select is(pg_temp.err($$delete from places.lists$$) ->> 'state', '42501', 'authenticated không xóa được places.lists');
select is(pg_temp.err($$select places.try_lock_list('test-list-a-token-000001')$$) ->> 'state', '42501', 'authenticated không gọi được places.try_lock_list');

reset role;

-- ===========================================================================
-- Hàm: allowlist, thuộc tính và chữ ký
-- ===========================================================================
select is(
  (select array_agg(p.proname::text order by p.proname)
     from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and has_function_privilege('anon', p.oid, 'execute')
      and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')),
  array[
    'bs_create_group', 'bs_delete_expense', 'bs_delete_group', 'bs_delete_member', 'bs_delete_settlement',
    'bs_get_group', 'bs_get_groups', 'bs_rotate_token', 'bs_save_expense', 'bs_save_member',
    'bs_save_settlement', 'bs_update_group',
    'pl_delete_list', 'pl_delete_place', 'pl_get_list', 'pl_get_lists', 'pl_public_profile', 'pl_public_profiles',
    'pl_rename_list', 'pl_rotate_edit', 'pl_rotate_view', 'pl_save_place', 'pl_set_map_card'
  ],
  'anon gọi được đúng 12 hàm bs_* và 11 hàm pl_* trong schema public'
);

select is(
  (select array_agg(p.proname::text order by p.proname)
     from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and has_function_privilege('authenticated', p.oid, 'execute')
      and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')),
  array[
    'bs_create_group', 'bs_delete_expense', 'bs_delete_group', 'bs_delete_member', 'bs_delete_settlement',
    'bs_get_group', 'bs_get_groups', 'bs_rotate_token', 'bs_save_expense', 'bs_save_member',
    'bs_save_settlement', 'bs_update_group',
    'en_get_state', 'en_save_state',
    'pl_claim_list', 'pl_create_list', 'pl_delete_list', 'pl_delete_place', 'pl_get_list', 'pl_get_lists',
    'pl_my_lists', 'pl_public_profile', 'pl_public_profiles', 'pl_rename_list', 'pl_rotate_edit', 'pl_rotate_view',
    'pl_save_place', 'pl_set_map_card', 'pl_set_visibility', 'pl_upsert_profile'
  ],
  'authenticated gọi được đúng 12 hàm bs_*, 16 hàm pl_* và 2 hàm en_* trong schema public'
);

select is(
  (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname like 'pl\_%'),
  16::bigint,
  'có đúng 16 hàm pl_* trong schema public (không tên nào có hai chữ ký)'
);
select is(
  (select count(distinct proname) from pg_proc where pronamespace = 'public'::regnamespace and proname like 'pl\_%'),
  16::bigint,
  '16 hàm pl_* là 16 tên khác nhau'
);
select is(
  (select count(*)
     from pg_proc p
    cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
    where (p.pronamespace = 'places'::regnamespace
           or (p.pronamespace = 'public'::regnamespace and p.proname like 'pl\_%'))
      and a.grantee = 0),
  0::bigint,
  'PUBLIC không có EXECUTE trên hàm pl_* hay hàm nội bộ nào của places'
);
select is(
  (select count(*)
     from pg_proc p
    cross join (values ('anon'), ('authenticated')) as r(role_name)
    where p.pronamespace = 'places'::regnamespace and has_function_privilege(r.role_name, p.oid, 'execute')),
  0::bigint,
  'anon và authenticated không có EXECUTE trên hàm nội bộ nào của places'
);
select cmp_ok(
  (select count(*) from pg_proc where pronamespace = 'places'::regnamespace),
  '>', 0::bigint,
  'places có hàm nội bộ (các kiểm tra trên là có ý nghĩa)'
);
select is(
  (select array_agg(p.proname::text order by p.proname)
     from pg_proc p
    where (p.pronamespace = 'places'::regnamespace
           or (p.pronamespace = 'public'::regnamespace and p.proname like 'pl\_%'))
      and not (p.prosecdef and coalesce(p.proconfig, '{}') @> array['search_path=""'])),
  null,
  'mọi hàm của module đều security definer và set search_path = '''''
);
select is(
  (select array_agg(proname::text order by proname)
     from pg_proc
    where pronamespace = 'public'::regnamespace and proname like 'pl\_%' and provolatile = 's'),
  array['pl_get_list', 'pl_get_lists', 'pl_my_lists', 'pl_public_profile', 'pl_public_profiles'],
  'chỉ năm hàm đọc khai báo stable'
);
select is(
  (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname like 'pl\_%' and provolatile = 'v'),
  11::bigint,
  '11 hàm ghi là volatile'
);
select is(
  (select count(*)
     from pg_proc
    where pronamespace = 'places'::regnamespace
      and proname in ('build_snapshot', 'view_token', 'hash_token', 'is_public', 'fail', 'invalid')
      and provolatile <> 'v'),
  6::bigint,
  'các hàm nội bộ mà hàm stable gọi tới đều không phải volatile'
);
-- Tên tham số là một phần của hợp đồng: PostgREST gọi hàm theo tên.
select is(
  (select jsonb_object_agg(p.proname, pg_get_function_arguments(p.oid) || ' -> ' || pg_get_function_result(p.oid))
     from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'pl\_%'),
  jsonb_build_object(
    'pl_claim_list', 'p_token text -> jsonb',
    'pl_create_list', 'p_title text, p_token text -> jsonb',
    'pl_my_lists', ' -> jsonb',
    'pl_public_profile', 'p_user_id uuid -> jsonb',
    'pl_public_profiles', ' -> jsonb',
    'pl_set_visibility', 'p_visibility text -> jsonb',
    'pl_upsert_profile', ' -> jsonb',
    'pl_delete_list', 'p_token text -> void',
    'pl_delete_place', 'p_token text, p_place_id uuid -> jsonb',
    'pl_get_list', 'p_token text -> jsonb',
    'pl_get_lists', 'p_tokens text[] -> jsonb',
    'pl_rename_list', 'p_token text, p_title text -> jsonb',
    'pl_rotate_edit', 'p_token text, p_new_token text -> jsonb',
    'pl_rotate_view', 'p_token text, p_expected_version integer, p_op_id uuid -> jsonb',
    'pl_save_place', 'p_token text, p_place_id uuid, p_data jsonb, p_expected_version integer DEFAULT NULL::integer -> jsonb',
    'pl_set_map_card', 'p_token text, p_place_id uuid, p_ok boolean, p_expected_version integer -> jsonb'
  ),
  'tên, thứ tự, kiểu tham số và kiểu trả về đúng hợp đồng'
);

-- ===========================================================================
-- Dữ liệu nền, tạo qua API như trình duyệt
--   A: quán 2 (đủ trường), quán 1 (tối thiểu) người xem thấy; quán 3 muốn thử, 4 đã ẩn, 5 muốn thử và ẩn.
--   B: quán 2 trùng id với quán của A, và quán 9 chỉ B có.
--   C: chỉ có một quán muốn thử.
-- ===========================================================================
-- Tạo danh sách cần đăng nhập. Không đặt JWT nên danh sách không có chủ, như danh sách cũ.
set local role authenticated;
do $$
begin
  perform public.pl_create_list('Danh sách A', pg_temp.ta());
  perform public.pl_create_list('Danh sách B', pg_temp.tb());
  perform public.pl_create_list('Danh sách C', pg_temp.tc());
  perform public.pl_save_place(pg_temp.ta(), pg_temp.pid(2), pg_temp.full_place('Bún bò cô Ba'));
  perform public.pl_save_place(pg_temp.ta(), pg_temp.pid(1), '{"name": "Quán tối thiểu", "city": "Huế", "status": "eaten"}');
  perform public.pl_save_place(pg_temp.ta(), pg_temp.pid(3), pg_temp.full_place('Quán muốn thử bí mật', 'want'));
  perform public.pl_save_place(pg_temp.ta(), pg_temp.pid(4), pg_temp.full_place('Quán đã ẩn bí mật', 'eaten', true));
  perform public.pl_save_place(pg_temp.ta(), pg_temp.pid(5), pg_temp.full_place('Quán vừa thử vừa ẩn bí mật', 'want', true));
  perform public.pl_save_place(pg_temp.tb(), pg_temp.pid(2), pg_temp.full_place('Quán của B'));
  perform public.pl_save_place(pg_temp.tb(), pg_temp.pid(9), pg_temp.full_place('Quán chỉ B có'));
  perform public.pl_save_place(pg_temp.tc(), pg_temp.pid(1), pg_temp.full_place('Chỉ muốn thử', 'want'));
  perform pg_temp.put('view_a', pg_temp.snap(pg_temp.ta()) #>> '{list,view_token}');
end;
$$;
set local role anon;

-- ===========================================================================
-- Người xem (mục 4)
-- ===========================================================================
select is(pg_temp.get('view_a'), pg_temp.vt(pg_temp.ta()), 'view_token người sửa nhận đúng công thức của hợp đồng');
select matches(pg_temp.get('view_a'), '^[A-Za-z0-9_-]{24}$', 'view_token đúng mẫu token');

do $$
begin
  perform pg_temp.put('v', pg_temp.snap(pg_temp.get('view_a'))::text);
  perform pg_temp.put('e', pg_temp.snap(pg_temp.ta())::text);
end;
$$;

select is(pg_temp.keys(pg_temp.get('v')::jsonb), array['list', 'places', 'role', 'v'], 'người xem: đúng 4 khóa ngoài cùng');
select is(pg_temp.get('v')::jsonb ->> 'role', 'view', 'người xem: role là view');
select is(pg_temp.get('v')::jsonb -> 'v', '1'::jsonb, 'người xem: v là 1');
select is(
  pg_temp.get('v')::jsonb -> 'list',
  jsonb_build_object('id', pg_temp.get('e')::jsonb #>> '{list,id}', 'title', 'Danh sách A'),
  'người xem: list chỉ có id và title'
);
select is(
  (select array_agg(p.value ->> 'id' order by p.ord)
     from jsonb_array_elements(pg_temp.get('v')::jsonb -> 'places') with ordinality as p(value, ord)),
  array[pg_temp.pid(1)::text, pg_temp.pid(2)::text],
  'người xem: chỉ thấy quán đã ăn và không ẩn, sắp theo id'
);
select is(
  pg_temp.keys(p.value),
  array['address', 'city', 'dish', 'id', 'lat', 'lng', 'map_card_ok', 'maps_url', 'meal_times', 'name', 'note',
        'price_band', 'rating', 'tags', 'visited_month'],
  'người xem: quán ' || (p.value ->> 'name') || ' có đúng 15 khóa của mục 4'
)
from jsonb_array_elements(pg_temp.get('v')::jsonb -> 'places') as p(value);
select is(
  pg_temp.place(pg_temp.get('view_a'), 2),
  pg_temp.place(pg_temp.ta(), 2) - array['version', 'status', 'hidden', 'created_at', 'updated_at'],
  'người xem: giá trị các khóa được xem khớp bản của người sửa'
);
select is(
  pg_temp.place(pg_temp.get('view_a'), 1),
  jsonb_build_object(
    'id', pg_temp.pid(1), 'name', 'Quán tối thiểu', 'city', 'Huế', 'rating', null, 'dish', null, 'price_band', null,
    'meal_times', '[]'::jsonb, 'tags', '[]'::jsonb, 'address', null, 'maps_url', null, 'lat', null, 'lng', null,
    'visited_month', null, 'note', null, 'map_card_ok', false
  ),
  'người xem: trường trống là null, mảng trống là []'
);
select is(
  position('bí mật' in pg_temp.get('v')),
  0,
  'người xem: không có chữ nào của quán muốn thử hay đã ẩn trong snapshot'
);
select is(position(pg_temp.ta() in pg_temp.get('v')), 0, 'người xem: snapshot không chứa token sửa');
select is(position(pg_temp.get('view_a') in pg_temp.get('v')), 0, 'người xem: snapshot không chứa token xem');
select is(
  position(encode(sha256(convert_to(pg_temp.ta(), 'UTF8')), 'hex') in pg_temp.get('v'))
    + position(encode(sha256(convert_to(pg_temp.get('view_a'), 'UTF8')), 'hex') in pg_temp.get('v')),
  0,
  'người xem: snapshot không chứa hash token'
);

-- ===========================================================================
-- Người sửa (mục 4)
-- ===========================================================================
select is(pg_temp.keys(pg_temp.get('e')::jsonb), array['list', 'places', 'role', 'v'], 'người sửa: đúng 4 khóa ngoài cùng');
select is(pg_temp.get('e')::jsonb ->> 'role', 'edit', 'người sửa: role là edit');
select is(
  pg_temp.keys(pg_temp.get('e')::jsonb -> 'list'),
  array['id', 'title', 'updated_at', 'view_token', 'view_version'],
  'người sửa: đúng tập khóa của list'
);
select is(
  (select jsonb_agg(distinct to_jsonb(pg_temp.keys(p.value))) from jsonb_array_elements(pg_temp.get('e')::jsonb -> 'places') as p(value)),
  jsonb_build_array(to_jsonb(array['address', 'city', 'created_at', 'dish', 'hidden', 'id', 'lat', 'lng', 'map_card_ok',
                                   'maps_url', 'meal_times', 'name', 'note', 'price_band', 'rating', 'status', 'tags',
                                   'updated_at', 'version', 'visited_month'])),
  'người sửa: mọi quán có đúng 20 khóa'
);
select is(jsonb_array_length(pg_temp.get('e')::jsonb -> 'places'), 5, 'người sửa: thấy đủ 5 quán');
select is(position(pg_temp.ta() in pg_temp.get('e')), 0, 'người sửa: snapshot không chứa token sửa');
select is(
  position(encode(sha256(convert_to(pg_temp.ta(), 'UTF8')), 'hex') in pg_temp.get('e')),
  0,
  'người sửa: snapshot không chứa hash token'
);

select is(pg_temp.snap(pg_temp.vt(pg_temp.tc())) -> 'places', '[]'::jsonb, 'người xem danh sách chỉ có quán muốn thử: places là []');
select is(jsonb_array_length(pg_temp.snap(pg_temp.tc()) -> 'places'), 1, 'người sửa của danh sách đó vẫn thấy quán');

select is(
  public.pl_get_lists(array[pg_temp.get('view_a'), pg_temp.ta(), pg_temp.vt(pg_temp.tc())]),
  jsonb_build_array(
    jsonb_build_object('token', pg_temp.get('view_a'), 'id', pg_temp.get('e')::jsonb #>> '{list,id}', 'role', 'view',
                       'title', 'Danh sách A', 'place_count', 2),
    jsonb_build_object('token', pg_temp.ta(), 'id', pg_temp.get('e')::jsonb #>> '{list,id}', 'role', 'edit',
                       'title', 'Danh sách A', 'place_count', 5),
    jsonb_build_object('token', pg_temp.vt(pg_temp.tc()), 'id', pg_temp.snap(pg_temp.tc()) #>> '{list,id}', 'role', 'view',
                       'title', 'Danh sách C', 'place_count', 0)
  ),
  'pl_get_lists: place_count đếm đúng tập quán mà quyền đó thấy'
);

set local role authenticated;
select is(public.pl_get_list(pg_temp.get('view_a')), pg_temp.get('v')::jsonb, 'authenticated gọi bằng token xem nhận đúng snapshot người xem');
set local role anon;

-- ===========================================================================
-- Token xem không ghi được gì (mục 1 và 9)
-- ===========================================================================
select pg_temp.not_found(format(c.sql, pg_temp.get('view_a')), 'token xem: ' || c.label || ' trả PL_LIST_NOT_FOUND')
from (values
  ('pl_save_place (tạo)', $q$select public.pl_save_place(%L, pg_temp.pid(7), pg_temp.full_place('Chen vào'))$q$),
  ('pl_save_place (sửa)', $q$select public.pl_save_place(%L, pg_temp.pid(2), pg_temp.full_place('Sửa trộm'), 1)$q$),
  ('pl_save_place (dữ liệu rác)', $q$select public.pl_save_place(%L, null, '[]')$q$),
  ('pl_delete_place', $q$select public.pl_delete_place(%L, pg_temp.pid(2))$q$),
  ('pl_set_map_card', $q$select public.pl_set_map_card(%L, pg_temp.pid(2), true, 1)$q$),
  ('pl_rename_list', $q$select public.pl_rename_list(%L, 'Đổi trộm')$q$),
  ('pl_rotate_view', $q$select public.pl_rotate_view(%L, 1, pg_temp.pid(1))$q$),
  ('pl_rotate_edit', $q$select public.pl_rotate_edit(%L, 'test-stolen-token-000001')$q$),
  ('pl_delete_list', $q$select public.pl_delete_list(%L)$q$)
) as c(label, sql);

select is(pg_temp.snap(pg_temp.ta()), pg_temp.get('e')::jsonb, 'sau mọi lần thử bằng token xem: danh sách không đổi một byte');
select is(pg_temp.token_rows(pg_temp.ta()), '2 dòng, 2 còn sống', 'sau mọi lần thử bằng token xem: sổ token không đổi');
set local role authenticated;
select is(
  pg_temp.err(format('select public.pl_create_list(%L, %L)', 'Chiếm token xem', pg_temp.get('view_a'))) -> 'detail',
  '{"field": "token", "reason": "id_taken"}'::jsonb,
  'người xem không đăng ký được token xem làm token sửa của một danh sách mới'
);
set local role anon;

-- ===========================================================================
-- Token không dùng được: mọi hàm trả cùng một lỗi
-- ===========================================================================
select pg_temp.not_found(format(c.sql, t.v), c.label || ' với token ' || t.label || ': PL_LIST_NOT_FOUND')
from (values
  ('pl_get_list', 'select public.pl_get_list(%L)'),
  ('pl_save_place', 'select public.pl_save_place(%L, pg_temp.pid(2), pg_temp.full_place(''X''))'),
  ('pl_delete_place', 'select public.pl_delete_place(%L, pg_temp.pid(2))'),
  ('pl_set_map_card', 'select public.pl_set_map_card(%L, pg_temp.pid(2), true, 1)'),
  ('pl_rename_list', 'select public.pl_rename_list(%L, ''X'')'),
  ('pl_rotate_view', 'select public.pl_rotate_view(%L, 1, pg_temp.pid(1))'),
  ('pl_rotate_edit', 'select public.pl_rotate_edit(%L, ''test-stolen-token-000001'')'),
  ('pl_delete_list', 'select public.pl_delete_list(%L)')
) as c(label, sql)
cross join (values
  ('null', null),
  ('sai định dạng', 'short'),
  ('không tồn tại', 'unknown-token-aaaaaaaa00')
) as t(label, v);

-- ===========================================================================
-- Cô lập giữa các danh sách: A dùng id quán của B
-- ===========================================================================
do $$
begin
  perform pg_temp.put('b', pg_temp.snap(pg_temp.tb())::text);
end;
$$;

select pg_temp.missing_place(
  $$select public.pl_save_place(pg_temp.ta(), pg_temp.pid(9), pg_temp.full_place('A sửa quán B'), 1)$$,
  'A sửa bằng id quán chỉ B có: PL_NOT_FOUND'
);
select pg_temp.missing_place(
  $$select public.pl_set_map_card(pg_temp.ta(), pg_temp.pid(9), true, 1)$$,
  'A bật thẻ bằng id quán chỉ B có: PL_NOT_FOUND'
);
select lives_ok($$select public.pl_delete_place(pg_temp.ta(), pg_temp.pid(9))$$, 'A xóa bằng id quán chỉ B có: không có gì để xóa');
select is(pg_temp.snap(pg_temp.tb()), pg_temp.get('b')::jsonb, 'B không đổi sau các lần A dùng id quán của B');

select lives_ok(
  $$select public.pl_save_place(pg_temp.ta(), pg_temp.pid(9), pg_temp.full_place('A tạo trùng id của B'))$$,
  'A tạo quán trùng id với quán của B: được, vì khóa chính là (danh sách, id)'
);
select lives_ok(
  $$select public.pl_save_place(pg_temp.ta(), pg_temp.pid(2), pg_temp.full_place('A đổi tên quán 2'), 1)$$,
  'A sửa quán 2 (id trùng với B)'
);
select lives_ok($$select public.pl_set_map_card(pg_temp.ta(), pg_temp.pid(2), true, 2)$$, 'A bật thẻ cho quán 2');
select is(pg_temp.snap(pg_temp.tb()), pg_temp.get('b')::jsonb, 'B không đổi sau khi A tạo, sửa, bật thẻ cho quán trùng id');
select lives_ok($$select public.pl_delete_place(pg_temp.ta(), pg_temp.pid(2))$$, 'A xóa quán 2');
select lives_ok($$select public.pl_rename_list(pg_temp.ta(), 'A đổi tên')$$, 'A đổi tên danh sách');
select lives_ok($$select public.pl_rotate_view(pg_temp.ta(), 1, pg_temp.pid(1))$$, 'A đổi link xem');
select lives_ok($$select public.pl_rotate_edit(pg_temp.ta(), 'test-list-a-token-000002')$$, 'A đổi link sửa');
select lives_ok($$select public.pl_delete_list('test-list-a-token-000002')$$, 'A xóa danh sách');
select is(pg_temp.snap(pg_temp.tb()), pg_temp.get('b')::jsonb, 'B không đổi một byte sau mọi thao tác của A');
select is(
  pg_temp.snap(pg_temp.vt(pg_temp.tb())) ->> 'role',
  'view',
  'token xem của B vẫn sống sau khi A đổi link và xóa danh sách'
);

select * from finish();
rollback;
