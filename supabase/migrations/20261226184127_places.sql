-- Module Quán ăn (places): schema, bảng, hàm nội bộ và 10 hàm API `public.pl_*`.
-- Hợp đồng: docs/contracts/places-api.md (các "mục" nhắc bên dưới là mục của hợp đồng này).
--
-- Bảng và hàm nội bộ nằm trong schema `places`, không lộ qua API: anon và authenticated không có USAGE,
-- RLS bật và không có policy nào. Client chỉ đi qua các hàm `public.pl_*` (security definer). Module
-- không gọi hàm nào của schema bill_split, để hai module đổi độc lập với nhau.

create schema places;
comment on schema places is
  'Module Quán ăn: bảng và hàm nội bộ. Không lộ qua API, anon và authenticated không có USAGE.';

revoke all on schema places from public, anon, authenticated;

-- ===========================================================================
-- Luật dùng chung cho ràng buộc bảng và cho việc kiểm dữ liệu (tạo trước bảng vì bảng gọi tới)
-- ===========================================================================

-- Link Google Maps hợp lệ (mục 6). Client áp cùng luật này, sửa ở đây thì sửa cả bên đó.
create function places.is_maps_url(p_url text)
returns boolean
language plpgsql
immutable
security definer
set search_path = ''
as $$
declare
  v_match text[];
  v_host  text;
  v_path  text;
begin
  if p_url is null or char_length(p_url) > 1000 then
    return false;
  end if;
  -- Không ký tự trắng (cùng định nghĩa với places.clean), không ký tự điều khiển, không "\" và "#".
  -- Trình duyệt bỏ tab và xuống dòng, coi "\" là "/", nên để lọt thì href mở ra khác chuỗi đã kiểm.
  if p_url ~ '[\u0001-\u0020\u007f-\u00a0\u1680\u2000-\u200d\u2028\u2029\u202f\u205f\u2060\u3000\ufeff\\#]' then
    return false;
  end if;

  -- Ngay sau host phải là "/" hoặc "?": nhờ vậy không có userinfo, cổng hay host nối dài.
  v_match := regexp_match(
    p_url,
    '^https://(maps\.app\.goo\.gl|goo\.gl|maps\.google\.com|maps\.google\.com\.vn|www\.google\.com|google\.com|www\.google\.com\.vn|google\.com\.vn)([/?].*)$'
  );
  if v_match is null then
    return false;
  end if;
  v_host := v_match[1];
  v_path := split_part(v_match[2], '?', 1);
  if v_path = '' then
    v_path := '/';
  end if;

  -- Trình duyệt rút gọn đoạn "." và ".." (kể cả viết %2e) thành một đường dẫn khác với cái đã kiểm.
  if exists (select 1 from unnest(string_to_array(v_path, '/')) as s(segment) where s.segment ~* '^(\.|%2e){1,2}$') then
    return false;
  end if;
  -- Link chỉ đường lộ điểm xuất phát của người chép link.
  if starts_with(v_path, '/maps/dir') then
    return false;
  end if;

  return case
    when v_host = 'maps.app.goo.gl' then v_path ~ '^/[A-Za-z0-9_-]+$'
    when v_host = 'goo.gl' then v_path ~ '^/maps/[A-Za-z0-9_-]+$'
    when v_host in ('maps.google.com', 'maps.google.com.vn') then
      v_path in ('/', '/maps') or starts_with(v_path, '/maps/')
    else v_path = '/maps' or starts_with(v_path, '/maps/')
  end;
end;
$$;

-- Tập con không lặp của năm buổi.
create function places.valid_meal_times(p_items text[])
returns boolean
language sql
immutable
security definer
set search_path = ''
as $$
  select p_items <@ array['morning', 'noon', 'afternoon', 'evening', 'late']
     and cardinality(p_items) = (select count(distinct u.item) from unnest(p_items) as u(item));
$$;

-- Tối đa 10 nhãn, mỗi nhãn 1 tới 30 ký tự, không trùng khi không phân biệt hoa thường.
create function places.valid_tags(p_items text[])
returns boolean
language sql
immutable
security definer
set search_path = ''
as $$
  select cardinality(p_items) <= 10
     and not exists (select 1 from unnest(p_items) as u(tag) where u.tag is null or char_length(u.tag) not between 1 and 30)
     and cardinality(p_items) = (select count(distinct lower(u.tag)) from unnest(p_items) as u(tag));
$$;

-- ===========================================================================
-- Bảng (mục 3)
-- ===========================================================================
create table places.lists (
  id              uuid        primary key default gen_random_uuid(),
  title           text        not null,
  -- Số lần đổi link xem, là một đầu vào khi tính token xem (mục 1).
  view_version    integer     not null default 1,
  -- Mã của lần đổi link xem gần nhất, để nhận ra lần gửi lại.
  last_rotate_op  uuid,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- Khác null nghĩa là đã xóa mềm.
  deleted_at      timestamptz,
  constraint lists_title_length check (char_length(title) between 1 and 80),
  constraint lists_view_version_positive check (view_version >= 1)
);

-- Sổ token: mọi hash từng cấp, sửa lẫn xem, ở lại đây mãi mãi. Nhờ vậy một token đã từng tồn tại không
-- bao giờ được cấp lại: người cầm link xem không đăng ký được chính nó làm link sửa của danh sách khác,
-- và link đã đổi không "sống lại" được. Database chỉ lưu sha256, không lưu token gốc.
create table places.tokens (
  hash        bytea       primary key,
  -- Xóa cứng danh sách thì cột này thành null nhưng hash vẫn giữ chỗ.
  list_id     uuid        references places.lists (id) on delete set null,
  kind        text        not null,
  -- Null là còn sống.
  retired_at  timestamptz,
  created_at  timestamptz not null default now(),
  constraint tokens_hash_sha256 check (octet_length(hash) = 32),
  constraint tokens_kind_known check (kind in ('edit', 'view'))
);

