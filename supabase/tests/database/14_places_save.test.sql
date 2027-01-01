-- Quán ăn: pl_save_place, pl_delete_place, pl_set_map_card (hợp đồng docs/contracts/places-api.md,
-- mục 3, 4, 5, 7 và 9).
--   * Tạo và sửa gửi lại được; sửa theo version; không hồi sinh quán đã xóa.
--   * Đổi tên, địa chỉ hay thành phố thì map_card_ok tắt.
--   * Mọi trường của p_data được chuẩn hóa và kiểm.
begin;
set local search_path = public, extensions;

select plan(160);

-- ---------------------------------------------------------------------------
-- Helper (chỉ tồn tại trong transaction này)
-- ---------------------------------------------------------------------------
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

create function pg_temp.invalid(p_sql text, p_field text, p_reason text, p_desc text) returns text
language sql
as $$
  select pg_temp.throws(p_sql, 'PT422', 'PL_INVALID', jsonb_build_object('field', p_field, 'reason', p_reason), p_desc);
$$;

create function pg_temp.missing_place(p_sql text, p_desc text) returns text
language sql
as $$
  select pg_temp.throws(p_sql, 'PT404', 'PL_NOT_FOUND', '{"entity": "place"}', p_desc);
$$;

create function pg_temp.conflict(p_sql text, p_current integer, p_desc text) returns text
language sql
as $$
  select pg_temp.throws(p_sql, 'PT409', 'PL_CONFLICT', jsonb_build_object('entity', 'place', 'current_version', p_current), p_desc);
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

create function pg_temp.tk() returns text language sql immutable as $$ select 'save-list-token-00000001' $$;

