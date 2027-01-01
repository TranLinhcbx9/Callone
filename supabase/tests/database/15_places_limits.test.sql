-- Quán ăn: luật link Google Maps, ràng buộc bảng, giới hạn 500 quán, trần toàn hệ thống và giới hạn tạo
-- danh sách (hợp đồng docs/contracts/places-api.md, mục 3, 5, 6, 7 và 9).
begin;
set local search_path = public, extensions;

select plan(190);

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

create function pg_temp.over(p_sql text, p_limit text, p_desc text) returns text
language sql
as $$
  select pg_temp.throws(p_sql, 'PT422', 'PL_LIMIT', jsonb_build_object('limit', p_limit), p_desc);
$$;

create function pg_temp.limited(p_sql text, p_desc text) returns text
language sql
as $$
  select pg_temp.throws(p_sql, 'PT429', 'PL_RATE_LIMITED', null, p_desc);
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

-- Token 24 ký tự cố định theo số: 'limit-token-' + 12 chữ số.
create function pg_temp.t(p_n integer) returns text
language sql
immutable
as $$
  select 'limit-token-' || lpad(p_n::text, 12, '0');
$$;

create function pg_temp.pid(p_n integer) returns uuid
language sql
immutable
as $$
  select ('00000000-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid;
$$;

create function pg_temp.save(p_list integer, p_n integer, p_overlay jsonb default '{}', p_version integer default null) returns jsonb
language sql
as $$
  select public.pl_save_place(
    pg_temp.t(p_list), pg_temp.pid(p_n),
    '{"name": "Quán", "city": "Huế", "status": "eaten"}'::jsonb || p_overlay, p_version
  );
$$;

-- Khóa client mà places.client_key() phải sinh ra cho một IP.
create function pg_temp.key(p_ip text) returns text
language sql
immutable
as $$
  select encode(sha256(convert_to(p_ip, 'UTF8')), 'hex');
$$;

create function pg_temp.hdr(p_json text) returns void
language sql
as $$
  select set_config('request.headers', p_json, true);
$$;

create function pg_temp.ip(p_ip text) returns void
language sql
as $$
  select pg_temp.hdr(jsonb_build_object('cf-connecting-ip', p_ip)::text);
$$;

-- Các helper dưới đây đọc và ghi bảng nội bộ bằng quyền owner (security definer) khi đang là anon.
create function pg_temp.last_client() returns text
language sql
security definer
as $$
  select l.client_hash from places.create_log l order by l.id desc limit 1;
$$;

create function pg_temp.log_n(p_ip text default null) returns bigint
language sql
security definer
as $$
  select count(*)
    from places.create_log l
   where p_ip is null
      or l.client_hash = case when p_ip = 'unknown' then p_ip else encode(sha256(convert_to(p_ip, 'UTF8')), 'hex') end;
$$;

create function pg_temp.fill_client(p_ip text, p_n integer, p_age interval default interval '0') returns void
language sql
security definer
as $$
  insert into places.create_log (client_hash, created_at)
  select encode(sha256(convert_to(p_ip, 'UTF8')), 'hex'), now() - p_age from generate_series(1, p_n);
$$;

create function pg_temp.fill_others(p_n integer, p_age interval default interval '0') returns void
language sql
security definer
as $$
  insert into places.create_log (client_hash, created_at)
  select 'filler-' || g, now() - p_age from generate_series(1, p_n) g;
$$;

create function pg_temp.age_log(p_age interval) returns void
language sql
security definer
as $$
  update places.create_log set created_at = created_at - p_age;
$$;

-- Xóa nhật ký và đặt hai giới hạn tạo. null nghĩa là bỏ dòng cấu hình, dùng mặc định trong code.
create function pg_temp.setup(p_client integer, p_global integer) returns void
language plpgsql
security definer
as $$
begin
  delete from places.create_log;
  delete from places.settings;
  if p_client is not null then
    insert into places.settings (key, value) values ('create_limit_client', p_client);
  end if;
  if p_global is not null then
    insert into places.settings (key, value) values ('create_limit_global', p_global);
  end if;
end;
$$;

create function pg_temp.set_max_total(p_value integer) returns void
language plpgsql
security definer
as $$
begin
  delete from places.settings where key = 'max_places_total';
  if p_value is not null then
    insert into places.settings (key, value) values ('max_places_total', p_value);
  end if;
end;
$$;

create function pg_temp.total() returns bigint
language sql
security definer
as $$
  select count(*) from places.places;
$$;

create function pg_temp.list_places(p_list integer) returns bigint
language sql
security definer
as $$
  select count(*)
    from places.places p
    join places.tokens t on t.list_id = p.list_id
   where t.hash = sha256(convert_to(pg_temp.t(p_list), 'UTF8'));
$$;

-- ===========================================================================
-- Khóa tạo danh sách là của chung: chuẩn hóa title của client (tốn CPU) phải xong trước khi giữ nó
-- ===========================================================================
-- Phải đứng trước mọi lần tạo trong file, vì advisory lock theo transaction đã lấy là giữ tới cuối. places.clean
-- được bọc tạm: mỗi lần nhận đúng chuỗi thô của client thì ghi lại transaction đã giữ advisory lock nào chưa.
create function pg_temp.holds_lock() returns boolean
language sql
as $$
  -- coalesce: PGlite chạy một phiên, để pid trống và pg_backend_pid() là 0.
  select exists (
    select 1 from pg_locks l where l.locktype = 'advisory' and coalesce(l.pid, 0) = pg_backend_pid()
  );
$$;
alter function places.clean(text) rename to clean_that;
create function places.clean(p_text text) returns text
language plpgsql
as $$
begin
  if p_text = ' Đo khóa ' then
    perform set_config('t.clean_locked', concat(current_setting('t.clean_locked', true), pg_temp.holds_lock()::text, ' '), true);
  end if;
  return places.clean_that(p_text);
end;
$$;
select is(pg_temp.holds_lock(), false, 'đối chứng: chưa tạo gì thì chưa giữ khóa');
do $$
begin
  perform public.pl_create_list(' Đo khóa ', pg_temp.t(999));
end;
$$;
select is(current_setting('t.clean_locked', true), 'false ', 'pl_create_list chuẩn hóa title trước khi giữ khóa chung');
select is(pg_temp.holds_lock(), true, 'đối chứng: tạo xong thì phép dò thấy khóa');
drop function places.clean(text);
alter function places.clean_that(text) rename to clean;

-- ===========================================================================
-- Luật link Google Maps (mục 6), trực tiếp bằng quyền owner
-- ===========================================================================
select is(places.is_maps_url(u.url), true, 'link hợp lệ: ' || u.label)
from (values
  ('maps.app.goo.gl', 'https://maps.app.goo.gl/AbC123'),
  ('maps.app.goo.gl có query', 'https://maps.app.goo.gl/AbC-1_2?g_st=ic'),
  ('goo.gl/maps', 'https://goo.gl/maps/AbC123'),
  ('goo.gl/maps có query', 'https://goo.gl/maps/AbC123?x=1'),
  ('maps.google.com gốc', 'https://maps.google.com/'),
  ('maps.google.com chỉ có query, chữ có dấu', 'https://maps.google.com?q=Huế'),
  ('maps.google.com/maps', 'https://maps.google.com/maps?q=abc'),
  ('maps.google.com/maps/...', 'https://maps.google.com/maps/place/x'),
  ('maps.google.com.vn', 'https://maps.google.com.vn/maps'),
  ('www.google.com/maps', 'https://www.google.com/maps'),
  ('www.google.com/maps/', 'https://www.google.com/maps/'),
  ('trang địa điểm đầy đủ', 'https://www.google.com/maps/place/B%C3%BAn+b%C3%B2/@16.46,107.59,17z/data=!3m1!4b1!4m6'),
  ('google.com tìm kiếm', 'https://google.com/maps/search/?api=1&query=pho'),
  ('www.google.com.vn', 'https://www.google.com.vn/maps?cid=123'),
  ('google.com.vn', 'https://google.com.vn/maps/@16,107,15z'),
  ('hai chấm trong query', 'https://www.google.com/maps?q=a/../b'),
  ('đoạn có chấm nhưng không phải . hay ..', 'https://www.google.com/maps/place/A.B/...c/...'),
  ('đúng 1000 ký tự', rpad('https://www.google.com/maps/place/', 1000, 'a'))
) as u(label, url);

select is(places.is_maps_url(u.url), false, 'link bị từ chối: ' || u.label)
from (values
  ('null', null),
  ('rỗng', ''),
  ('http', 'http://maps.app.goo.gl/abc'),
  ('scheme viết hoa', 'HTTPS://maps.app.goo.gl/abc'),
  ('host viết hoa', 'https://Maps.app.goo.gl/abc'),
  ('www.Google.com', 'https://www.Google.com/maps'),
  ('không scheme', 'www.google.com/maps'),
  ('scheme tương đối', '//www.google.com/maps'),
  ('javascript', 'javascript:alert(1)'),
  ('host lạ', 'https://evil.com/maps'),
  ('host nối dài', 'https://www.google.com.evil.com/maps'),
  ('host dính đầu', 'https://evilgoogle.com/maps'),
  ('userinfo trỏ host khác', 'https://www.google.com@evil.com/maps'),
  ('có userinfo', 'https://user@www.google.com/maps'),
  ('có cổng', 'https://www.google.com:443/maps'),
  ('host có chấm cuối', 'https://www.google.com./maps'),
  ('tên miền nước khác', 'https://www.google.co.uk/maps'),
  ('maps.google.com.au', 'https://maps.google.com.au/'),
  ('không có gì sau host', 'https://maps.google.com'),
  ('www.google.com gốc', 'https://www.google.com/'),
  ('www.google.com chỉ có query', 'https://www.google.com?q=x'),
  ('/mapsx', 'https://www.google.com/mapsx'),
  ('chuyển hướng /url', 'https://www.google.com/url?q=https://evil.com'),
  ('/search', 'https://www.google.com/search?q=maps'),
  ('maps.google.com/url', 'https://maps.google.com/url?q=https://evil.com'),
  ('maps.google.com/mapsfoo', 'https://maps.google.com/mapsfoo'),
  ('maps.app.goo.gl không mã', 'https://maps.app.goo.gl/'),
  ('maps.app.goo.gl chỉ query', 'https://maps.app.goo.gl?x=1'),
  ('maps.app.goo.gl hai đoạn', 'https://maps.app.goo.gl/a/b'),
  ('maps.app.goo.gl gạch chéo cuối', 'https://maps.app.goo.gl/abc/'),
  ('mã có dấu chấm', 'https://maps.app.goo.gl/a.b'),
  ('goo.gl ngoài /maps', 'https://goo.gl/abc'),
  ('goo.gl/maps không mã', 'https://goo.gl/maps/'),
  ('goo.gl/maps hai đoạn', 'https://goo.gl/maps/a/b'),
  ('chỉ đường', 'https://www.google.com/maps/dir/16,107/Hue'),
  ('chỉ đường không gạch cuối', 'https://www.google.com/maps/dir'),
  ('chỉ đường trên maps.google.com', 'https://maps.google.com/maps/dir/?api=1&destination=x'),
  ('đoạn ..', 'https://www.google.com/maps/../url?q=https://evil.com'),
  ('đoạn .. ở cuối', 'https://www.google.com/maps/..'),
  ('đoạn .', 'https://www.google.com/maps/./x'),
  ('%2e%2e', 'https://www.google.com/maps/%2e%2e/url'),
  ('%2E%2e', 'https://www.google.com/maps/%2E%2e/url'),
  ('.%2e', 'https://www.google.com/maps/.%2e/url'),
  ('%2e', 'https://www.google.com/maps/%2e/url'),
  ('gạch chéo ngược', 'https://www.google.com/maps\..\url'),
  ('gạch chéo ngược sau host', 'https://www.google.com\@evil.com/maps'),
  ('dấu thăng', 'https://www.google.com/maps#x'),
  ('dấu cách', 'https://www.google.com/maps/a b'),
  ('tab', 'https://www.google.com/maps/a' || chr(9) || 'b'),
  ('xuống dòng', 'https://www.google.com/maps/.' || chr(10) || './url'),
  ('xuống dòng ở cuối', 'https://www.google.com/maps' || chr(10)),
  ('ký tự điều khiển U+0001', 'https://www.google.com/maps/' || chr(1)),
  ('DEL', 'https://www.google.com/maps/' || chr(127)),
  ('NEL U+0085', 'https://www.google.com/maps/' || chr(133)),
  ('điều khiển C1 U+009F', 'https://www.google.com/maps/' || chr(159)),
  ('NBSP', 'https://www.google.com/maps/' || chr(160)),
  ('ký tự rộng bằng không', 'https://www.google.com/maps/' || chr(8203)),
  ('dấu cách U+3000', 'https://www.google.com/maps/' || chr(12288)),
  ('1001 ký tự', rpad('https://www.google.com/maps/place/', 1001, 'a'))
) as u(label, url);

-- ===========================================================================
-- Ràng buộc bảng chặn dữ liệu sai kể cả khi ghi thẳng
-- ===========================================================================
do $$
begin
  insert into places.lists (id, title) values (pg_temp.pid(900), 'Ràng buộc');
  insert into places.tokens (hash, list_id, kind) values (sha256('rb-edit'::bytea), pg_temp.pid(900), 'edit');
  insert into places.places (list_id, id, name, city, status) values (pg_temp.pid(900), pg_temp.pid(1), 'Q', 'H', 'eaten');
end;
$$;

select is(
  pg_temp.err(format('update places.places set %s where list_id = pg_temp.pid(900)', c.change)) ->> 'state',
  '23514',
  'check: ' || c.label
)
from (values
  ('tên rỗng', $q$name = ''$q$),
  ('tên 81 ký tự', $q$name = repeat('a', 81)$q$),
  ('thành phố 61 ký tự', $q$city = repeat('a', 61)$q$),
  ('status lạ', $q$status = 'done'$q$),
  ('rating 0', $q$rating = 0$q$),
  ('rating 6', $q$rating = 6$q$),
  ('dish 201', $q$dish = repeat('a', 201)$q$),
  ('price_band lạ', $q$price_band = 'x'$q$),
  ('meal_times lặp', $q$meal_times = array['noon', 'noon']$q$),
  ('meal_times lạ', $q$meal_times = array['brunch']$q$),
  ('meal_times có null', $q$meal_times = array[null]::text[]$q$),
  ('11 nhãn', $q$tags = array['1','2','3','4','5','6','7','8','9','10','11']$q$),
  ('nhãn trùng khác hoa thường', $q$tags = array['Ốc', 'ốc']$q$),
  ('nhãn rỗng', $q$tags = array['']$q$),
  ('address 201', $q$address = repeat('a', 201)$q$),
  ('maps_url sai', $q$maps_url = 'https://evil.com/maps'$q$),
  ('chỉ có lat', $q$lat = 1$q$),
  ('lat 91', $q$lat = 91, lng = 0$q$),
  ('lng 181', $q$lat = 0, lng = 181$q$),
  ('lat NaN', $q$lat = 'NaN', lng = 0$q$),
  ('visited_month tháng 13', $q$visited_month = '2026-13'$q$),
  ('visited_month năm 2101', $q$visited_month = '2101-01'$q$),
  ('note 1001', $q$note = repeat('a', 1001)$q$),
  ('version 0', $q$version = 0$q$)
) as c(label, change);
select is(
  pg_temp.err($$insert into places.tokens (hash, kind) values ('\x01'::bytea, 'edit')$$) ->> 'state',
  '23514',
  'check: hash không phải 32 byte'
);
select is(
  pg_temp.err($$insert into places.tokens (hash, kind) values (sha256('k'::bytea), 'admin')$$) ->> 'state',
  '23514',
  'check: kind lạ'
);
select is(
  pg_temp.err($$insert into places.tokens (hash, list_id, kind) values (sha256('rb-edit-2'::bytea), pg_temp.pid(900), 'edit')$$) ->> 'state',
  '23505',
  'chỉ mục: một danh sách không có hai token sửa sống'
);
select is(
  pg_temp.err($$insert into places.places (list_id, id, name, city, status) values (pg_temp.pid(900), pg_temp.pid(1), 'Q', 'H', 'eaten')$$) ->> 'state',
  '23505',
  'khóa chính (danh sách, id): không trùng trong một danh sách'
);
select is(
  pg_temp.err($$insert into places.settings (key, value) values ('max_lists', 1)$$) ->> 'state',
  '23514',
  'check: settings chỉ nhận ba khóa'
);
select is(
  pg_temp.err($$insert into places.settings (key, value) values ('max_places_total', -1)$$) ->> 'state',
  '23514',
  'check: settings không âm'
);
delete from places.lists where id = pg_temp.pid(900);

-- ===========================================================================
-- Link Maps qua API
-- ===========================================================================
do $$
begin
  perform pg_temp.setup(1000000, 1000000);
end;
$$;
set local role authenticated;
do $$
begin
  perform public.pl_create_list('Một', pg_temp.t(1));
  perform public.pl_create_list('Hai', pg_temp.t(2));
  perform pg_temp.save(1, 1, jsonb_build_object('maps_url', U&' https://maps.app.goo.gl/AbC\00A0'));
end;
$$;
select is(
  public.pl_get_list(pg_temp.t(1)) #>> '{places,0,maps_url}',
  'https://maps.app.goo.gl/AbC',
  'link hợp lệ (cắt ký tự trắng hai đầu) được lưu'
);
select pg_temp.invalid(
  $$select pg_temp.save(1, 2, '{"maps_url": "https://www.google.com/maps/dir/a/b"}')$$,
  'maps_url', 'format',
  'pl_save_place: link chỉ đường thì maps_url format'
);
select pg_temp.invalid(
  $$select pg_temp.save(1, 2, '{"maps_url": "Quán ngon https://maps.app.goo.gl/AbC"}')$$,
  'maps_url', 'format',
  'pl_save_place: cả đoạn chia sẻ (chưa tách link) thì format'
);
reset role;

-- ===========================================================================
-- Chuỗi rất dài: không chạy chuẩn hóa NFC (bậc hai với dãy dấu tổ hợp, statement_timeout không ngắt được)
-- ===========================================================================
select is(
  (select provolatile::text from pg_proc where oid = 'places.clean(text)'::regprocedure),
  'i',
  'places.clean vẫn immutable'
);
select is(
  places.clean(repeat(U&'e\0301', 2000)),
  repeat(U&'\00E9', 2000),
  'clean: đúng 4000 ký tự vẫn chuẩn hóa NFC'
);
select is(
  places.clean(repeat(U&'e\0301', 2000) || ' '),
  repeat(U&'e\0301', 2000) || ' ',
  'clean: 4001 ký tự thì trả nguyên, không chuẩn hóa, không cắt'
);
-- Dấu lớp 230 đứng trước dấu lớp 220 là trường hợp xấu nhất của bước sắp dấu: không có ngưỡng thì mất nhiều giây.
select performs_ok(
  $$select places.clean('a' || repeat(U&'\0301', 16000) || repeat(U&'\0316', 16000))$$,
  1000,
  'clean: 32 000 dấu tổ hợp sai thứ tự được trả lại ngay'
);

set local role authenticated;
-- Ngưỡng không được chạm tới giá trị hợp lệ: U+1F82 tách thành 4 ký tự (nhiều nhất của Unicode), note dài nhất 1000.
do $$
begin
  perform pg_temp.save(1, 10, jsonb_build_object('note', normalize(repeat(U&'\1F82', 1000), nfd)));
end;
$$;
select is(
  (select array[char_length(normalize(repeat(U&'\1F82', 1000), nfd))::text, p.value ->> 'note']
     from jsonb_array_elements(public.pl_get_list(pg_temp.t(1)) -> 'places') as p(value)
    where p.value ->> 'id' = pg_temp.pid(10)::text),
  array['4000', repeat(U&'\1F82', 1000)],
  'note 1000 ký tự gửi dạng NFD (4000 ký tự) vẫn được nhận và lưu dạng NFC'
);

-- Quá ngưỡng thì mọi đường vào vẫn trả lỗi bình thường. 4001 ký tự: 'a' và 2000 cặp dấu.
create function pg_temp.marks() returns text
language sql
immutable
as $$
  select 'a' || repeat(U&'\0301', 2000) || repeat(U&'\0316', 2000);
$$;

select pg_temp.invalid($$select public.pl_create_list(pg_temp.marks(), pg_temp.t(300))$$, 'title', 'too_long', 'quá ngưỡng: pl_create_list');
select pg_temp.invalid($$select public.pl_rename_list(pg_temp.t(1), pg_temp.marks())$$, 'title', 'too_long', 'quá ngưỡng: pl_rename_list');
select pg_temp.invalid(
  format('select pg_temp.save(1, 11, jsonb_build_object(%L, %s))', c.field, c.value),
  c.field, c.reason, 'quá ngưỡng: pl_save_place ' || c.field
)
from (values
  ('name', 'pg_temp.marks()', 'too_long'),
  ('city', 'pg_temp.marks()', 'too_long'),
  ('status', 'pg_temp.marks()', 'format'),
  ('dish', 'pg_temp.marks()', 'too_long'),
  ('price_band', 'pg_temp.marks()', 'format'),
  ('meal_times', 'jsonb_build_array(pg_temp.marks())', 'format'),
  ('tags', 'jsonb_build_array(pg_temp.marks())', 'too_long'),
  ('address', 'pg_temp.marks()', 'too_long'),
  ('maps_url', 'pg_temp.marks()', 'too_long'),
  ('visited_month', 'pg_temp.marks()', 'format'),
  ('note', 'pg_temp.marks()', 'too_long')
) as c(field, value, reason);
reset role;

-- ===========================================================================
-- 500 quán một danh sách
-- ===========================================================================
do $$
begin
  delete from places.places;
  insert into places.places (list_id, id, name, city, status)
  select t.list_id, pg_temp.pid(g), 'Quán ' || g, 'Huế', 'eaten'
    from places.tokens t
   cross join generate_series(1, 499) as g
   where t.hash = sha256(convert_to(pg_temp.t(1), 'UTF8'));
end;
$$;
set local role authenticated;
select lives_ok($$select pg_temp.save(1, 500)$$, 'quán thứ 500 của danh sách được');
select is(pg_temp.list_places(1), 500::bigint, 'danh sách có đúng 500 quán');
select pg_temp.over($$select pg_temp.save(1, 501)$$, 'places', 'quán thứ 501: PL_LIMIT places');
select is(pg_temp.list_places(1), 500::bigint, 'không thêm quán khi đã đầy');
select lives_ok($$select pg_temp.save(1, 500)$$, 'đã đầy: gửi lại lần tạo quán thứ 500 vẫn thành công');
select lives_ok($$select pg_temp.save(1, 500, '{"name": "Sửa khi đầy"}', 1)$$, 'đã đầy: vẫn sửa được');
select lives_ok($$select pg_temp.save(2, 501)$$, 'danh sách khác vẫn thêm được');
do $$
begin
  perform public.pl_delete_place(pg_temp.t(1), pg_temp.pid(1));
end;
$$;
select lives_ok($$select pg_temp.save(1, 501)$$, 'xóa một quán thì thêm lại được');

-- ===========================================================================
-- Trần toàn hệ thống
-- ===========================================================================
do $$
begin
  perform pg_temp.set_max_total(pg_temp.total()::integer + 1);
end;
$$;
select lives_ok($$select pg_temp.save(2, 502)$$, 'max_places_total: còn một chỗ thì thêm được');
select pg_temp.over($$select pg_temp.save(2, 503)$$, 'total', 'hết chỗ toàn hệ thống: PL_LIMIT total');
select lives_ok($$select pg_temp.save(2, 502)$$, 'hết chỗ: gửi lại lần tạo vẫn thành công');
select lives_ok($$select pg_temp.save(2, 502, '{"name": "Sửa khi hết chỗ"}', 1)$$, 'hết chỗ: vẫn sửa được');
select pg_temp.over($$select pg_temp.save(1, 503)$$, 'places', 'danh sách đã đầy được báo places trước total');
do $$
begin
  perform public.pl_create_list('Sẽ xóa', pg_temp.t(3));
  perform public.pl_delete_list(pg_temp.t(2));
end;
$$;
select pg_temp.over($$select pg_temp.save(3, 1)$$, 'total', 'quán của danh sách đã xóa mềm vẫn tính vào trần (vẫn chiếm chỗ)');
do $$
begin
  perform pg_temp.set_max_total(0);
end;
$$;
select pg_temp.over($$select pg_temp.save(3, 1)$$, 'total', 'max_places_total = 0: chặn hẳn việc thêm quán');

-- Mặc định 20000 khi không có dòng cấu hình
reset role;
do $$
begin
  perform pg_temp.set_max_total(null);
  -- Lấp tới 19999 quán bằng các danh sách đệm, mỗi danh sách tối đa 500.
  insert into places.lists (id, title) select pg_temp.pid(1000 + g), 'Đệm ' || g from generate_series(1, 40) as g;
  insert into places.places (list_id, id, name, city, status)
  select pg_temp.pid(1000 + l), pg_temp.pid(p), 'Q', 'H', 'eaten'
    from generate_series(1, 40) as l
   cross join generate_series(1, 500) as p
   limit 19999 - pg_temp.total();
end;
$$;
set local role authenticated;
select is(pg_temp.total(), 19999::bigint, 'đã lấp tới 19999 quán toàn hệ thống');
select lives_ok($$select pg_temp.save(3, 1)$$, 'mặc định: quán thứ 20000 được');
select pg_temp.over($$select pg_temp.save(3, 2)$$, 'total', 'mặc định: quán thứ 20001 bị PL_LIMIT total');

-- ===========================================================================
-- Giới hạn tạo danh sách: mặc định 5 mỗi client, 100 toàn hệ thống, cửa sổ 10 phút
-- ===========================================================================
reset role;
do $$
begin
  perform pg_temp.setup(null, null);
end;
$$;
set local role authenticated;
do $$
begin
  perform pg_temp.ip('203.0.113.1');
end;
$$;

select lives_ok(
  format('select public.pl_create_list(%L, pg_temp.t(%s))', 'A ' || g, 100 + g),
  'client A tạo danh sách lần thứ ' || g || ' trong 10 phút được'
)
from generate_series(1, 5) g;
select pg_temp.limited($$select public.pl_create_list('A 6', pg_temp.t(106))$$, 'client A lần thứ 6: PL_RATE_LIMITED (PT429, không details)');
select pg_temp.limited($$select public.pl_create_list('  ', pg_temp.t(106))$$, 'giới hạn được xét trước tên');
select pg_temp.invalid($$select public.pl_create_list('A', 'short')$$, 'token', 'format', 'định dạng token được xét trước giới hạn');
select pg_temp.invalid(
  format('select public.pl_create_list(%L, %L)', 'A', public.pl_get_list(pg_temp.t(101)) #>> '{list,view_token}'),
  'token', 'id_taken',
  'id_taken được xét trước giới hạn'
);
select lives_ok($$select public.pl_create_list('A gửi lại', pg_temp.t(101))$$, 'khi hết chỗ: gửi lại vẫn thành công');
select is(pg_temp.log_n('203.0.113.1'), 5::bigint, 'client A có đúng 5 dòng nhật ký');
select lives_ok($$select public.bs_create_group('Chia tiền vẫn tạo được', array['An'])$$, 'giới hạn của Quán ăn đếm riêng, không chặn Chia tiền');

do $$
begin
  perform pg_temp.ip('203.0.113.2');
end;
$$;
select lives_ok($$select public.pl_create_list('B', pg_temp.t(110))$$, 'client B vẫn tạo được khi A đã hết chỗ');

do $$
begin
  perform pg_temp.ip('203.0.113.3');
end;
$$;
select lives_ok(format('select public.pl_create_list(%L, pg_temp.t(%s))', 'C ' || g, 120 + g), 'client C lần thứ ' || g)
from generate_series(1, 4) g;
select pg_temp.invalid($$select public.pl_create_list(' ', pg_temp.t(125))$$, 'title', 'required', 'client C: lần lỗi vì dữ liệu');
select is(pg_temp.log_n('203.0.113.3'), 4::bigint, 'lần bị từ chối vì dữ liệu không chiếm chỗ');
select lives_ok($$select public.pl_create_list('C 5', pg_temp.t(125))$$, 'client C vẫn còn lần thứ 5');
select pg_temp.limited($$select public.pl_create_list('C 6', pg_temp.t(126))$$, 'client C lần thứ 6 bị chặn');

-- Toàn hệ thống và cửa sổ trượt
reset role;
do $$
begin
  perform pg_temp.setup(null, null);
  perform pg_temp.fill_others(99);
end;
$$;
set local role authenticated;
do $$
begin
  perform pg_temp.ip('203.0.113.31');
end;
$$;
select lives_ok($$select public.pl_create_list('Thứ 100', pg_temp.t(130))$$, 'toàn hệ thống mặc định 100: lần thứ 100 được');
do $$
begin
  perform pg_temp.ip('203.0.113.32');
end;
$$;
select pg_temp.limited($$select public.pl_create_list('Thứ 101', pg_temp.t(131))$$, 'lần thứ 101 bị chặn dù client này chưa tạo lần nào');
reset role;
do $$
begin
  perform pg_temp.age_log(interval '11 minutes');
end;
$$;
set local role authenticated;
select lives_ok($$select public.pl_create_list('Sau cửa sổ', pg_temp.t(131))$$, 'hết cửa sổ 10 phút: tạo lại được');
select is(pg_temp.log_n(), 1::bigint, 'dòng nhật ký ngoài cửa sổ bị dọn');

reset role;
do $$
begin
  perform pg_temp.setup(null, null);
  perform pg_temp.fill_client('203.0.113.40', 5, interval '9 minutes 59 seconds');
end;
$$;
set local role authenticated;
do $$
begin
  perform pg_temp.ip('203.0.113.40');
end;
$$;
select pg_temp.limited($$select public.pl_create_list('9:59', pg_temp.t(140))$$, 'dòng 9 phút 59 giây trước còn trong cửa sổ');
reset role;
do $$
begin
  perform pg_temp.age_log(interval '1 second');
end;
$$;
set local role authenticated;
select lives_ok($$select public.pl_create_list('10:00', pg_temp.t(140))$$, 'dòng đúng 10 phút trước đã ra khỏi cửa sổ');

-- Ghi đè bằng places.settings
reset role;
do $$
begin
  perform pg_temp.setup(2, null);
end;
$$;
set local role authenticated;
select lives_ok(format('select public.pl_create_list(%L, pg_temp.t(%s))', 'S ' || g, 150 + g), 'create_limit_client = 2: lần ' || g)
from generate_series(1, 2) g;
select pg_temp.limited($$select public.pl_create_list('S 3', pg_temp.t(153))$$, 'create_limit_client = 2: lần 3 bị chặn');
reset role;
do $$
begin
  perform pg_temp.setup(0, null);
end;
$$;
set local role authenticated;
select pg_temp.limited($$select public.pl_create_list('Khóa', pg_temp.t(154))$$, 'create_limit_client = 0: chặn hẳn');
reset role;
do $$
begin
  perform pg_temp.setup(null, 0);
end;
$$;
set local role authenticated;
select pg_temp.limited($$select public.pl_create_list('Khóa hết', pg_temp.t(154))$$, 'create_limit_global = 0: chặn hẳn');

-- Khóa client lấy từ header nào
reset role;
do $$
begin
  perform pg_temp.setup(1000000, 1000000);
end;
$$;
set local role authenticated;
create function pg_temp.key_used(p_headers text, p_n integer) returns text
language plpgsql
as $$
begin
  perform pg_temp.hdr(p_headers);
  perform public.pl_create_list('Header', pg_temp.t(p_n));
  return pg_temp.last_client();
end;
$$;
select is(pg_temp.key_used(c.headers, c.n), c.expected, 'client_key: ' || c.label)
from (values
  (201, 'cf-connecting-ip thắng', '{"x-real-ip": "192.0.2.3", "x-forwarded-for": "198.51.100.2", "cf-connecting-ip": "203.0.113.11"}', pg_temp.key('203.0.113.11')),
  (202, 'x-forwarded-for lấy địa chỉ đầu', '{"x-forwarded-for": " 198.51.100.7 , 70.41.3.18"}', pg_temp.key('198.51.100.7')),
  (203, 'x-real-ip khi hai header kia trắng', '{"cf-connecting-ip": " ", "x-forwarded-for": "", "x-real-ip": "192.0.2.6"}', pg_temp.key('192.0.2.6')),
  (204, 'tên header viết hoa, IPv6 viết hoa', '{"CF-Connecting-IP": "2001:DB8::AB"}', pg_temp.key('2001:db8::ab')),
  (205, 'không có header IP', '{"user-agent": "curl/8"}', 'unknown'),
  (206, 'GUC rỗng', '', 'unknown'),
  (207, 'GUC không phải JSON', 'khong-phai-json', 'unknown'),
  (208, 'GUC không phải object', '["203.0.113.14"]', 'unknown'),
  (209, 'chỉ xét 100 ký tự đầu (IP thật ngắn hơn nhiều)', jsonb_build_object('x-forwarded-for', repeat('a', 150))::text, pg_temp.key(repeat('a', 100)))
) as c(n, label, headers, expected);

select * from finish();
rollback;