-- Mỗi danh sách tối đa một token sửa sống và một token xem sống.
create unique index tokens_live_key on places.tokens (list_id, kind) where retired_at is null;
create index tokens_list_id_idx on places.tokens (list_id);

create table places.places (
  list_id        uuid             not null references places.lists (id) on delete cascade,
  -- Client sinh. Khóa chính kép nên danh sách này không bao giờ đụng được quán của danh sách khác.
  id             uuid             not null,
  version        integer          not null default 1,
  name           text             not null,
  city           text             not null,
  status         text             not null,
  rating         smallint,
  dish           text,
  price_band     text,
  meal_times     text[]           not null default '{}',
  tags           text[]           not null default '{}',
  address        text,
  maps_url       text,
  lat            double precision,
  lng            double precision,
  visited_month  text,
  note           text,
  hidden         boolean          not null default false,
  -- Chủ đã xác nhận thẻ Google Maps đúng quán. Đổi tên, địa chỉ hay thành phố thì tắt.
  map_card_ok    boolean          not null default false,
  created_at     timestamptz      not null default now(),
  updated_at     timestamptz      not null default now(),
  primary key (list_id, id),
  constraint places_version_positive check (version >= 1),
  constraint places_name_length check (char_length(name) between 1 and 80),
  constraint places_city_length check (char_length(city) between 1 and 60),
  constraint places_status_known check (status in ('eaten', 'want')),
  constraint places_rating_range check (rating between 1 and 5),
  constraint places_dish_length check (char_length(dish) between 1 and 200),
  constraint places_price_band_known check (price_band in ('u30', '30_60', '60_120', '120_250', 'o250')),
  constraint places_meal_times_valid check (places.valid_meal_times(meal_times)),
  constraint places_tags_valid check (places.valid_tags(tags)),
  constraint places_address_length check (char_length(address) between 1 and 200),
  constraint places_maps_url_valid check (maps_url is null or places.is_maps_url(maps_url)),
  constraint places_location_pair check ((lat is null) = (lng is null)),
  constraint places_lat_range check (lat between -90 and 90),
  constraint places_lng_range check (lng between -180 and 180),
  constraint places_visited_month_format check (visited_month ~ '^(20[0-9]{2}|2100)-(0[1-9]|1[0-2])$'),
  constraint places_note_length check (char_length(note) between 1 and 1000)
);

-- Ghi đè các giới hạn, để trống là dùng mặc định trong code.
create table places.settings (
  key    text    primary key,
  value  integer not null,
  constraint settings_key_known check (key in ('create_limit_client', 'create_limit_global', 'max_places_total')),
  -- 0 là hợp lệ: chặn hẳn việc thêm mới (công tắc khẩn).
  constraint settings_value_nonnegative check (value >= 0)
);

-- Nhật ký cửa sổ trượt của pl_create_list, chỉ giữ cửa sổ hiện tại.
create table places.create_log (
  id           bigint      generated always as identity primary key,
  -- sha256 (hex) của IP client, hoặc đúng chữ 'unknown' khi request không có header IP nào.
  client_hash  text        not null,
  created_at   timestamptz not null default now()
);

create index create_log_created_at_idx on places.create_log (created_at);

-- RLS bật và không có policy, làm lớp chặn dự phòng. Hàm security definer chạy bằng quyền chủ sở hữu
-- nên vẫn đọc ghi được.
alter table places.lists      enable row level security;
alter table places.tokens     enable row level security;
alter table places.places     enable row level security;
alter table places.settings   enable row level security;
alter table places.create_log enable row level security;

-- ===========================================================================
-- Lỗi (mục 5)
-- ===========================================================================
-- Hàm đọc (pl_get_list, pl_get_lists) khai báo stable nên mọi hàm chúng gọi cũng phải stable hoặc
-- immutable, kể cả các hàm raise lỗi.

-- PostgREST đổi SQLSTATE 'PTxyz' thành HTTP status xyz, body { code, message: <mã lỗi>, details }.
create function places.fail(p_status integer, p_code text, p_detail jsonb default null)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  raise exception using
    errcode = 'PT' || p_status,
    message = p_code,
    detail = coalesce(p_detail::text, '');
end;
$$;

