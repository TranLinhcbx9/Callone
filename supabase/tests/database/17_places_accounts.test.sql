-- Quán ăn với tài khoản: hồ sơ công khai, chủ dùng id danh sách, nhận danh sách cũ (hợp đồng
-- docs/contracts/places-api.md). Trọng tâm: id danh sách không cho người khác chủ quyền gì, hồ sơ riêng tư
-- và quán ẩn không lộ qua hàm công khai nào.
begin;
set local search_path = public, extensions;

select plan(78);

create function pg_temp.err(p_sql text) returns text
language plpgsql
as $$
declare
  v_detail text;
begin
  execute p_sql;
  return null;
exception when others then
  get stacked diagnostics v_detail = pg_exception_detail;
  return concat_ws(' ', sqlstate, sqlerrm, nullif(v_detail, ''));
end;
$$;

create function pg_temp.put(p_key text, p_value text) returns void
language sql as $$ select set_config('t.' || p_key, p_value, true); $$;
create function pg_temp.get(p_key text) returns text
language sql stable as $$ select current_setting('t.' || p_key); $$;
create function pg_temp.keys(p_json jsonb) returns text[]
language sql immutable as $$ select array_agg(k order by k) from jsonb_object_keys(p_json) as k; $$;

create function pg_temp.uid(p_n integer) returns uuid
language sql immutable as $$ select ('aaaaaaaa-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid; $$;
create function pg_temp.pid(p_n integer) returns uuid
language sql immutable as $$ select ('00000000-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid; $$;
create function pg_temp.t(p_n integer) returns text
language sql immutable as $$ select 'acct-token-' || lpad(p_n::text, 13, '0'); $$;
create function pg_temp.place(p_name text, p_city text default 'Huế', p_status text default 'eaten', p_hidden boolean default false)
returns jsonb language sql immutable
as $$ select jsonb_build_object('name', p_name, 'city', p_city, 'status', p_status, 'hidden', p_hidden); $$;

-- Đăng nhập như PostgREST: role authenticated cùng claims. p_n null là khách (anon, không claims).
create function pg_temp.login(p_n integer, p_meta jsonb default '{}') returns void
language plpgsql
as $$
begin
  if p_n is null then
    perform set_config('request.jwt.claims', '', true);
    set local role anon;
  else
    perform set_config('request.jwt.claims',
      jsonb_build_object('sub', pg_temp.uid(p_n), 'role', 'authenticated', 'email', 'u' || p_n || '@bi-mat.test',
                         'user_metadata', p_meta)::text, true);
    set local role authenticated;
  end if;
end;
$$;

delete from places.settings;
delete from places.create_log;
delete from places.profiles;
update places.lists set deleted_at = now();
insert into places.settings (key, value) values ('create_limit_client', 1000000), ('create_limit_global', 1000000);
insert into auth.users (id, email) select pg_temp.uid(n), 'u' || n || '@bi-mat.test' from generate_series(1, 4) n;

-- ===========================================================================
-- Khách không gọi được hàm của tài khoản
-- ===========================================================================
do $$ begin perform pg_temp.login(null); end $$;
select matches(pg_temp.err(c.sql), '^42501', 'anon không gọi được ' || c.sql)
from (values
  ($q$select public.pl_create_list('X', 'acct-token-0000000000009')$q$),
  ($q$select public.pl_upsert_profile()$q$),
  ($q$select public.pl_set_visibility('public')$q$),
  ($q$select public.pl_claim_list('acct-token-0000000000001')$q$),
  ($q$select public.pl_my_lists()$q$),
  ($q$select * from places.profiles$q$)
) as c(sql);

-- ===========================================================================
-- Hồ sơ
-- ===========================================================================
do $$
begin
  perform pg_temp.login(1, '{"full_name": "  An Nguyễn  ", "avatar_url": "https://lh3.googleusercontent.com/a/x"}');
  perform pg_temp.put('p1', public.pl_upsert_profile()::text);
end $$;
select is(
  pg_temp.get('p1')::jsonb,
  jsonb_build_object('v', 1, 'user_id', pg_temp.uid(1), 'name', 'An Nguyễn',
    'avatar_url', 'https://lh3.googleusercontent.com/a/x', 'visibility', 'public'),
  'hồ sơ mới: tên đã cắt trắng, mặc định công khai'
);
select is(public.pl_set_visibility('private') ->> 'visibility', 'private', 'đổi sang riêng tư');
select is(public.pl_upsert_profile() ->> 'visibility', 'private', 'upsert không đổi visibility');
select is(public.pl_set_visibility('public') ->> 'visibility', 'public', 'đổi lại công khai');
select is(pg_temp.err($$select public.pl_set_visibility('friends')$$),
  'PT422 PL_INVALID {"field": "visibility", "reason": "format"}', 'visibility lạ');
select is(pg_temp.err($$select public.pl_set_visibility(null)$$),
  'PT422 PL_INVALID {"field": "visibility", "reason": "required"}', 'visibility null');

do $$ begin perform pg_temp.login(2, '{"name": "Bình", "picture": "http://xau.test/a.png"}'); end $$;
select is(public.pl_upsert_profile() - 'user_id', '{"v": 1, "name": "Bình", "avatar_url": null, "visibility": "public"}'::jsonb,
  'tên lấy từ name, ảnh không phải https thì bỏ');
do $$ begin perform pg_temp.login(4, jsonb_build_object('full_name', repeat('a', 200), 'picture', 'https://x.test/' || repeat('a', 600))); end $$;
select is(public.pl_upsert_profile() ->> 'name', repeat('a', 80), 'tên dài bị cắt còn 80');
select is(public.pl_upsert_profile() ->> 'avatar_url', null, 'ảnh dài quá 500 thì bỏ');
do $$ begin perform pg_temp.login(4); end $$;
select is(public.pl_upsert_profile() ->> 'name', 'Người dùng', 'không có tên: không lấy email');

-- C (3) chọn riêng tư trước khi có hồ sơ.
do $$ begin perform pg_temp.login(3, '{"full_name": "Chi Riêng"}'); end $$;
select is(public.pl_set_visibility('private') ->> 'visibility', 'private', 'chọn riêng tư khi chưa có hồ sơ vẫn được ghi');

-- ===========================================================================
-- Dữ liệu: A có danh sách (1), C có danh sách (3), danh sách cũ không chủ (5)
-- ===========================================================================
do $$
declare
  v_snap jsonb;
begin
  perform pg_temp.login(1);
  v_snap := public.pl_create_list('Của An', pg_temp.t(1));
  perform pg_temp.put('l1', v_snap #>> '{list,id}');
  perform pg_temp.put('v1', v_snap #>> '{list,view_token}');
  perform public.pl_save_place(pg_temp.t(1), pg_temp.pid(1), pg_temp.place('Bún bò', 'Huế'));
  perform public.pl_save_place(pg_temp.t(1), pg_temp.pid(2), pg_temp.place('Mì Quảng', 'Đà Nẵng'));
  perform public.pl_save_place(pg_temp.t(1), pg_temp.pid(3), pg_temp.place('BÍ MẬT ẩn', 'Vinh', 'eaten', true));
  perform public.pl_save_place(pg_temp.t(1), pg_temp.pid(4), pg_temp.place('BÍ MẬT muốn thử', 'Sa Pa', 'want'));
  perform pg_temp.login(3);
  v_snap := public.pl_create_list('Của Chi', pg_temp.t(3));
  perform pg_temp.put('l3', v_snap #>> '{list,id}');
  perform pg_temp.put('v3', v_snap #>> '{list,view_token}');
  perform public.pl_save_place(pg_temp.t(3), pg_temp.pid(5), pg_temp.place('BÍ MẬT riêng tư'));
end $$;
reset role;
select is((select owner_id from places.lists where id = pg_temp.get('l1')::uuid), pg_temp.uid(1), 'tạo danh sách gán owner_id');

-- ===========================================================================
-- Công khai
-- ===========================================================================
do $$
begin
  perform pg_temp.login(null);
  perform pg_temp.put('all', public.pl_public_profiles()::text);
  perform pg_temp.put('one', public.pl_public_profile(pg_temp.uid(1))::text);
end $$;
select is(
  pg_temp.get('all')::jsonb,
  jsonb_build_object('v', 1, 'profiles', jsonb_build_array(jsonb_build_object(
    'user_id', pg_temp.uid(1), 'name', 'An Nguyễn', 'avatar_url', 'https://lh3.googleusercontent.com/a/x',
    'place_count', 2, 'cities', jsonb_build_array('Huế', 'Đà Nẵng')))),
  'chỉ hồ sơ công khai có quán công khai; đếm và thành phố không tính quán ẩn, muốn thử'
);
select is(pg_temp.keys(pg_temp.get('one')::jsonb), array['places', 'profile', 'v'], 'hồ sơ: đúng tập khóa');
select is(pg_temp.keys(pg_temp.get('one')::jsonb -> 'profile'), array['avatar_url', 'name', 'user_id'], 'hồ sơ: không có email, visibility');
select is(jsonb_array_length(pg_temp.get('one')::jsonb -> 'places'), 2, 'hồ sơ: chỉ 2 quán công khai');
select is(
  pg_temp.keys(pg_temp.get('one')::jsonb #> '{places,0}'),
  array['address', 'city', 'dish', 'id', 'lat', 'lng', 'map_card_ok', 'maps_url', 'meal_times', 'name', 'note',
        'price_band', 'rating', 'tags', 'visited_month'],
  'hồ sơ: quán đúng dạng người xem'
);
select is(
  position('BÍ MẬT' in pg_temp.get('all') || pg_temp.get('one'))
    + position('bi-mat.test' in pg_temp.get('all') || pg_temp.get('one'))
    + position(pg_temp.get('l1') in pg_temp.get('all') || pg_temp.get('one'))
    + position(pg_temp.t(1) in pg_temp.get('all') || pg_temp.get('one')),
  0,
  'hàm công khai không lộ quán ẩn, email, id danh sách hay token'
);
select is(pg_temp.err(format('select public.pl_public_profile(%L)', pg_temp.uid(3))), 'PT404 PL_LIST_NOT_FOUND', 'hồ sơ riêng tư');
select is(pg_temp.err(format('select public.pl_public_profile(%L)', gen_random_uuid())), 'PT404 PL_LIST_NOT_FOUND', 'hồ sơ không có');
select is(pg_temp.err($$select public.pl_public_profile(null)$$), 'PT404 PL_LIST_NOT_FOUND', 'p_user_id null');
select is(public.pl_get_list(pg_temp.get('v3')) ->> 'role', 'view', 'hồ sơ riêng tư: link xem vẫn dùng được');
do $$ begin perform pg_temp.login(3); end $$;
select is(pg_temp.err(format('select public.pl_public_profile(%L)', pg_temp.uid(3))), 'PT404 PL_LIST_NOT_FOUND', 'chính chủ riêng tư cũng không hiện qua hàm công khai');

-- ===========================================================================
-- Tấn công: dùng id danh sách của người khác
-- ===========================================================================
reset role;
do $$ begin perform pg_temp.put('before',
  (select jsonb_agg(to_jsonb(p) order by p.list_id, p.id) from places.places p)::text
  || (select jsonb_agg(to_jsonb(l) order by l.id) from places.lists l)::text); end $$;

create function pg_temp.attacks(p_ref text) returns setof text
language sql
as $$
  values
    (format('select public.pl_get_list(%L)', p_ref)),
    (format('select public.pl_save_place(%L, pg_temp.pid(8), pg_temp.place(''Chen''))', p_ref)),
    (format('select public.pl_save_place(%L, pg_temp.pid(1), pg_temp.place(''Sửa trộm''), 1)', p_ref)),
    (format('select public.pl_delete_place(%L, pg_temp.pid(1))', p_ref)),
    (format('select public.pl_set_map_card(%L, pg_temp.pid(1), false, 1)', p_ref)),
    (format('select public.pl_rename_list(%L, ''Trộm'')', p_ref)),
    (format('select public.pl_rotate_view(%L, 1, pg_temp.pid(1))', p_ref)),
    (format('select public.pl_rotate_edit(%L, ''acct-stolen-000000000001'')', p_ref)),
    (format('select public.pl_delete_list(%L)', p_ref));
$$;

do $$ begin perform pg_temp.login(2); end $$;
select is(pg_temp.err(a), 'PT404 PL_LIST_NOT_FOUND', 'người khác, id: ' || a) from pg_temp.attacks(pg_temp.get('l1')) a;
select is(pg_temp.err(format('select public.pl_claim_list(%L)', pg_temp.get('l1'))), 'PT404 PL_LIST_NOT_FOUND', 'người khác không nhận được bằng id');
select is(public.pl_get_lists(array[pg_temp.get('l1'), upper(pg_temp.get('l3'))]), '[]'::jsonb, 'người khác: pl_get_lists bỏ qua id');
select is(public.pl_my_lists(), '{"v": 1, "lists": []}'::jsonb, 'pl_my_lists của người khác không thấy gì');
do $$ begin perform pg_temp.login(null); end $$;
select is(pg_temp.err(a), 'PT404 PL_LIST_NOT_FOUND', 'khách, id: ' || a) from pg_temp.attacks(pg_temp.get('l1')) a;
select is(public.pl_get_lists(array[pg_temp.get('l1')]), '[]'::jsonb, 'khách: pl_get_lists bỏ qua id');
reset role;
select is(
  (select jsonb_agg(to_jsonb(p) order by p.list_id, p.id) from places.places p)::text
    || (select jsonb_agg(to_jsonb(l) order by l.id) from places.lists l)::text,
  pg_temp.get('before'),
  'sau mọi lần tấn công: dữ liệu không đổi'
);

-- ===========================================================================
-- Chủ dùng id (máy khác)
-- ===========================================================================
do $$ begin perform pg_temp.login(1); end $$;
select is(public.pl_get_list(pg_temp.get('l1')) ->> 'role', 'edit', 'chủ mở bằng id: role edit');
select is(public.pl_get_list(pg_temp.get('l1')) #> '{list,view_token}', 'null'::jsonb, 'chủ mở bằng id: view_token null');
select is(
  public.pl_get_lists(array[pg_temp.get('l1')]) -> 0,
  jsonb_build_object('token', pg_temp.get('l1'), 'id', pg_temp.get('l1'), 'role', 'edit', 'title', 'Của An', 'place_count', 4),
  'chủ: pl_get_lists nhận id'
);
select is(
  public.pl_my_lists(),
  jsonb_build_object('v', 1, 'lists', jsonb_build_array(jsonb_build_object('id', pg_temp.get('l1'), 'title', 'Của An', 'place_count', 4))),
  'pl_my_lists'
);
select lives_ok(format('select public.pl_save_place(%L, pg_temp.pid(6), pg_temp.place(''Chè''))', pg_temp.get('l1')), 'chủ thêm quán bằng id');
select lives_ok(format('select public.pl_set_map_card(%L, pg_temp.pid(6), false, 1)', pg_temp.get('l1')), 'chủ đặt thẻ bản đồ bằng id');
select lives_ok(format('select public.pl_delete_place(%L, pg_temp.pid(6))', pg_temp.get('l1')), 'chủ xóa quán bằng id');
select is(public.pl_rename_list(pg_temp.get('l1'), 'Của An mới') #>> '{list,title}', 'Của An mới', 'chủ đổi tên bằng id');
select is(pg_temp.err(format('select public.pl_rotate_view(%L, 1, pg_temp.pid(1))', pg_temp.get('l1'))), 'PT404 PL_LIST_NOT_FOUND', 'chủ không đổi link xem bằng id');
select is(pg_temp.err(format('select public.pl_rotate_edit(%L, ''acct-new-token-000000001'')', pg_temp.get('l1'))), 'PT404 PL_LIST_NOT_FOUND', 'chủ không đổi link sửa bằng id');
select is(public.pl_get_list(pg_temp.t(1)) #>> '{list,view_token}', pg_temp.get('v1'), 'mở bằng token thì vẫn có view_token');

-- ===========================================================================
-- Nhận danh sách cũ
-- ===========================================================================
reset role;
do $$
declare
  v_snap jsonb;
begin
  perform set_config('request.jwt.claims', '', true);
  set local role authenticated;
  v_snap := public.pl_create_list('Cũ', pg_temp.t(5));
  perform pg_temp.put('l5', v_snap #>> '{list,id}');
  perform pg_temp.put('v5', v_snap #>> '{list,view_token}');
  perform public.pl_save_place(pg_temp.t(5), pg_temp.pid(9), pg_temp.place('Quán cũ'));
  perform pg_temp.login(2);
end $$;
select is(pg_temp.err(format('select public.pl_claim_list(%L)', pg_temp.get('v5'))), 'PT404 PL_LIST_NOT_FOUND', 'link xem không nhận được danh sách');
select is(pg_temp.err(format('select public.pl_claim_list(%L)', pg_temp.t(1))), 'PT409 PL_CONFLICT {"entity": "list"}', 'danh sách của người khác: conflict dù có token sửa');
select is(jsonb_array_length(public.pl_public_profile(pg_temp.uid(2)) -> 'places'), 0, 'danh sách chưa nhận không nằm trong hồ sơ nào');
select is(pg_temp.err(format('select public.pl_get_list(%L)', pg_temp.get('l5'))), 'PT404 PL_LIST_NOT_FOUND', 'danh sách không chủ: id không mở được');
do $$ begin perform pg_temp.login(null); end $$;
select is(pg_temp.err(format('select public.pl_rename_list(%L, ''X'')', pg_temp.get('l5'))), 'PT404 PL_LIST_NOT_FOUND', 'danh sách không chủ: khách không sửa được bằng id');
do $$ begin perform pg_temp.login(2); end $$;
select is(public.pl_claim_list(pg_temp.t(5)) #>> '{list,view_token}', pg_temp.get('v5'), 'nhận bằng token sửa: snapshot role edit');
select lives_ok(format('select public.pl_claim_list(%L)', pg_temp.t(5)), 'nhận lại (gửi lại) được');
select is(jsonb_array_length(public.pl_public_profile(pg_temp.uid(2)) -> 'places'), 1, 'đã nhận thì vào hồ sơ công khai');
do $$ begin perform pg_temp.login(1); end $$;
select is(pg_temp.err(format('select public.pl_claim_list(%L)', pg_temp.t(5))), 'PT409 PL_CONFLICT {"entity": "list"}', 'người thứ hai không giành được');
select is(public.pl_save_place(pg_temp.t(1), pg_temp.pid(1), pg_temp.place('Bún bò', 'Huế'), 1) ->> 'role', 'edit', 'người giữ link sửa vẫn sửa được');

-- ===========================================================================
-- Xóa danh sách, xóa tài khoản
-- ===========================================================================
do $$ begin perform public.pl_delete_list(pg_temp.get('l1')); end $$;
select is(pg_temp.err(format('select public.pl_get_list(%L)', pg_temp.get('l1'))), 'PT404 PL_LIST_NOT_FOUND', 'chủ xóa bằng id: id hết dùng được');
select is(pg_temp.err(format('select public.pl_get_list(%L)', pg_temp.t(1))), 'PT404 PL_LIST_NOT_FOUND', 'chủ xóa bằng id: token cũng chết');
select is(jsonb_array_length(public.pl_public_profile(pg_temp.uid(1)) -> 'places'), 0, 'danh sách đã xóa rời hồ sơ công khai');
reset role;
delete from auth.users where id = pg_temp.uid(2);
select is((select count(*) from places.profiles where user_id = pg_temp.uid(2)), 0::bigint, 'xóa tài khoản: mất hồ sơ');
select is((select owner_id from places.lists where id = pg_temp.get('l5')::uuid), null, 'xóa tài khoản: danh sách ở lại, không chủ');

select * from finish();
rollback;