create function pg_temp.pid(p_n integer) returns uuid
language sql
immutable
as $$
  select ('00000000-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid;
$$;

-- p_data hợp lệ tối thiểu, ghép thêm p_overlay.
create function pg_temp.d(p_overlay jsonb default '{}') returns jsonb
language sql
immutable
as $$
  select '{"name": "Quán", "city": "Huế", "status": "eaten"}'::jsonb || p_overlay;
$$;

create function pg_temp.save(p_n integer, p_data jsonb, p_version integer default null) returns jsonb
language sql
as $$
  select public.pl_save_place(pg_temp.tk(), pg_temp.pid(p_n), p_data, p_version);
$$;

create function pg_temp.snap() returns jsonb
language sql
as $$
  select public.pl_get_list(pg_temp.tk());
$$;

-- Một quán trong snapshot, theo số id. Null nếu không có.
create function pg_temp.place(p_n integer) returns jsonb
language sql
as $$
  select p.value
    from jsonb_array_elements(pg_temp.snap() -> 'places') as p(value)
   where p.value ->> 'id' = pg_temp.pid(p_n)::text;
$$;

-- Nội dung quán, bỏ hai thời điểm.
create function pg_temp.body(p_n integer) returns jsonb
language sql
as $$
  select pg_temp.place(p_n) - array['created_at', 'updated_at'];
$$;

create function pg_temp.order_of() returns text
language sql
as $$
  select string_agg(right(p.value ->> 'id', 2)::integer::text, ',' order by p.ord)
    from jsonb_array_elements(pg_temp.snap() -> 'places') with ordinality as p(value, ord);
$$;

-- Đọc và ghi bảng nội bộ bằng quyền owner (security definer) khi đang là anon.
create function pg_temp.set_times(p_n integer, p_at timestamptz) returns void
language sql
security definer
as $$
  update places.places set updated_at = p_at where id = pg_temp.pid(p_n);
  update places.lists set updated_at = p_at;
$$;

create function pg_temp.list_updated() returns timestamptz
language sql
security definer
as $$
  select l.updated_at from places.lists l where l.title = 'Danh sách lưu';
$$;

create function pg_temp.place_count() returns bigint
language sql
security definer
as $$
  select count(*) from places.places;
$$;

delete from places.settings;
delete from places.create_log;
insert into places.settings (key, value) values ('create_limit_client', 1000000), ('create_limit_global', 1000000);

set local role authenticated;
do $$
begin
  perform public.pl_create_list('Danh sách lưu', pg_temp.tk());
end;
$$;

-- ===========================================================================
-- Tạo
-- ===========================================================================
do $$
begin
  perform pg_temp.put('r1', public.pl_save_place(p_token := pg_temp.tk(), p_place_id := pg_temp.pid(1), p_data := pg_temp.d())::text);
end;
$$;

select is(pg_temp.get('r1')::jsonb ->> 'role', 'edit', 'tạo (gọi bằng tham số có tên, không p_expected_version): trả snapshot người sửa');
select is(pg_temp.get('r1')::jsonb, pg_temp.snap(), 'tạo: snapshot trả về là trạng thái mới nhất');
select is(
  pg_temp.body(1),
  jsonb_build_object(
    'id', pg_temp.pid(1), 'version', 1, 'name', 'Quán', 'city', 'Huế', 'status', 'eaten', 'rating', null, 'dish', null,
    'price_band', null, 'meal_times', '[]'::jsonb, 'tags', '[]'::jsonb, 'address', null, 'maps_url', null,
    'lat', null, 'lng', null, 'visited_month', null, 'note', null, 'hidden', false, 'map_card_ok', false
  ),
  'tạo tối thiểu: version 1, trường tùy chọn null, mảng rỗng, không ẩn, chưa bật thẻ'
);

do $$
begin
  perform pg_temp.put('full', jsonb_build_object(
    'name', 'Bún bò cô Ba', 'city', 'Đà Nẵng', 'status', 'want', 'rating', 4, 'dish', 'bò gân, "chả cua" & giò! #1?',
    'price_band', '120_250', 'meal_times', jsonb_build_array('morning', 'noon', 'afternoon', 'evening', 'late'),
    'tags', jsonb_build_array('bún phở', 'cà phê'), 'address', '1 Lê Lợi', 'maps_url', 'https://maps.app.goo.gl/AbC-1_2?g_st=ic',
    'lat', 16.0544, 'lng', 108.2022, 'visited_month', '2026-03', 'note', E'đi sớm\ntrưa là hết', 'hidden', true
  )::text);
  perform pg_temp.save(2, pg_temp.get('full')::jsonb);
end;
$$;
select is(
  pg_temp.body(2),
  pg_temp.get('full')::jsonb || jsonb_build_object('id', pg_temp.pid(2), 'version', 1, 'map_card_ok', false),
  'tạo đủ trường: mọi giá trị đọc lại đúng như đã gửi'
);

do $$
begin
  perform pg_temp.save(3, jsonb_build_object(
    'name', U&'\00A0Pho\031B\0309 b\006F\0300\200B', 'city', U&'  Hu\00EA\0301\3000', 'status', ' eaten ',
    'dish', U&'\FEFF', 'price_band', '  ', 'tags', jsonb_build_array(U&'\00A0cha\0300 \200B'), 'address', '',
    'maps_url', U&'\200B', 'visited_month', ' 2026-03 ', 'note', U&' Ghi ch\0075\0301 \00A0'
  ));
end;
$$;
select is(
  pg_temp.body(3) - array['id', 'version', 'status', 'meal_times', 'rating', 'lat', 'lng', 'hidden', 'map_card_ok'],
  jsonb_build_object(
    'name', U&'Ph\1EDF b\00F2', 'city', U&'Hu\1EBF', 'dish', null, 'price_band', null,
    'tags', jsonb_build_array(U&'ch\00E0'), 'address', null, 'maps_url', null, 'visited_month', '2026-03',
    'note', U&'Ghi ch\00FA'
  ),
  'chuẩn hóa: NFC, cắt ký tự trắng hai đầu, chuỗi rỗng thì null'
);
select is(pg_temp.place(3) ->> 'status', 'eaten', 'chuẩn hóa: status cũng được cắt ký tự trắng');

do $$
begin
  perform pg_temp.set_times(1, timestamptz '2000-01-01 00:00:00+00');
  perform pg_temp.save(4, pg_temp.d('{"name": "Quán bốn"}'));
end;
$$;
select cmp_ok(pg_temp.list_updated(), '>', timestamptz '2020-01-01 00:00:00+00', 'tạo: đặt lists.updated_at');

-- ===========================================================================
-- Gửi lại lần tạo
-- ===========================================================================
do $$
begin
  perform pg_temp.set_times(1, timestamptz '2000-01-01 00:00:00+00');
  perform pg_temp.put('n1', pg_temp.place_count()::text);
  perform pg_temp.put('s1', pg_temp.snap()::text);
end;
$$;
select is(pg_temp.save(1, pg_temp.d()), pg_temp.get('s1')::jsonb, 'gửi lại lần tạo: trả snapshot, không ghi gì');
select is(
  pg_temp.save(1, pg_temp.d(jsonb_build_object('name', U&' Quán\00A0', 'dish', null, 'note', '', 'hidden', null, 'tags', '[]'::jsonb))),
  pg_temp.get('s1')::jsonb,
  'gửi lại: khác nhau chỉ ở ký tự trắng, null hay khóa bỏ trống thì sau chuẩn hóa vẫn giống hệt'
);
select is(pg_temp.save(2, pg_temp.get('full')::jsonb), pg_temp.get('s1')::jsonb, 'gửi lại lần tạo đủ trường (mảng, số thực): vẫn là giống hệt');
select is(pg_temp.place_count()::text, pg_temp.get('n1'), 'gửi lại: không thêm quán');
select is(pg_temp.list_updated(), timestamptz '2000-01-01 00:00:00+00', 'gửi lại: không đổi lists.updated_at');

select pg_temp.conflict(format('select pg_temp.save(1, pg_temp.d(%L))', t.overlay), 1, 'tạo trùng id, khác ' || t.label || ': PL_CONFLICT')
from (values
  ('tên', '{"name": "Quán khác"}'),
  ('điểm', '{"rating": 5}'),
  ('ẩn', '{"hidden": true}'),
  ('nhãn', '{"tags": ["x"]}')
) as t(label, overlay);
select is(pg_temp.snap(), pg_temp.get('s1')::jsonb, 'conflict khi tạo: không đổi gì');

-- ===========================================================================
-- Sửa theo version
-- ===========================================================================
do $$
begin
  perform pg_temp.save(2, pg_temp.d('{"name": "Đã sửa"}'), 1);
end;
$$;
select is(
  pg_temp.body(2),
  jsonb_build_object(
    'id', pg_temp.pid(2), 'version', 2, 'name', 'Đã sửa', 'city', 'Huế', 'status', 'eaten', 'rating', null, 'dish', null,
    'price_band', null, 'meal_times', '[]'::jsonb, 'tags', '[]'::jsonb, 'address', null, 'maps_url', null,
    'lat', null, 'lng', null, 'visited_month', null, 'note', null, 'hidden', false, 'map_card_ok', false
  ),
  'sửa: version 2, khóa bỏ trống nghĩa là xóa giá trị đó, hidden về false'
);
select cmp_ok((pg_temp.place(2) ->> 'updated_at')::timestamptz, '>', timestamptz '2020-01-01 00:00:00+00', 'sửa: đặt updated_at của quán');
select cmp_ok(pg_temp.list_updated(), '>', timestamptz '2020-01-01 00:00:00+00', 'sửa: đặt lists.updated_at');

do $$
begin
  perform pg_temp.set_times(2, timestamptz '2000-01-01 00:00:00+00');
  perform pg_temp.put('s2', pg_temp.snap()::text);
end;
$$;
select is(pg_temp.save(2, pg_temp.d('{"name": "Đã sửa"}'), 1), pg_temp.get('s2')::jsonb, 'gửi lại lần sửa (version cũ, nội dung giống hệt): trả snapshot');
select is(pg_temp.place(2) -> 'version', '2'::jsonb, 'gửi lại lần sửa: version không tăng thêm');
select is(pg_temp.list_updated(), timestamptz '2000-01-01 00:00:00+00', 'gửi lại lần sửa: không ghi gì');
select pg_temp.conflict($$select pg_temp.save(2, pg_temp.d('{"name": "Máy khác sửa"}'), 1)$$, 2, 'version cũ, nội dung khác: PL_CONFLICT');

do $$
begin
  perform pg_temp.save(2, pg_temp.d('{"name": "Sửa lần hai"}'), 2);
end;
$$;
select is(pg_temp.place(2) -> 'version', '3'::jsonb, 'sửa lần hai: version 3');
select pg_temp.conflict(
  format('select pg_temp.save(2, pg_temp.d(%L), %s)', '{"name": "Sửa lần hai"}', t.v),
  3, 'version gửi lên ' || t.v || ' khi quán ở version 3: PL_CONFLICT'
)
from (values ('1'), ('0'), ('-1'), ('4'), ('2147483647'), ('-2147483648')) as t(v);
select lives_ok($$select pg_temp.save(2, pg_temp.d('{"name": "Sửa lần hai"}'), 3)$$, 'version đúng, nội dung không đổi: vẫn ghi');
select is(pg_temp.place(2) -> 'version', '4'::jsonb, 'version đúng thì luôn tăng 1');
select pg_temp.conflict($$select pg_temp.save(2, pg_temp.d('{"name": "Tạo đè"}'))$$, 4, 'tạo (không version) trùng id đã sửa, nội dung khác: PL_CONFLICT với version hiện tại');
select is(pg_temp.save(2, pg_temp.d('{"name": "Sửa lần hai"}')) ->> 'role', 'edit', 'tạo (không version) giống hệt bản hiện tại của quán đã sửa: coi là gửi lại');
select is(pg_temp.place(2) -> 'version', '4'::jsonb, 'và không đổi version');

-- ===========================================================================
-- Quán không còn, và xóa
-- ===========================================================================
select pg_temp.missing_place($$select pg_temp.save(99, pg_temp.d(), 1)$$, 'sửa id không có: PL_NOT_FOUND');
select is(pg_temp.place(99), null, 'sửa id không có: không tạo');

do $$
begin
  perform public.pl_delete_place(pg_temp.tk(), pg_temp.pid(4));
end;
$$;
select is(pg_temp.place(4), null, 'xóa: quán biến mất');
select pg_temp.missing_place($$select pg_temp.save(4, pg_temp.d('{"name": "Quán bốn"}'), 1)$$, 'sửa quán đã xóa: PL_NOT_FOUND, không hồi sinh');
select is(pg_temp.place(4), null, 'quán đã xóa vẫn không có');

do $$
begin
  perform pg_temp.set_times(1, timestamptz '2000-01-01 00:00:00+00');
end;
$$;
select lives_ok($$select public.pl_delete_place(pg_temp.tk(), pg_temp.pid(4))$$, 'gửi lại lần xóa: thành công');
select lives_ok($$select public.pl_delete_place(pg_temp.tk(), pg_temp.pid(98))$$, 'xóa id chưa từng có: thành công');
select is(pg_temp.list_updated(), timestamptz '2000-01-01 00:00:00+00', 'xóa không trúng quán nào: không ghi gì');
select is(public.pl_delete_place(pg_temp.tk(), pg_temp.pid(1)) -> 'places' @> jsonb_build_array(jsonb_build_object('id', pg_temp.pid(1))), false, 'xóa: snapshot trả về không còn quán đó');
select cmp_ok(pg_temp.list_updated(), '>', timestamptz '2020-01-01 00:00:00+00', 'xóa trúng quán: đặt lists.updated_at');
select pg_temp.invalid($$select public.pl_delete_place(pg_temp.tk(), null)$$, 'place_id', 'required', 'xóa: p_place_id null');
select pg_temp.invalid($$select public.pl_save_place(pg_temp.tk(), null, pg_temp.d())$$, 'place_id', 'required', 'lưu: p_place_id null');
select pg_temp.invalid($$select public.pl_save_place(pg_temp.tk(), null, '[]')$$, 'place_id', 'required', 'lưu: place_id được xét trước data');
select lives_ok($$select pg_temp.save(1, pg_temp.d())$$, 'tạo lại (không version) bằng id đã xóa: được');
select is(pg_temp.place(1) -> 'version', '1'::jsonb, 'quán tạo lại bắt đầu từ version 1');

-- ===========================================================================
-- p_data sai: không ghi gì
-- ===========================================================================
do $$
begin
  perform pg_temp.put('s3', pg_temp.snap()::text);
end;
$$;

select pg_temp.invalid(
  format('select public.pl_save_place(%L, pg_temp.pid(50), %L::jsonb)', pg_temp.tk(), c.data),
  c.field, c.reason, 'lưu: ' || c.label
)
from (values
  ('p_data SQL null', null::jsonb, 'data', 'required'),
  ('p_data JSON null', 'null', 'data', 'required'),
  ('p_data là mảng', '[]', 'data', 'format'),
  ('p_data là chuỗi', '"x"', 'data', 'format'),
  ('p_data là số', '1', 'data', 'format'),
  ('khóa lạ', pg_temp.d('{"foo": 1}'), 'data', 'format'),
  ('khóa map_card_ok', pg_temp.d('{"map_card_ok": true}'), 'data', 'format'),
  ('khóa id', pg_temp.d('{"id": "x"}'), 'data', 'format'),
  ('khóa version', pg_temp.d('{"version": 2}'), 'data', 'format'),
  ('khóa viết hoa', pg_temp.d('{"Name": "x"}'), 'data', 'format'),

  ('thiếu name', pg_temp.d() - 'name', 'name', 'required'),
  ('name null', pg_temp.d('{"name": null}'), 'name', 'required'),
  ('name rỗng', pg_temp.d('{"name": ""}'), 'name', 'required'),
  ('name chỉ ký tự trắng', pg_temp.d('{"name": "\u00a0\u200b"}'), 'name', 'required'),
  ('name là số', pg_temp.d('{"name": 5}'), 'name', 'format'),
  ('name 81 ký tự', pg_temp.d(jsonb_build_object('name', repeat('á', 81))), 'name', 'too_long'),
  ('thiếu city', pg_temp.d() - 'city', 'city', 'required'),
  ('city là boolean', pg_temp.d('{"city": true}'), 'city', 'format'),
  ('city 61 ký tự', pg_temp.d(jsonb_build_object('city', repeat('a', 61))), 'city', 'too_long'),
  ('thiếu status', pg_temp.d() - 'status', 'status', 'required'),
  ('status lạ', pg_temp.d('{"status": "done"}'), 'status', 'format'),
  ('status viết hoa', pg_temp.d('{"status": "Eaten"}'), 'status', 'format'),
  ('status là số', pg_temp.d('{"status": 1}'), 'status', 'format'),

  ('rating 0', pg_temp.d('{"rating": 0}'), 'rating', 'out_of_range'),
  ('rating 6', pg_temp.d('{"rating": 6}'), 'rating', 'out_of_range'),
  ('rating rất lớn', pg_temp.d('{"rating": 1e100}'), 'rating', 'out_of_range'),
  ('rating lẻ', pg_temp.d('{"rating": 2.5}'), 'rating', 'format'),
  ('rating là chuỗi', pg_temp.d('{"rating": "5"}'), 'rating', 'format'),
  ('dish 201 ký tự', pg_temp.d(jsonb_build_object('dish', repeat('a', 201))), 'dish', 'too_long'),
  ('dish là object', pg_temp.d('{"dish": {}}'), 'dish', 'format'),
  ('price_band lạ', pg_temp.d('{"price_band": "cheap"}'), 'price_band', 'format'),
  ('price_band viết hoa', pg_temp.d('{"price_band": "U30"}'), 'price_band', 'format'),
  ('price_band là số', pg_temp.d('{"price_band": 30}'), 'price_band', 'format'),

  ('meal_times là chuỗi', pg_temp.d('{"meal_times": "noon"}'), 'meal_times', 'format'),
  ('meal_times có số', pg_temp.d('{"meal_times": [1]}'), 'meal_times', 'format'),
  ('meal_times có null', pg_temp.d('{"meal_times": [null]}'), 'meal_times', 'format'),
  ('meal_times lạ', pg_temp.d('{"meal_times": ["brunch"]}'), 'meal_times', 'format'),
  ('meal_times có chuỗi rỗng', pg_temp.d('{"meal_times": [""]}'), 'meal_times', 'required'),
  ('meal_times lặp', pg_temp.d('{"meal_times": ["noon", "noon"]}'), 'meal_times', 'duplicate'),
  ('meal_times 6 phần tử', pg_temp.d('{"meal_times": ["morning", "noon", "afternoon", "evening", "late", "noon"]}'), 'meal_times', 'too_many'),
  ('tags là chuỗi', pg_temp.d('{"tags": "a"}'), 'tags', 'format'),
  ('tags có số', pg_temp.d('{"tags": [1]}'), 'tags', 'format'),
  ('tags có null', pg_temp.d('{"tags": [null]}'), 'tags', 'format'),
  ('tags có chuỗi trắng', pg_temp.d('{"tags": ["a", " "]}'), 'tags', 'required'),
  ('tags có nhãn 31 ký tự', pg_temp.d(jsonb_build_object('tags', jsonb_build_array(repeat('a', 31)))), 'tags', 'too_long'),
  ('tags 11 nhãn', pg_temp.d('{"tags": ["1","2","3","4","5","6","7","8","9","10","11"]}'), 'tags', 'too_many'),
  ('tags trùng khác hoa thường (tiếng Việt)', pg_temp.d('{"tags": ["Đặc Sản", "đặc sản"]}'), 'tags', 'duplicate'),
  ('tags trùng sau khi cắt', pg_temp.d('{"tags": ["a", " a "]}'), 'tags', 'duplicate'),

  ('address 201 ký tự', pg_temp.d(jsonb_build_object('address', repeat('a', 201))), 'address', 'too_long'),
  ('address là mảng', pg_temp.d('{"address": []}'), 'address', 'format'),
  ('maps_url không https', pg_temp.d('{"maps_url": "http://maps.app.goo.gl/abc"}'), 'maps_url', 'format'),
  ('maps_url 1001 ký tự', pg_temp.d(jsonb_build_object('maps_url', rpad('https://www.google.com/maps/place/', 1001, 'a'))), 'maps_url', 'too_long'),
  ('maps_url là số', pg_temp.d('{"maps_url": 1}'), 'maps_url', 'format'),

  ('chỉ có lat', pg_temp.d('{"lat": 16}'), 'lng', 'required'),
  ('chỉ có lng', pg_temp.d('{"lng": 108}'), 'lat', 'required'),
  ('lat là chuỗi', pg_temp.d('{"lat": "16", "lng": 108}'), 'lat', 'format'),
  ('lng là chuỗi', pg_temp.d('{"lat": 16, "lng": "108"}'), 'lng', 'format'),
  ('lat trên 90', pg_temp.d('{"lat": 90.0001, "lng": 0}'), 'lat', 'out_of_range'),
  ('lat dưới -90', pg_temp.d('{"lat": -90.0001, "lng": 0}'), 'lat', 'out_of_range'),
  ('lng trên 180', pg_temp.d('{"lat": 0, "lng": 180.0001}'), 'lng', 'out_of_range'),
  ('lng dưới -180', pg_temp.d('{"lat": 0, "lng": -180.0001}'), 'lng', 'out_of_range'),
  ('lat rất lớn', pg_temp.d('{"lat": 1e400, "lng": 0}'), 'lat', 'out_of_range'),

  ('visited_month thiếu số 0', pg_temp.d('{"visited_month": "2026-3"}'), 'visited_month', 'format'),
  ('visited_month kiểu 03/2026', pg_temp.d('{"visited_month": "03/2026"}'), 'visited_month', 'format'),
  ('visited_month có ngày', pg_temp.d('{"visited_month": "2026-03-01"}'), 'visited_month', 'format'),
  ('visited_month là số', pg_temp.d('{"visited_month": 202603}'), 'visited_month', 'format'),
  ('tháng 13', pg_temp.d('{"visited_month": "2026-13"}'), 'visited_month', 'out_of_range'),
  ('tháng 00', pg_temp.d('{"visited_month": "2026-00"}'), 'visited_month', 'out_of_range'),
  ('năm 1999', pg_temp.d('{"visited_month": "1999-12"}'), 'visited_month', 'out_of_range'),
  ('năm 2101', pg_temp.d('{"visited_month": "2101-01"}'), 'visited_month', 'out_of_range'),
  ('note 1001 ký tự', pg_temp.d(jsonb_build_object('note', repeat('a', 1001))), 'note', 'too_long'),
  ('note là mảng', pg_temp.d('{"note": ["a"]}'), 'note', 'format'),
  ('hidden là chuỗi', pg_temp.d('{"hidden": "true"}'), 'hidden', 'format'),
  ('hidden là số', pg_temp.d('{"hidden": 1}'), 'hidden', 'format')
) as c(label, data, field, reason);

select is(pg_temp.snap(), pg_temp.get('s3')::jsonb, 'mọi lần p_data sai đều không ghi gì');
select pg_temp.invalid($$select pg_temp.save(1, pg_temp.d('{"rating": 9}'), 1)$$, 'rating', 'out_of_range', 'sửa cũng kiểm dữ liệu như tạo');

-- ===========================================================================
-- Biên được chấp nhận
-- ===========================================================================
do $$
begin
  perform pg_temp.save(10, jsonb_build_object(
    'name', repeat('á', 80), 'city', repeat('a', 60), 'status', 'eaten', 'rating', 1, 'dish', repeat('a', 200),
    'address', repeat('a', 200), 'note', repeat('a', 1000), 'visited_month', '2000-01',
    'tags', (select jsonb_agg(lpad(g::text, 30, 'n')) from generate_series(1, 10) as g),
    'maps_url', rpad('https://www.google.com/maps/place/', 1000, 'a'), 'lat', 90, 'lng', -180
  ));
  perform pg_temp.save(11, pg_temp.d('{"rating": 5.0, "visited_month": "2100-12", "lat": -90, "lng": 180}'));
  perform pg_temp.save(12, pg_temp.d('{"lat": 1e-400, "lng": -1e-400}'));
end;
$$;
select is(
  array[char_length(pg_temp.place(10) ->> 'name'), char_length(pg_temp.place(10) ->> 'city'), char_length(pg_temp.place(10) ->> 'note'),
        jsonb_array_length(pg_temp.place(10) -> 'tags'), char_length(pg_temp.place(10) ->> 'maps_url')],
  array[80, 60, 1000, 10, 1000],
  'biên trên của độ dài và số nhãn được nhận'
);
select is(pg_temp.place(11) -> 'rating', '5'::jsonb, 'rating 5.0 là số nguyên 5');
select is(jsonb_build_array(pg_temp.place(11) -> 'lat', pg_temp.place(11) -> 'lng'), '[-90, 180]'::jsonb, 'tọa độ ở biên được nhận');
select is(jsonb_build_array(pg_temp.place(12) -> 'lat', pg_temp.place(12) -> 'lng'), '[0, 0]'::jsonb, 'số cực nhỏ thành 0, không lỗi underflow thô');

-- ===========================================================================
-- pl_set_map_card
-- ===========================================================================
do $$
begin
  perform pg_temp.save(20, pg_temp.d('{"name": "Có địa chỉ", "address": "1 Lê Lợi"}'));
  perform pg_temp.save(21, pg_temp.d('{"name": "Không địa chỉ"}'));
  perform pg_temp.set_times(20, timestamptz '2000-01-01 00:00:00+00');
  perform pg_temp.put('v1', pg_temp.snap() #>> '{list,view_token}');
end;
$$;

select is(
  public.pl_set_map_card(pg_temp.tk(), pg_temp.pid(20), true, 1) -> 'places' @> jsonb_build_array(jsonb_build_object('id', pg_temp.pid(20), 'map_card_ok', true)),
  true,
  'bật thẻ: trả snapshot có map_card_ok true'
);
select is(pg_temp.place(20) -> 'version', '1'::jsonb, 'bật thẻ không tăng version');
select is((pg_temp.place(20) ->> 'updated_at')::timestamptz, timestamptz '2000-01-01 00:00:00+00', 'bật thẻ không đổi updated_at của quán');
select cmp_ok(pg_temp.list_updated(), '>', timestamptz '2020-01-01 00:00:00+00', 'bật thẻ đặt lists.updated_at');
select lives_ok($$select public.pl_set_map_card(pg_temp.tk(), pg_temp.pid(20), true, 1)$$, 'gửi lại lần bật thẻ: thành công');
select is(
  public.pl_get_list(pg_temp.get('v1')) -> 'places' @> jsonb_build_array(jsonb_build_object('id', pg_temp.pid(20), 'map_card_ok', true)),
  true,
  'người xem thấy thẻ đã bật'
);
select lives_ok($$select public.pl_set_map_card(pg_temp.tk(), pg_temp.pid(20), false, 1)$$, 'tắt thẻ');
select is(pg_temp.place(20) -> 'map_card_ok', 'false'::jsonb, 'tắt thẻ: map_card_ok false');
select pg_temp.invalid($$select public.pl_set_map_card(pg_temp.tk(), pg_temp.pid(21), true, 1)$$, 'address', 'required', 'bật thẻ cho quán không có địa chỉ: address required');
select lives_ok($$select public.pl_set_map_card(pg_temp.tk(), pg_temp.pid(21), false, 1)$$, 'tắt thẻ cho quán không có địa chỉ vẫn được');
select pg_temp.missing_place($$select public.pl_set_map_card(pg_temp.tk(), pg_temp.pid(99), true, 1)$$, 'bật thẻ cho quán không có: PL_NOT_FOUND');
select pg_temp.conflict($$select public.pl_set_map_card(pg_temp.tk(), pg_temp.pid(20), true, 2)$$, 1, 'bật thẻ sai version: PL_CONFLICT');
select pg_temp.conflict($$select public.pl_set_map_card(pg_temp.tk(), pg_temp.pid(20), true, null)$$, 1, 'bật thẻ không kèm version: PL_CONFLICT');
select pg_temp.invalid($$select public.pl_set_map_card(pg_temp.tk(), pg_temp.pid(20), null, 1)$$, 'data', 'required', 'p_ok null: data required');
select pg_temp.invalid($$select public.pl_set_map_card(pg_temp.tk(), null, true, 1)$$, 'place_id', 'required', 'bật thẻ: p_place_id null');
select is(pg_temp.place(20) -> 'map_card_ok', 'false'::jsonb, 'các lần bị từ chối không bật thẻ');

-- ===========================================================================
-- map_card_ok tắt khi đổi tên, địa chỉ hay thành phố
-- ===========================================================================
-- Bật thẻ cho quán 30 (version hiện tại), sửa thành p_overlay, trả map_card_ok sau khi sửa.
create function pg_temp.card_after(p_overlay jsonb) returns jsonb
language plpgsql
as $$
declare
  v_version integer := (pg_temp.place(30) ->> 'version')::integer;
begin
  perform public.pl_set_map_card(pg_temp.tk(), pg_temp.pid(30), true, v_version);
  perform pg_temp.save(30, pg_temp.d('{"name": "Thẻ", "address": "2 Hùng Vương"}') || p_overlay, v_version);
  return pg_temp.place(30) -> 'map_card_ok';
end;
$$;

do $$
begin
  perform pg_temp.save(30, pg_temp.d('{"name": "Thẻ", "address": "2 Hùng Vương"}'));
end;
$$;

select is(pg_temp.card_after('{}'), 'true'::jsonb, 'sửa không đổi gì: thẻ vẫn bật');
select is(
  pg_temp.card_after('{"dish": "món", "rating": 3, "note": "ghi chú", "tags": ["a"], "status": "want", "hidden": true, "lat": 1, "lng": 2}'),
  'true'::jsonb,
  'đổi trường khác (món, điểm, ghi chú, nhãn, trạng thái, ẩn, tọa độ): thẻ vẫn bật'
);
select is(pg_temp.card_after('{"name": " Thẻ "}'), 'true'::jsonb, 'tên chỉ khác ký tự trắng: sau chuẩn hóa không đổi, thẻ vẫn bật');
select is(pg_temp.card_after('{"name": "Thẻ mới"}'), 'false'::jsonb, 'đổi tên: thẻ tắt');
do $$
begin
  perform pg_temp.save(30, pg_temp.d('{"name": "Thẻ", "address": "2 Hùng Vương"}'), (pg_temp.place(30) ->> 'version')::integer);
end;
$$;
select is(pg_temp.place(30) -> 'map_card_ok', 'false'::jsonb, 'đổi về tên cũ không tự bật lại thẻ');
select is(pg_temp.card_after('{"address": "3 Hùng Vương"}'), 'false'::jsonb, 'đổi địa chỉ: thẻ tắt');
do $$
begin
  perform pg_temp.save(30, pg_temp.d('{"name": "Thẻ", "address": "2 Hùng Vương"}'), (pg_temp.place(30) ->> 'version')::integer);
end;
$$;
select is(pg_temp.card_after('{"city": "Hội An"}'), 'false'::jsonb, 'đổi thành phố: thẻ tắt');
do $$
begin
  perform pg_temp.save(30, pg_temp.d('{"name": "Thẻ", "address": "2 Hùng Vương"}'), (pg_temp.place(30) ->> 'version')::integer);
end;
$$;
select is(pg_temp.card_after('{"address": null}'), 'false'::jsonb, 'bỏ địa chỉ: thẻ tắt');
do $$
begin
  perform pg_temp.save(31, pg_temp.d('{"name": "Gửi lại", "address": "4 Lê Lợi"}'));
  perform public.pl_set_map_card(pg_temp.tk(), pg_temp.pid(31), true, 1);
  perform pg_temp.save(31, pg_temp.d('{"name": "Gửi lại", "address": "4 Lê Lợi"}'));
end;
$$;
select is(pg_temp.place(31) -> 'map_card_ok', 'true'::jsonb, 'gửi lại lần tạo sau khi đã bật thẻ: thẻ vẫn bật');

-- ===========================================================================
-- Thứ tự cho người sửa: mới đụng tới nằm trên
-- ===========================================================================
reset role;
delete from places.places;
set local role authenticated;
do $$
begin
  perform pg_temp.save(1, pg_temp.d('{"name": "Một", "address": "a"}'));
  perform pg_temp.save(2, pg_temp.d('{"name": "Hai"}'));
  perform pg_temp.save(3, pg_temp.d('{"name": "Ba"}'));
  perform pg_temp.set_times(1, timestamptz '2026-01-01 00:00:00+00');
  perform pg_temp.set_times(2, timestamptz '2026-03-01 00:00:00+00');
  perform pg_temp.set_times(3, timestamptz '2026-02-01 00:00:00+00');
end;
$$;
select is(pg_temp.order_of(), '2,3,1', 'người sửa: sắp theo updated_at giảm dần');
do $$
begin
  perform public.pl_set_map_card(pg_temp.tk(), pg_temp.pid(1), true, 1);
end;
$$;
select is(pg_temp.order_of(), '2,3,1', 'bật thẻ không đẩy quán lên đầu');
do $$
begin
  perform pg_temp.save(1, pg_temp.d('{"name": "Một sửa"}'), 1);
end;
$$;
select is(pg_temp.order_of(), '1,2,3', 'sửa đẩy quán lên đầu');
do $$
begin
  perform pg_temp.set_times(1, timestamptz '2026-01-01 00:00:00+00');
  perform pg_temp.set_times(2, timestamptz '2026-01-01 00:00:00+00');
  perform pg_temp.set_times(3, timestamptz '2026-01-01 00:00:00+00');
end;
$$;
select is(pg_temp.order_of(), '1,2,3', 'cùng thời điểm thì sắp theo id');

select * from finish();
rollback;