create function places.invalid(p_field text, p_reason text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform places.fail(422, 'PL_INVALID', jsonb_build_object('field', p_field, 'reason', p_reason));
end;
$$;

-- p_limit là 'places' (một danh sách) hoặc 'total' (toàn hệ thống).
create function places.over_limit(p_limit text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform places.fail(422, 'PL_LIMIT', jsonb_build_object('limit', p_limit));
end;
$$;

-- p_entity là 'place' hoặc 'list'.
create function places.version_conflict(p_entity text, p_current_version integer)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform places.fail(409, 'PL_CONFLICT', jsonb_build_object('entity', p_entity, 'current_version', p_current_version));
end;
$$;

create function places.place_missing()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform places.fail(404, 'PL_NOT_FOUND', jsonb_build_object('entity', 'place'));
end;
$$;

-- ===========================================================================
-- Chuỗi và đọc p_data
-- ===========================================================================

-- Chuẩn hóa NFC rồi cắt ký tự trắng hai đầu, rỗng thì null. "Trắng" viết tường minh theo mã ký tự (không
-- dùng \s vì phụ thuộc locale): khoảng trắng ASCII, Unicode White_Space và ký tự rộng bằng không, đúng
-- định nghĩa ở mục 3 của hợp đồng Chia tiền.
create function places.clean(p_text text)
returns text
language sql
immutable
security definer
set search_path = ''
as $$
  select nullif(
    regexp_replace(
      regexp_replace(
        normalize(p_text, nfc),
        '^[\u0009-\u000d\u0020\u0085\u00a0\u1680\u2000-\u200d\u2028\u2029\u202f\u205f\u2060\u3000\ufeff]+',
        ''
      ),
      '[\u0009-\u000d\u0020\u0085\u00a0\u1680\u2000-\u200d\u2028\u2029\u202f\u205f\u2060\u3000\ufeff]+$',
      ''
    ),
    ''
  );
$$;

-- Trường bắt buộc: trả chuỗi đã chuẩn hóa.
create function places.req_text(p_value text, p_field text, p_max integer)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_text text := places.clean(p_value);
begin
  if v_text is null then
    perform places.invalid(p_field, 'required');
  end if;
  if char_length(v_text) > p_max then
    perform places.invalid(p_field, 'too_long');
  end if;
  return v_text;
end;
$$;

-- Trường tùy chọn: rỗng thì null.
create function places.opt_text(p_value text, p_field text, p_max integer)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_text text := places.clean(p_value);
begin
  if char_length(v_text) > p_max then
    perform places.invalid(p_field, 'too_long');
  end if;
  return v_text;
end;
$$;

-- Ba hàm đọc một khóa của p_data: thiếu khóa hoặc JSON null thì "không có giá trị", sai kiểu thì format.
create function places.json_text(p_data jsonb, p_key text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if coalesce(jsonb_typeof(p_data -> p_key), 'null') not in ('null', 'string') then
    perform places.invalid(p_key, 'format');
  end if;
  return p_data ->> p_key;
end;
$$;

create function places.json_number(p_data jsonb, p_key text)
returns numeric
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if coalesce(jsonb_typeof(p_data -> p_key), 'null') not in ('null', 'number') then
    perform places.invalid(p_key, 'format');
  end if;
  return (p_data ->> p_key)::numeric;
end;
$$;

-- Mảng chuỗi đã chuẩn hóa, giữ thứ tự. Không có giá trị thì mảng rỗng. Phần tử rỗng thì required.
create function places.json_texts(p_data jsonb, p_key text, p_max_items integer)
returns text[]
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_value jsonb := p_data -> p_key;
  v_item  jsonb;
  v_text  text;
  v_items text[] := '{}';
begin
  if coalesce(jsonb_typeof(v_value), 'null') = 'null' then
    return v_items;
  end if;
  if jsonb_typeof(v_value) <> 'array' then
    perform places.invalid(p_key, 'format');
  end if;
  if jsonb_array_length(v_value) > p_max_items then
    perform places.invalid(p_key, 'too_many');
  end if;

  for v_item in select e.value from jsonb_array_elements(v_value) as e(value) loop
    if jsonb_typeof(v_item) <> 'string' then
      perform places.invalid(p_key, 'format');
    end if;
    v_text := places.clean(v_item #>> '{}');
    if v_text is null then
      perform places.invalid(p_key, 'required');
    end if;
    v_items := v_items || v_text;
  end loop;
  return v_items;
end;
$$;

-- Kiểm và chuẩn hóa p_data của pl_save_place. Trả một dòng places.places chỉ điền các cột nội dung.
-- Thiếu khóa tùy chọn nghĩa là xóa giá trị đó. map_card_ok cố ý không nhận từ đây.
create function places.parse_place(p_data jsonb)
returns places.places
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_place  places.places;
  v_rating numeric;
  v_lat    numeric;
  v_lng    numeric;
begin
  if p_data is null or jsonb_typeof(p_data) = 'null' then
    perform places.invalid('data', 'required');
  end if;
  if jsonb_typeof(p_data) <> 'object' then
    perform places.invalid('data', 'format');
  end if;
  if exists (
    select 1
      from jsonb_object_keys(p_data) as k(key)
     where k.key <> all (array['name', 'city', 'status', 'rating', 'dish', 'price_band', 'meal_times', 'tags',
                               'address', 'maps_url', 'lat', 'lng', 'visited_month', 'note', 'hidden'])
  ) then
    perform places.invalid('data', 'format');
  end if;

  v_place.name := places.req_text(places.json_text(p_data, 'name'), 'name', 80);
  v_place.city := places.req_text(places.json_text(p_data, 'city'), 'city', 60);

  v_place.status := places.clean(places.json_text(p_data, 'status'));
  if v_place.status is null then
    perform places.invalid('status', 'required');
  end if;
  if v_place.status not in ('eaten', 'want') then
    perform places.invalid('status', 'format');
  end if;

  v_rating := places.json_number(p_data, 'rating');
  if v_rating <> trunc(v_rating) then
    perform places.invalid('rating', 'format');
  end if;
  if v_rating < 1 or v_rating > 5 then
    perform places.invalid('rating', 'out_of_range');
  end if;
  v_place.rating := v_rating::smallint;

  v_place.dish := places.opt_text(places.json_text(p_data, 'dish'), 'dish', 200);

  v_place.price_band := places.clean(places.json_text(p_data, 'price_band'));
  if v_place.price_band not in ('u30', '30_60', '60_120', '120_250', 'o250') then
    perform places.invalid('price_band', 'format');
  end if;

  v_place.meal_times := places.json_texts(p_data, 'meal_times', 5);
  if not (v_place.meal_times <@ array['morning', 'noon', 'afternoon', 'evening', 'late']) then
    perform places.invalid('meal_times', 'format');
  end if;
  -- Đã là tập con thì chỉ còn sai được vì lặp.
  if not places.valid_meal_times(v_place.meal_times) then
    perform places.invalid('meal_times', 'duplicate');
  end if;

  v_place.tags := places.json_texts(p_data, 'tags', 10);
  if exists (select 1 from unnest(v_place.tags) as u(tag) where char_length(u.tag) > 30) then
    perform places.invalid('tags', 'too_long');
  end if;
  -- Số lượng và độ dài đã đúng thì chỉ còn sai được vì trùng.
  if not places.valid_tags(v_place.tags) then
    perform places.invalid('tags', 'duplicate');
  end if;

  v_place.address := places.opt_text(places.json_text(p_data, 'address'), 'address', 200);

  v_place.maps_url := places.opt_text(places.json_text(p_data, 'maps_url'), 'maps_url', 1000);
  if v_place.maps_url is not null and not places.is_maps_url(v_place.maps_url) then
    perform places.invalid('maps_url', 'format');
  end if;

  v_lat := places.json_number(p_data, 'lat');
  v_lng := places.json_number(p_data, 'lng');
  if v_lat is null and v_lng is not null then
    perform places.invalid('lat', 'required');
  end if;
  if v_lng is null and v_lat is not null then
    perform places.invalid('lng', 'required');
  end if;
  if v_lat < -90 or v_lat > 90 then
    perform places.invalid('lat', 'out_of_range');
  end if;
  if v_lng < -180 or v_lng > 180 then
    perform places.invalid('lng', 'out_of_range');
  end if;
  -- round: số cực nhỏ như 1e-400 hợp lệ trong JSON nhưng đổi thẳng sang float8 thì lỗi underflow thô.
  v_place.lat := round(v_lat, 15)::double precision;
  v_place.lng := round(v_lng, 15)::double precision;

  v_place.visited_month := places.clean(places.json_text(p_data, 'visited_month'));
  if v_place.visited_month !~ '^[0-9]{4}-[0-9]{2}$' then
    perform places.invalid('visited_month', 'format');
  end if;
  if split_part(v_place.visited_month, '-', 1)::integer not between 2000 and 2100
     or split_part(v_place.visited_month, '-', 2)::integer not between 1 and 12 then
    perform places.invalid('visited_month', 'out_of_range');
  end if;

  v_place.note := places.opt_text(places.json_text(p_data, 'note'), 'note', 1000);

  if coalesce(jsonb_typeof(p_data -> 'hidden'), 'null') not in ('null', 'boolean') then
    perform places.invalid('hidden', 'format');
  end if;
  v_place.hidden := coalesce((p_data ->> 'hidden')::boolean, false);

  return v_place;
end;
$$;

-- ===========================================================================
-- Token (mục 1)
-- ===========================================================================
create function places.hash_token(p_token text)
returns bytea
language sql
immutable
security definer
set search_path = ''
as $$
  select sha256(convert_to(p_token, 'UTF8'));
$$;

-- Token xem tính từ token sửa: chủ luôn lấy lại được mà database không phải lưu nó, và từ token xem
-- không suy ngược ra token sửa.
create function places.view_token(p_edit_token text, p_view_version integer)
returns text
language sql
immutable
security definer
set search_path = ''
as $$
  select substr(
    translate(
      encode(sha256(convert_to('callone:places:view:' || p_view_version || ':' || p_edit_token, 'UTF8')), 'base64'),
      '+/',
      '-_'
    ),
    1,
    24
  );
$$;

-- ===========================================================================
-- Snapshot (mục 4)
-- ===========================================================================

-- Luật lọc của người xem, dùng chung cho snapshot và place_count.
create function places.is_public(p_status text, p_hidden boolean)
returns boolean
language sql
immutable
security definer
set search_path = ''
as $$
  select p_status = 'eaten' and not p_hidden;
$$;

-- p_role khác 'edit' đều được coi là người xem. Hai bộ khóa viết riêng, không dựng bản đầy đủ rồi bỏ
-- bớt, để cột thêm sau này không tự lọt sang người xem. p_token là token người gọi đưa lên, chỉ dùng để
-- tính view_token cho người sửa. Snapshot không chứa token sửa hay hash.
create function places.build_snapshot(p_list_id uuid, p_token text, p_role text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'v', 1,
    'role', p_role,
    'list', (
      select case when p_role = 'edit' then
               jsonb_build_object(
                 'id', l.id,
                 'title', l.title,
                 'view_token', places.view_token(p_token, l.view_version),
                 'view_version', l.view_version,
                 'updated_at', l.updated_at
               )
             else
               jsonb_build_object('id', l.id, 'title', l.title)
             end
        from places.lists l
       where l.id = p_list_id
    ),
    'places', (
      select coalesce(
               jsonb_agg(
                 case when p_role = 'edit' then
                   jsonb_build_object(
                     'id', p.id,
                     'version', p.version,
                     'name', p.name,
                     'city', p.city,
                     'status', p.status,
                     'rating', p.rating,
                     'dish', p.dish,
                     'price_band', p.price_band,
                     'meal_times', p.meal_times,
                     'tags', p.tags,
                     'address', p.address,
                     'maps_url', p.maps_url,
                     'lat', p.lat,
                     'lng', p.lng,
                     'visited_month', p.visited_month,
                     'note', p.note,
                     'hidden', p.hidden,
                     'map_card_ok', p.map_card_ok,
                     'created_at', p.created_at,
                     'updated_at', p.updated_at
                   )
                 else
                   jsonb_build_object(
                     'id', p.id,
                     'name', p.name,
                     'city', p.city,
                     'rating', p.rating,
                     'dish', p.dish,
                     'price_band', p.price_band,
                     'meal_times', p.meal_times,
                     'tags', p.tags,
                     'address', p.address,
                     'maps_url', p.maps_url,
                     'lat', p.lat,
                     'lng', p.lng,
                     'visited_month', p.visited_month,
                     'note', p.note,
                     'map_card_ok', p.map_card_ok
                   )
                 end
                 -- Người sửa: mới đụng tới nằm trên. Người xem: theo id, để thứ tự không lộ lúc sửa.
                 order by case when p_role = 'edit' then p.updated_at end desc, p.id
               ),
               '[]'::jsonb
             )
        from places.places p
       where p.list_id = p_list_id
         and (p_role = 'edit' or places.is_public(p.status, p.hidden))
    )
  );
$$;

-- ===========================================================================
-- Danh sách
-- ===========================================================================

-- Tìm danh sách chưa xóa theo token sửa còn sống và khóa dòng danh sách, để mọi thao tác ghi trên cùng
-- danh sách chạy lần lượt. Không dùng được (sai định dạng, không có, đã nghỉ, đã xóa, hay là token xem)
-- thì null.
create function places.try_lock_list(p_token text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_hash    bytea;
  v_list_id uuid;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{24}$' then
    return null;
  end if;
  v_hash := places.hash_token(p_token);

  select t.list_id
    into v_list_id
    from places.tokens t
   where t.hash = v_hash
     and t.kind = 'edit'
     and t.retired_at is null;
  if v_list_id is null then
    return null;
  end if;

  perform 1 from places.lists l where l.id = v_list_id and l.deleted_at is null for update;
  if not found then
    return null;
  end if;

  -- Token nằm ở bảng khác với dòng bị khóa nên Postgres không tự xét lại nó sau khi chờ khóa: một lần đổi
  -- link vừa commit có thể đã cho token nghỉ. Câu lệnh mới thấy trạng thái đã commit, hỏi lại ở đây thì
  -- một máy còn giữ link cũ không ghi lọt được.
  perform 1 from places.tokens t where t.hash = v_hash and t.retired_at is null;
  if not found then
    return null;
  end if;
  return v_list_id;
end;
$$;

create function places.lock_list(p_token text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_list_id uuid := places.try_lock_list(p_token);
begin
  if v_list_id is null then
    perform places.fail(404, 'PL_LIST_NOT_FOUND');
  end if;
  return v_list_id;
end;
$$;

create function places.touch_list(p_list_id uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update places.lists set updated_at = now() where id = p_list_id;
$$;

-- pl_create_list gửi lại: token đang là token sửa sống thì trả snapshot của danh sách đó. Token đã có
-- trong sổ dưới dạng khác (token xem, đã đổi, đã xóa) thì id_taken. Chưa từng có thì null.
create function places.replay_create(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_list_id uuid;
  v_usable  boolean;
begin
  select t.list_id, t.kind = 'edit' and t.retired_at is null and l.id is not null and l.deleted_at is null
    into v_list_id, v_usable
    from places.tokens t
    left join places.lists l on l.id = t.list_id
   where t.hash = places.hash_token(p_token);
  if not found then
    return null;
  end if;

  if not v_usable then
    perform places.invalid('token', 'id_taken');
  end if;
  return places.build_snapshot(v_list_id, p_token, 'edit');
end;
$$;

-- ===========================================================================
-- Giới hạn tốc độ tạo danh sách (như bs_create_group, đếm riêng)
-- ===========================================================================

-- sha256 (hex) của IP client, lấy từ header mà PostgREST đặt vào GUC request.headers. cf-connecting-ip đi
-- trước vì Cloudflare luôn ghi đè nó nên client không giả được. Không có header nào dùng được thì
-- 'unknown', một bucket chung.
create function places.client_key()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_raw     text := nullif(current_setting('request.headers', true), '');
  v_headers jsonb;
  v_ip      text;
begin
  if v_raw is not null then
    -- PostgREST luôn ghi JSON hợp lệ. Bắt lỗi chỉ để một giá trị lạ không làm hỏng việc tạo danh sách.
    begin
      v_headers := v_raw::jsonb;
    exception when others then
      v_headers := null;
    end;
  end if;

  if jsonb_typeof(v_headers) = 'object' then
    select places.clean(split_part(h.value, ',', 1))
      into v_ip
      from jsonb_each_text(v_headers) as h(key, value)
     where lower(h.key) in ('cf-connecting-ip', 'x-forwarded-for', 'x-real-ip')
       and places.clean(split_part(h.value, ',', 1)) is not null
     order by case lower(h.key)
                when 'cf-connecting-ip' then 1
                when 'x-forwarded-for' then 2
                else 3
              end
     limit 1;
  end if;

  if v_ip is null then
    return 'unknown';
  end if;
  return encode(sha256(convert_to(lower(v_ip), 'UTF8')), 'hex');
end;
$$;

-- Giữ một chỗ trong cửa sổ trượt 10 phút, hoặc raise PL_RATE_LIMITED. Mặc định 5 lần mỗi client và 100
-- toàn hệ thống. PHẢI gọi khi đang giữ advisory lock của pl_create_list, để hai lần tạo đồng thời không
-- cùng lọt qua phép đếm. Lỗi ở bước sau rollback cả dòng log, nên chỉ lần tạo thành công mới chiếm chỗ.
create function places.take_create_slot()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_window       constant interval := interval '10 minutes';
  v_client       text := places.client_key();
  v_limit_client integer;
  v_limit_global integer;
begin
  select s.value into v_limit_client from places.settings s where s.key = 'create_limit_client';
  select s.value into v_limit_global from places.settings s where s.key = 'create_limit_global';
  v_limit_client := coalesce(v_limit_client, 5);
  v_limit_global := coalesce(v_limit_global, 100);

  delete from places.create_log l where l.created_at <= now() - v_window;

  if (select count(*) from places.create_log l where l.client_hash = v_client) >= v_limit_client
     or (select count(*) from places.create_log l) >= v_limit_global then
    perform places.fail(429, 'PL_RATE_LIMITED');
  end if;

  insert into places.create_log (client_hash) values (v_client);
end;
$$;

-- ===========================================================================
-- Hàm API (mục 7)
-- ===========================================================================
-- Quy tắc chung: security definer, search_path rỗng, mọi tên gọi đầy đủ schema, không overload. Hàm ghi
-- kiểm token và khóa dòng danh sách trước, mọi truy vấn trên places.places đều lọc theo list_id của token,
-- rồi trả snapshot mới nhất (trừ pl_delete_list). Postgres và Supabase cấp EXECUTE rộng trên hàm mới ở
-- public, nên mỗi hàm revoke hết rồi mới grant cho anon và authenticated.

-- ---------------------------------------------------------------------------
-- pl_create_list
-- ---------------------------------------------------------------------------
create function public.pl_create_list(p_title text, p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_replay  jsonb;
  v_title   text;
  v_list_id uuid;
begin
  -- Token sửa do client sinh và bắt buộc: server không tự sinh.
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{24}$' then
    perform places.invalid('token', 'format');
  end if;

  v_replay := places.replay_create(p_token);
  if v_replay is not null then
    return v_replay;
  end if;

  -- Mọi lần tạo chạy lần lượt để đếm giới hạn rồi ghi không bị chen. Phải dò gửi lại lần nữa sau khi có
  -- khóa: lần gửi lại chạy song song với lần đầu sẽ thấy danh sách lần đầu vừa commit.
  perform pg_advisory_xact_lock(hashtextextended('callone.places.create_list', 0));
  v_replay := places.replay_create(p_token);
  if v_replay is not null then
    return v_replay;
  end if;

  perform places.take_create_slot();
  v_title := places.req_text(p_title, 'title', 80);

  insert into places.lists (title) values (v_title) returning id into v_list_id;

  -- Một trong hai hash đã có trong sổ (token xem tính ra đã bị chiếm, hoặc một lần đổi link song song
  -- vừa lấy mất token này) thì báo id_taken thay vì để lỗi 23505 thô lọt ra. Cả transaction rollback.
  begin
    insert into places.tokens (hash, list_id, kind)
    values (places.hash_token(p_token), v_list_id, 'edit'),
           (places.hash_token(places.view_token(p_token, 1)), v_list_id, 'view');
  exception when unique_violation then
    perform places.invalid('token', 'id_taken');
  end;

  return places.build_snapshot(v_list_id, p_token, 'edit');
end;
$$;

comment on function public.pl_create_list(text, text) is
  'Quán ăn: tạo danh sách với token sửa do client sinh. Gửi lại cùng token trả đúng danh sách đã tạo.';

revoke all on function public.pl_create_list(text, text) from public, anon, authenticated;
grant execute on function public.pl_create_list(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- pl_get_list (stable, chỉ đọc)
-- ---------------------------------------------------------------------------
create function public.pl_get_list(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_list_id uuid;
  v_role    text;
begin
  if p_token is not null and p_token ~ '^[A-Za-z0-9_-]{24}$' then
    select t.list_id, t.kind
      into v_list_id, v_role
      from places.tokens t
      join places.lists l on l.id = t.list_id and l.deleted_at is null
     where t.hash = places.hash_token(p_token)
       and t.retired_at is null;
  end if;

  if v_list_id is null then
    perform places.fail(404, 'PL_LIST_NOT_FOUND');
  end if;
  return places.build_snapshot(v_list_id, p_token, v_role);
end;
$$;

comment on function public.pl_get_list(text) is
  'Quán ăn: snapshot theo token sửa (đủ) hoặc token xem (chỉ quán đã ăn và không ẩn).';

revoke all on function public.pl_get_list(text) from public, anon, authenticated;
grant execute on function public.pl_get_list(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- pl_get_lists (stable, chỉ đọc)
-- ---------------------------------------------------------------------------
create function public.pl_get_lists(p_tokens text[])
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if cardinality(p_tokens) > 50 then
    perform places.invalid('tokens', 'too_many');
  end if;

  -- Bỏ qua token không dùng được, token trùng chỉ tính lần đầu, giữ thứ tự đầu vào.
  return (
    select coalesce(
             jsonb_agg(
               jsonb_build_object(
                 'token', u.token,
                 'id', l.id,
                 'role', t.kind,
                 'title', l.title,
                 -- Đếm đúng tập quán mà quyền này thấy, không thì người xem biết có bao nhiêu quán bị giấu.
                 'place_count', (
                   select count(*)
                     from places.places p
                    where p.list_id = l.id
                      and (t.kind = 'edit' or places.is_public(p.status, p.hidden))
                 )
               )
               order by u.ord
             ),
             '[]'::jsonb
           )
      from (
        select x.token, min(x.ord) as ord
          from unnest(p_tokens) with ordinality as x(token, ord)
         where x.token ~ '^[A-Za-z0-9_-]{24}$'
         group by x.token
      ) u
      join places.tokens t on t.hash = places.hash_token(u.token) and t.retired_at is null
      join places.lists l on l.id = t.list_id and l.deleted_at is null
  );
end;
$$;

comment on function public.pl_get_lists(text[]) is
  'Quán ăn: tóm tắt nhiều danh sách theo token (tối đa 50), bỏ qua token không dùng được.';

revoke all on function public.pl_get_lists(text[]) from public, anon, authenticated;
grant execute on function public.pl_get_lists(text[]) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- pl_save_place
-- ---------------------------------------------------------------------------
create function public.pl_save_place(
  p_token            text,
  p_place_id         uuid,
  p_data             jsonb,
  p_expected_version integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_list_id uuid;
  v_new     places.places;
  v_old     places.places;
  v_exists  boolean;
  v_same    boolean;
begin
  v_list_id := places.lock_list(p_token);
  if p_place_id is null then
    perform places.invalid('place_id', 'required');
  end if;
  v_new := places.parse_place(p_data);

  select * into v_old from places.places p where p.list_id = v_list_id and p.id = p_place_id;
  v_exists := found;
  -- Nội dung sau chuẩn hóa giống hệt: dùng để nhận ra lần gửi lại khi phản hồi trước bị mất.
  v_same := v_exists
    and row(v_old.name, v_old.city, v_old.status, v_old.rating, v_old.dish, v_old.price_band, v_old.meal_times,
            v_old.tags, v_old.address, v_old.maps_url, v_old.lat, v_old.lng, v_old.visited_month, v_old.note,
            v_old.hidden)
        is not distinct from
        row(v_new.name, v_new.city, v_new.status, v_new.rating, v_new.dish, v_new.price_band, v_new.meal_times,
            v_new.tags, v_new.address, v_new.maps_url, v_new.lat, v_new.lng, v_new.visited_month, v_new.note,
            v_new.hidden);

  if p_expected_version is null then
    -- Tạo.
    if v_exists then
      if v_same then
        return places.build_snapshot(v_list_id, p_token, 'edit');
      end if;
      perform places.version_conflict('place', v_old.version);
    end if;

    if (select count(*) from places.places p where p.list_id = v_list_id) >= 500 then
      perform places.over_limit('places');
    end if;
    -- Trần chung để không ai làm đầy database dùng chung với module khác. Đếm cả quán của danh sách đã
    -- xóa mềm vì chúng vẫn chiếm chỗ.
    if (select count(*) from places.places) >= coalesce(
         (select s.value from places.settings s where s.key = 'max_places_total'), 20000
       ) then
      perform places.over_limit('total');
    end if;

    insert into places.places (
      list_id, id, name, city, status, rating, dish, price_band, meal_times, tags, address, maps_url, lat, lng,
      visited_month, note, hidden
    )
    values (
      v_list_id, p_place_id, v_new.name, v_new.city, v_new.status, v_new.rating, v_new.dish, v_new.price_band,
      v_new.meal_times, v_new.tags, v_new.address, v_new.maps_url, v_new.lat, v_new.lng, v_new.visited_month,
      v_new.note, v_new.hidden
    );
  else
    -- Sửa theo version. Quán không còn thì không tạo lại.
    if not v_exists then
      perform places.place_missing();
    end if;
    if v_old.version <> p_expected_version then
      -- Lần gửi lại của chính lần sửa vừa ghi: version tăng đúng một và nội dung giống hệt. Trừ ở vế
      -- version để p_expected_version lớn nhất của integer không làm tràn số.
      if v_old.version - 1 = p_expected_version and v_same then
        return places.build_snapshot(v_list_id, p_token, 'edit');
      end if;
      perform places.version_conflict('place', v_old.version);
    end if;

    update places.places p
       set name = v_new.name,
           city = v_new.city,
           status = v_new.status,
           rating = v_new.rating,
           dish = v_new.dish,
           price_band = v_new.price_band,
           meal_times = v_new.meal_times,
           tags = v_new.tags,
           address = v_new.address,
           maps_url = v_new.maps_url,
           lat = v_new.lat,
           lng = v_new.lng,
           visited_month = v_new.visited_month,
           note = v_new.note,
           hidden = v_new.hidden,
           -- Thẻ Google tìm theo tên, địa chỉ, thành phố: đổi một trong ba thì phải xác nhận lại.
           map_card_ok = p.map_card_ok
             and p.name = v_new.name
             and p.city = v_new.city
             and p.address is not distinct from v_new.address,
           version = p.version + 1,
           updated_at = now()
     where p.list_id = v_list_id
       and p.id = p_place_id;
  end if;

  perform places.touch_list(v_list_id);
  return places.build_snapshot(v_list_id, p_token, 'edit');
end;
$$;

comment on function public.pl_save_place(text, uuid, jsonb, integer) is
  'Quán ăn: tạo (p_expected_version null) hoặc sửa theo version một quán. Gửi lại an toàn. Trả snapshot.';

revoke all on function public.pl_save_place(text, uuid, jsonb, integer) from public, anon, authenticated;
grant execute on function public.pl_save_place(text, uuid, jsonb, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- pl_delete_place
-- ---------------------------------------------------------------------------
create function public.pl_delete_place(p_token text, p_place_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_list_id uuid;
begin
  v_list_id := places.lock_list(p_token);
  if p_place_id is null then
    perform places.invalid('place_id', 'required');
  end if;

  -- Không có thì thôi: lần gửi lại sau khi đã xóa vẫn thành công.
  delete from places.places p where p.list_id = v_list_id and p.id = p_place_id;
  if found then
    perform places.touch_list(v_list_id);
  end if;

  return places.build_snapshot(v_list_id, p_token, 'edit');
end;
$$;

comment on function public.pl_delete_place(text, uuid) is 'Quán ăn: xóa một quán (nếu có). Trả snapshot.';

revoke all on function public.pl_delete_place(text, uuid) from public, anon, authenticated;
grant execute on function public.pl_delete_place(text, uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- pl_set_map_card
-- ---------------------------------------------------------------------------
create function public.pl_set_map_card(p_token text, p_place_id uuid, p_ok boolean, p_expected_version integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_list_id uuid;
  v_version integer;
  v_address text;
begin
  v_list_id := places.lock_list(p_token);
  if p_place_id is null then
    perform places.invalid('place_id', 'required');
  end if;
  if p_ok is null then
    perform places.invalid('data', 'required');
  end if;

  select p.version, p.address
    into v_version, v_address
    from places.places p
   where p.list_id = v_list_id
     and p.id = p_place_id;
  if not found then
    perform places.place_missing();
  end if;
  -- "Đúng quán" là lời xác nhận cho đúng bản đã xem, nên phải khớp version.
  if v_version is distinct from p_expected_version then
    perform places.version_conflict('place', v_version);
  end if;
  if p_ok and v_address is null then
    perform places.invalid('address', 'required');
  end if;

  -- Không phải sửa nội dung: không tăng version và không đổi updated_at của quán (thứ tự giữ nguyên).
  update places.places p set map_card_ok = p_ok where p.list_id = v_list_id and p.id = p_place_id;

  perform places.touch_list(v_list_id);
  return places.build_snapshot(v_list_id, p_token, 'edit');
end;
$$;

comment on function public.pl_set_map_card(text, uuid, boolean, integer) is
  'Quán ăn: chủ bật hoặc tắt thẻ Google Maps của một quán. Không tăng version. Trả snapshot.';

revoke all on function public.pl_set_map_card(text, uuid, boolean, integer) from public, anon, authenticated;
grant execute on function public.pl_set_map_card(text, uuid, boolean, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- pl_rename_list
-- ---------------------------------------------------------------------------
create function public.pl_rename_list(p_token text, p_title text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_list_id uuid;
  v_title   text;
begin
  v_list_id := places.lock_list(p_token);
  v_title := places.req_text(p_title, 'title', 80);

  update places.lists set title = v_title, updated_at = now() where id = v_list_id;

  return places.build_snapshot(v_list_id, p_token, 'edit');
end;
$$;

comment on function public.pl_rename_list(text, text) is 'Quán ăn: đổi tên danh sách. Trả snapshot.';

revoke all on function public.pl_rename_list(text, text) from public, anon, authenticated;
grant execute on function public.pl_rename_list(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- pl_rotate_view
-- ---------------------------------------------------------------------------
create function public.pl_rotate_view(p_token text, p_expected_version integer, p_op_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_list_id uuid;
  v_version integer;
  v_last_op uuid;
begin
  v_list_id := places.lock_list(p_token);
  if p_op_id is null then
    perform places.invalid('op_id', 'required');
  end if;

  select l.view_version, l.last_rotate_op into v_version, v_last_op from places.lists l where l.id = v_list_id;

  if v_version is distinct from p_expected_version then
    -- Gửi lại: chính thao tác này đã đổi xong, không đổi thêm lần nữa. Máy khác giữ version cũ thì conflict.
    if v_last_op = p_op_id then
      return places.build_snapshot(v_list_id, p_token, 'edit');
    end if;
    perform places.version_conflict('list', v_version);
  end if;

  update places.tokens set retired_at = now() where list_id = v_list_id and kind = 'view' and retired_at is null;

  begin
    insert into places.tokens (hash, list_id, kind)
    values (places.hash_token(places.view_token(p_token, v_version + 1)), v_list_id, 'view');
  exception when unique_violation then
    perform places.invalid('token', 'id_taken');
  end;

  update places.lists
     set view_version = v_version + 1,
         last_rotate_op = p_op_id,
         updated_at = now()
   where id = v_list_id;

  return places.build_snapshot(v_list_id, p_token, 'edit');
end;
$$;

comment on function public.pl_rotate_view(text, integer, uuid) is
  'Quán ăn: đổi link xem. Gửi lại cùng p_op_id an toàn. Trả snapshot có view_token mới.';

revoke all on function public.pl_rotate_view(text, integer, uuid) from public, anon, authenticated;
grant execute on function public.pl_rotate_view(text, integer, uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- pl_rotate_edit
-- ---------------------------------------------------------------------------
create function public.pl_rotate_edit(p_token text, p_new_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_list_id uuid;
  v_version integer;
begin
  if p_new_token is null or p_new_token !~ '^[A-Za-z0-9_-]{24}$' or p_new_token = p_token then
    perform places.invalid('new_token', 'format');
  end if;

  v_list_id := places.try_lock_list(p_token);

  if v_list_id is null then
    -- Token cũ không còn sống. Chỉ coi là gửi lại khi nó là token sửa đã nghỉ và token mới đang là token
    -- sửa sống của đúng danh sách đó (lần đổi đã commit mà phản hồi bị mất). Không ghi gì. Vẫn khóa dòng
    -- danh sách để view_token trong snapshot khớp với token mới.
    v_list_id := places.try_lock_list(p_new_token);
    if v_list_id is null or not exists (
      select 1
        from places.tokens t
       where t.hash = places.hash_token(p_token)
         and t.list_id = v_list_id
         and t.kind = 'edit'
         and t.retired_at is not null
    ) then
      perform places.fail(404, 'PL_LIST_NOT_FOUND');
    end if;
    return places.build_snapshot(v_list_id, p_new_token, 'edit');
  end if;

  if exists (select 1 from places.tokens t where t.hash = places.hash_token(p_new_token)) then
    perform places.invalid('new_token', 'id_taken');
  end if;

  -- Cả hai link cũ chết cùng lúc.
  update places.tokens set retired_at = now() where list_id = v_list_id and retired_at is null;
  update places.lists
     set view_version = view_version + 1,
         updated_at = now()
   where id = v_list_id
  returning view_version into v_version;

  begin
    insert into places.tokens (hash, list_id, kind)
    values (places.hash_token(p_new_token), v_list_id, 'edit'),
           (places.hash_token(places.view_token(p_new_token, v_version)), v_list_id, 'view');
  exception when unique_violation then
    perform places.invalid('new_token', 'id_taken');
  end;

  return places.build_snapshot(v_list_id, p_new_token, 'edit');
end;
$$;

comment on function public.pl_rotate_edit(text, text) is
  'Quán ăn: đổi link sửa (kéo theo link xem). Gửi lại cùng cặp token an toàn. Trả snapshot.';

revoke all on function public.pl_rotate_edit(text, text) from public, anon, authenticated;
grant execute on function public.pl_rotate_edit(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- pl_delete_list (xóa mềm)
-- ---------------------------------------------------------------------------
create function public.pl_delete_list(p_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_list_id uuid;
begin
  v_list_id := places.lock_list(p_token);

  update places.tokens set retired_at = now() where list_id = v_list_id and retired_at is null;
  update places.lists set deleted_at = now(), updated_at = now() where id = v_list_id;
end;
$$;

comment on function public.pl_delete_list(text) is
  'Quán ăn: xóa mềm danh sách và cho mọi token của nó nghỉ.';

revoke all on function public.pl_delete_list(text) from public, anon, authenticated;
grant execute on function public.pl_delete_list(text) to anon, authenticated;

-- ===========================================================================
-- Phân quyền: thu hồi mọi quyền khỏi PUBLIC, anon, authenticated. Postgres cấp EXECUTE trên hàm mới cho
-- PUBLIC theo mặc định nên bước này bắt buộc. Migration sau đụng tới schema places cũng phải lặp lại.
-- ===========================================================================
revoke all on all tables    in schema places from public, anon, authenticated;
revoke all on all sequences in schema places from public, anon, authenticated;
revoke all on all functions in schema places from public, anon, authenticated;
