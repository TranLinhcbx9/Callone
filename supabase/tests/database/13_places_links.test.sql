-- Quán ăn: tạo danh sách, sổ token, đổi link, đổi tên, xóa danh sách (hợp đồng
-- docs/contracts/places-api.md, mục 1, 3, 7 và 9).
--   * Token đã từng tồn tại (sửa hay xem, đã đổi, của danh sách đã xóa) không bao giờ được cấp lại.
--   * pl_create_list, pl_rotate_view, pl_rotate_edit gửi lại với đúng tham số cũ thì thành công và
--     không ghi thêm gì.
begin;
set local search_path = public, extensions;

select plan(118);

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

create function pg_temp.not_found(p_sql text, p_desc text) returns text
language sql
as $$
  select pg_temp.throws(p_sql, 'PT404', 'PL_LIST_NOT_FOUND', null, p_desc);
$$;

create function pg_temp.conflict(p_sql text, p_current integer, p_desc text) returns text
language sql
as $$
  select pg_temp.throws(p_sql, 'PT409', 'PL_CONFLICT', jsonb_build_object('entity', 'list', 'current_version', p_current), p_desc);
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

-- Token 24 ký tự cố định theo số: 'links-token-' + 12 chữ số.
create function pg_temp.t(p_n integer) returns text
language sql
immutable
as $$
  select 'links-token-' || lpad(p_n::text, 12, '0');
$$;

-- Công thức token xem của hợp đồng (mục 1), viết lại độc lập với hàm trong schema places.
create function pg_temp.vt(p_token text, p_version integer) returns text
language sql
immutable
as $$
  select substr(translate(encode(sha256(convert_to('callone:places:view:' || p_version || ':' || p_token, 'UTF8')), 'base64'), '+/', '-_'), 1, 24);
$$;

create function pg_temp.op(p_n integer) returns uuid
language sql
immutable
as $$
  select ('0b000000-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid;
$$;

create function pg_temp.snap(p_token text) returns jsonb
language sql
as $$
  select public.pl_get_list(p_token);
$$;

-- Các helper dưới đây đọc và ghi bảng nội bộ bằng quyền owner (security definer) khi đang là anon.

-- Sổ token ghi gì về một token: 'edit sống', 'view đã nghỉ', ... hoặc null nếu chưa từng có.
create function pg_temp.entry(p_token text) returns text
language sql
security definer
as $$
  select t.kind || case when t.retired_at is null then ' sống' else ' đã nghỉ' end
    from places.tokens t
   where t.hash = sha256(convert_to(p_token, 'UTF8'));
$$;

create function pg_temp.list_of(p_token text) returns uuid
language sql
security definer
as $$
  select t.list_id from places.tokens t where t.hash = sha256(convert_to(p_token, 'UTF8'));
$$;

-- (số danh sách, số dòng sổ token, số dòng nhật ký tạo)
create function pg_temp.counts() returns text
language sql
security definer
as $$
  select (select count(*) from places.lists) || '/' || (select count(*) from places.tokens) || '/'
         || (select count(*) from places.create_log);
$$;

create function pg_temp.set_updated(p_list uuid, p_at timestamptz) returns void
language sql
security definer
as $$
  update places.lists set updated_at = p_at where id = p_list;
$$;

create function pg_temp.updated(p_list uuid) returns timestamptz
language sql
security definer
as $$
  select l.updated_at from places.lists l where l.id = p_list;
$$;

-- Cho một hash vào sổ mà không gắn với danh sách nào (đã nghỉ).
create function pg_temp.burn(p_token text) returns void
language sql
security definer
as $$
  insert into places.tokens (hash, kind, retired_at) values (sha256(convert_to(p_token, 'UTF8')), 'view', now());
$$;

delete from places.settings;
delete from places.create_log;
insert into places.settings (key, value) values ('create_limit_client', 1000000), ('create_limit_global', 1000000);

set local role authenticated;

-- ===========================================================================
-- pl_create_list
-- ===========================================================================
do $$
begin
  perform pg_temp.put('c1', public.pl_create_list(U&'\00A0Quán ruột\200B', pg_temp.t(1))::text);
  perform pg_temp.put('l1', pg_temp.list_of(pg_temp.t(1))::text);
end;
$$;

select is(pg_temp.keys(pg_temp.get('c1')::jsonb), array['list', 'places', 'role', 'v'], 'tạo: trả snapshot');
select is(pg_temp.get('c1')::jsonb ->> 'role', 'edit', 'tạo: role edit');
select is(pg_temp.get('c1')::jsonb #>> '{list,title}', 'Quán ruột', 'tạo: tên được cắt ký tự trắng hai đầu');
select is(pg_temp.get('c1')::jsonb #>> '{list,id}', pg_temp.get('l1'), 'tạo: id danh sách trong snapshot là của token vừa gửi');
select is(pg_temp.get('c1')::jsonb #> '{list,view_version}', '1'::jsonb, 'tạo: view_version 1');
select is(pg_temp.get('c1')::jsonb #>> '{list,view_token}', pg_temp.vt(pg_temp.t(1), 1), 'tạo: view_token đúng công thức');
select is(pg_temp.get('c1')::jsonb -> 'places', '[]'::jsonb, 'tạo: chưa có quán nào');
select is(pg_temp.snap(pg_temp.t(1)), pg_temp.get('c1')::jsonb, 'tạo: pl_get_list trả đúng snapshot đó');
select is(pg_temp.entry(pg_temp.t(1)), 'edit sống', 'sổ token: sha256 của token sửa, đang sống');
select is(pg_temp.entry(pg_temp.vt(pg_temp.t(1), 1)), 'view sống', 'sổ token: sha256 của token xem, đang sống');
select is(
  public.pl_create_list(U&'Qua\0301n NFD', pg_temp.t(2)) #>> '{list,title}',
  U&'Qu\00E1n NFD',
  'tạo: tên được chuẩn hóa NFC'
);

-- Gửi lại
do $$
begin
  perform pg_temp.put('n1', pg_temp.counts());
end;
$$;
select is(public.pl_create_list('Quán ruột', pg_temp.t(1)), pg_temp.get('c1')::jsonb, 'gửi lại cùng token: trả đúng danh sách đã tạo');
select is(public.pl_create_list('Tên khác', pg_temp.t(1)) #>> '{list,title}', 'Quán ruột', 'gửi lại: không xét p_title, không đổi tên');
select is(public.pl_create_list('   ', pg_temp.t(1)), pg_temp.get('c1')::jsonb, 'gửi lại được xét trước kiểm dữ liệu: tên trắng vẫn trả danh sách cũ');
select is(public.pl_create_list(null, pg_temp.t(1)), pg_temp.get('c1')::jsonb, 'gửi lại với p_title null cũng vậy');
select is(pg_temp.counts(), pg_temp.get('n1'), 'gửi lại: không thêm danh sách, không thêm token, không chiếm giới hạn tạo');

-- Định dạng token
select pg_temp.invalid(
  format('select public.pl_create_list(%L, %L)', 'X', t.v),
  'token', 'format',
  'tạo: token ' || t.label || ' thì token format'
)
from (values
  ('null', null),
  ('ngắn', 'short'),
  ('23 ký tự', repeat('a', 23)),
  ('25 ký tự', repeat('a', 25)),
  ('rỗng', ''),
  ('có dấu cách', ' ' || repeat('a', 23)),
  ('có ký tự ngoài base64url', repeat('a', 23) || '+'),
  ('có chữ có dấu', repeat('à', 24)),
  ('có xuống dòng ở cuối', repeat('a', 23) || E'\n')
) as t(label, v);
select pg_temp.invalid($$select public.pl_create_list('   ', 'short')$$, 'token', 'format', 'token sai định dạng được xét trước tên trắng');

-- Tên
select pg_temp.invalid(format('select public.pl_create_list(%L, pg_temp.t(3))', t.v), 'title', 'required', 'tạo: tên ' || t.label || ' thì required')
from (values ('null', null), ('rỗng', ''), ('chỉ ký tự trắng', U&'\00A0\3000\200B')) as t(label, v);
select pg_temp.invalid($$select public.pl_create_list(repeat('á', 81), pg_temp.t(3))$$, 'title', 'too_long', 'tạo: tên 81 ký tự thì too_long');
select is(pg_temp.entry(pg_temp.t(3)), null, 'lần tạo bị từ chối không ghi token nào vào sổ');
select is(
  public.pl_create_list(repeat('á', 80), pg_temp.t(3)) #>> '{list,title}',
  repeat('á', 80),
  'tạo: tên đúng 80 ký tự được, và token của lần bị từ chối vẫn dùng được'
);

-- Token đã có trong sổ dưới dạng khác
select pg_temp.invalid(
  format('select public.pl_create_list(%L, %L)', 'Chiếm', pg_temp.vt(pg_temp.t(1), 1)),
  'token', 'id_taken',
  'tạo bằng token xem đang sống: token id_taken'
);
select pg_temp.invalid(
  format('select public.pl_create_list(%L, %L)', '   ', pg_temp.vt(pg_temp.t(1), 1)),
  'token', 'id_taken',
  'id_taken được xét trước tên'
);

-- Token xem tính ra đã bị chiếm (bước 6)
do $$
begin
  perform pg_temp.burn(pg_temp.vt(pg_temp.t(4), 1));
  perform pg_temp.put('n2', pg_temp.counts());
end;
$$;
select pg_temp.invalid(
  $$select public.pl_create_list('Đụng token xem', pg_temp.t(4))$$,
  'token', 'id_taken',
  'token xem tính ra đã có trong sổ: token id_taken'
);
select is(pg_temp.counts(), pg_temp.get('n2'), 'khi đó không danh sách, token hay dòng giới hạn nào được ghi');

-- ===========================================================================
-- pl_get_lists
-- ===========================================================================
select is(public.pl_get_lists(null), '[]'::jsonb, 'pl_get_lists: null là rỗng');
select is(public.pl_get_lists('{}'), '[]'::jsonb, 'pl_get_lists: mảng rỗng trả []');
select is(
  (select jsonb_agg(jsonb_build_array(e.value ->> 'token', e.value ->> 'role', e.value ->> 'title') order by e.ord)
     from jsonb_array_elements(public.pl_get_lists(array[
            pg_temp.t(2), 'unknown-token-aaaaaaaa00', null, 'short', pg_temp.vt(pg_temp.t(1), 1), pg_temp.t(2), pg_temp.t(1)
          ])) with ordinality as e(value, ord)),
  jsonb_build_array(
    jsonb_build_array(pg_temp.t(2), 'edit', U&'Qu\00E1n NFD'),
    jsonb_build_array(pg_temp.vt(pg_temp.t(1), 1), 'view', 'Quán ruột'),
    jsonb_build_array(pg_temp.t(1), 'edit', 'Quán ruột')
  ),
  'pl_get_lists: giữ thứ tự đầu vào, bỏ token không dùng được, token trùng chỉ tính lần đầu'
);
select is(
  pg_temp.keys(public.pl_get_lists(array[pg_temp.t(1)]) -> 0),
  array['id', 'place_count', 'role', 'title', 'token'],
  'pl_get_lists: đúng tập khóa'
);
select is(
  jsonb_array_length(public.pl_get_lists(array[pg_temp.t(1)] || array_fill('unknown-token-aaaaaaaa00'::text, array[49]))),
  1,
  'pl_get_lists: 50 phần tử được'
);
select pg_temp.invalid(
  $$select public.pl_get_lists(array_fill('unknown-token-aaaaaaaa00'::text, array[51]))$$,
  'tokens', 'too_many',
  'pl_get_lists: 51 phần tử thì tokens too_many'
);

-- ===========================================================================
-- pl_rename_list
-- ===========================================================================
do $$
begin
  perform pg_temp.set_updated(pg_temp.get('l1')::uuid, timestamptz '2000-01-01 00:00:00+00');
end;
$$;
select is(public.pl_rename_list(pg_temp.t(1), U&'  Tên mới\00A0') #>> '{list,title}', 'Tên mới', 'đổi tên: trả snapshot với tên đã cắt');
select cmp_ok(pg_temp.updated(pg_temp.get('l1')::uuid), '>', timestamptz '2020-01-01 00:00:00+00', 'đổi tên: đặt lists.updated_at');
select is(pg_temp.snap(pg_temp.vt(pg_temp.t(1), 1)) #>> '{list,title}', 'Tên mới', 'đổi tên: người xem thấy tên mới');
select pg_temp.invalid($$select public.pl_rename_list(pg_temp.t(1), U&'\00A0')$$, 'title', 'required', 'đổi tên: tên trắng thì required');
select pg_temp.invalid($$select public.pl_rename_list(pg_temp.t(1), repeat('a', 81))$$, 'title', 'too_long', 'đổi tên: 81 ký tự thì too_long');

-- ===========================================================================
-- pl_rotate_view
-- ===========================================================================
do $$
begin
  perform pg_temp.put('r1', public.pl_rotate_view(pg_temp.t(1), 1, pg_temp.op(1))::text);
end;
$$;

select is(pg_temp.get('r1')::jsonb #> '{list,view_version}', '2'::jsonb, 'đổi link xem: view_version tăng lên 2');
select is(pg_temp.get('r1')::jsonb #>> '{list,view_token}', pg_temp.vt(pg_temp.t(1), 2), 'đổi link xem: view_token mới đúng công thức');
select pg_temp.not_found(format('select public.pl_get_list(%L)', pg_temp.vt(pg_temp.t(1), 1)), 'đổi link xem: link xem cũ chết');
select is(public.pl_get_lists(array[pg_temp.vt(pg_temp.t(1), 1)]), '[]'::jsonb, 'đổi link xem: pl_get_lists bỏ qua link cũ');
select is(pg_temp.snap(pg_temp.vt(pg_temp.t(1), 2)) ->> 'role', 'view', 'đổi link xem: link xem mới dùng được');
select is(pg_temp.snap(pg_temp.t(1)) ->> 'role', 'edit', 'đổi link xem: link sửa vẫn dùng được');
select is(pg_temp.entry(pg_temp.vt(pg_temp.t(1), 1)), 'view đã nghỉ', 'đổi link xem: hash cũ ở lại sổ');

do $$
begin
  perform pg_temp.set_updated(pg_temp.get('l1')::uuid, timestamptz '2000-01-01 00:00:00+00');
  perform pg_temp.put('n3', pg_temp.counts());
end;
$$;
select is(
  public.pl_rotate_view(pg_temp.t(1), 1, pg_temp.op(1)) #> '{list,view_version}',
  '2'::jsonb,
  'gửi lại cùng p_op_id và version cũ: thành công, không đổi thêm lần nữa'
);
select is(pg_temp.counts(), pg_temp.get('n3'), 'gửi lại đổi link xem: không thêm token');
select is(pg_temp.updated(pg_temp.get('l1')::uuid), timestamptz '2000-01-01 00:00:00+00', 'gửi lại đổi link xem: không ghi gì');
select pg_temp.conflict($$select public.pl_rotate_view(pg_temp.t(1), 1, pg_temp.op(2))$$, 2, 'máy khác với version cũ: PL_CONFLICT (list)');
select pg_temp.conflict($$select public.pl_rotate_view(pg_temp.t(1), 5, pg_temp.op(2))$$, 2, 'version chưa tới: PL_CONFLICT');
select pg_temp.conflict($$select public.pl_rotate_view(pg_temp.t(1), null, pg_temp.op(2))$$, 2, 'p_expected_version null: PL_CONFLICT, không đổi mù');
select pg_temp.invalid($$select public.pl_rotate_view(pg_temp.t(1), 2, null)$$, 'op_id', 'required', 'p_op_id null: op_id required');
select is(
  public.pl_rotate_view(pg_temp.t(1), 2, pg_temp.op(2)) #> '{list,view_version}',
  '3'::jsonb,
  'đổi link xem lần hai với version đúng'
);
select pg_temp.conflict($$select public.pl_rotate_view(pg_temp.t(1), 1, pg_temp.op(1))$$, 3, 'gửi lại mã cũ sau lần đổi khác: PL_CONFLICT');
select pg_temp.not_found(format('select public.pl_get_list(%L)', pg_temp.vt(pg_temp.t(1), 2)), 'link xem của lần đổi đầu cũng chết');

-- ===========================================================================
-- pl_rotate_edit (danh sách 1 đang ở view_version 3)
-- ===========================================================================
do $$
begin
  perform pg_temp.put('r2', public.pl_rotate_edit(pg_temp.t(1), pg_temp.t(11))::text);
end;
$$;

select is(pg_temp.get('r2')::jsonb ->> 'role', 'edit', 'đổi link sửa: trả snapshot người sửa');
select is(pg_temp.get('r2')::jsonb #>> '{list,id}', pg_temp.get('l1'), 'đổi link sửa: vẫn là danh sách đó');
select is(pg_temp.get('r2')::jsonb #> '{list,view_version}', '4'::jsonb, 'đổi link sửa: view_version tăng');
select is(pg_temp.get('r2')::jsonb #>> '{list,view_token}', pg_temp.vt(pg_temp.t(11), 4), 'đổi link sửa: view_token tính từ token sửa mới');
select pg_temp.not_found($$select public.pl_get_list(pg_temp.t(1))$$, 'đổi link sửa: link sửa cũ chết');
select pg_temp.not_found(format('select public.pl_get_list(%L)', pg_temp.vt(pg_temp.t(1), 3)), 'đổi link sửa: link xem cũ cũng chết');
select is(pg_temp.snap(pg_temp.t(11)) ->> 'role', 'edit', 'đổi link sửa: link sửa mới dùng được');
select is(pg_temp.snap(pg_temp.vt(pg_temp.t(11), 4)) ->> 'role', 'view', 'đổi link sửa: link xem mới dùng được');
select is(
  array[pg_temp.entry(pg_temp.t(1)), pg_temp.entry(pg_temp.vt(pg_temp.t(1), 3)), pg_temp.entry(pg_temp.t(11)),
        pg_temp.entry(pg_temp.vt(pg_temp.t(11), 4))],
  array['edit đã nghỉ', 'view đã nghỉ', 'edit sống', 'view sống'],
  'đổi link sửa: sổ token giữ cả hash cũ lẫn mới'
);

do $$
begin
  perform pg_temp.set_updated(pg_temp.get('l1')::uuid, timestamptz '2000-01-01 00:00:00+00');
  perform pg_temp.put('n4', pg_temp.counts());
  perform pg_temp.put('s4', pg_temp.snap(pg_temp.t(11))::text);
end;
$$;
select is(public.pl_rotate_edit(pg_temp.t(1), pg_temp.t(11)), pg_temp.get('s4')::jsonb, 'gửi lại cùng cặp token: thành công, trả snapshot hiện tại');
select is(public.pl_rotate_edit(pg_temp.t(1), pg_temp.t(11)), pg_temp.get('s4')::jsonb, 'gửi lại nhiều lần vẫn thành công');
select is(pg_temp.counts(), pg_temp.get('n4'), 'gửi lại đổi link sửa: không thêm token');
select is(pg_temp.updated(pg_temp.get('l1')::uuid), timestamptz '2000-01-01 00:00:00+00', 'gửi lại đổi link sửa: không ghi gì');
select pg_temp.not_found($$select public.pl_rotate_edit(pg_temp.t(1), pg_temp.t(12))$$, 'token cũ đã nghỉ với token mới khác: PL_LIST_NOT_FOUND');
select is(pg_temp.entry(pg_temp.t(12)), null, 'lần đó không ghi token mới');
select pg_temp.not_found(
  $$select public.pl_rotate_edit(pg_temp.t(1), pg_temp.t(2))$$,
  'token cũ của danh sách 1 với token sửa sống của danh sách 2: không phải gửi lại'
);

-- p_new_token sai
select pg_temp.invalid(
  format('select public.pl_rotate_edit(%L, %L)', t.old, t.new),
  'new_token', 'format',
  'đổi link sửa: ' || t.label || ' thì new_token format'
)
from (values
  ('token mới null', pg_temp.t(11), null),
  ('token mới ngắn', pg_temp.t(11), 'short'),
  ('token mới có ký tự lạ', pg_temp.t(11), repeat('n', 23) || '!'),
  ('token mới trùng token cũ', pg_temp.t(11), pg_temp.t(11)),
  ('token mới sai, token cũ không tồn tại', 'unknown-token-aaaaaaaa00', 'short'),
  ('token mới sai, token cũ null', null, 'short')
) as t(label, old, new);

-- Danh sách 40 để có token của danh sách đã xóa
do $$
begin
  perform public.pl_create_list('Sẽ xóa', pg_temp.t(40));
  perform public.pl_save_place(pg_temp.t(40), pg_temp.op(1), '{"name": "Quán", "city": "Huế", "status": "eaten"}');
  perform public.pl_rotate_view(pg_temp.t(40), 1, pg_temp.op(40));
  perform pg_temp.put('l40', pg_temp.list_of(pg_temp.t(40))::text);
  perform public.pl_delete_list(pg_temp.t(40));
  perform pg_temp.burn(pg_temp.vt(pg_temp.t(41), 5));
  perform pg_temp.put('n5', pg_temp.counts());
end;
$$;

select pg_temp.invalid(
  format('select public.pl_rotate_edit(%L, %L)', pg_temp.t(11), t.new),
  'new_token', 'id_taken',
  'đổi link sửa sang ' || t.label || ': new_token id_taken'
)
from (values
  ('token sửa đang sống của danh sách khác', pg_temp.t(2)),
  ('token xem đang sống của danh sách khác', pg_temp.vt(pg_temp.t(2), 1)),
  ('token xem của chính danh sách', pg_temp.vt(pg_temp.t(11), 4)),
  ('token sửa cũ của chính danh sách', pg_temp.t(1)),
  ('token xem cũ của chính danh sách', pg_temp.vt(pg_temp.t(1), 2)),
  ('token sửa của danh sách đã xóa', pg_temp.t(40)),
  ('token xem của danh sách đã xóa', pg_temp.vt(pg_temp.t(40), 2)),
  ('token có token xem tính ra đã bị chiếm', pg_temp.t(41))
) as t(label, new);
select is(pg_temp.counts(), pg_temp.get('n5'), 'các lần id_taken không ghi gì vào sổ token');
select is(pg_temp.snap(pg_temp.t(11)) #> '{list,view_version}', '4'::jsonb, 'các lần id_taken không đổi view_version, link sửa còn nguyên');
select is(pg_temp.snap(pg_temp.vt(pg_temp.t(11), 4)) ->> 'role', 'view', 'các lần id_taken: link xem còn nguyên');

select pg_temp.invalid(
  format('select public.pl_create_list(%L, %L)', 'Chiếm', t.v),
  'token', 'id_taken',
  'tạo danh sách bằng ' || t.label || ': token id_taken'
)
from (values
  ('token sửa đã đổi', pg_temp.t(1)),
  ('token xem đã đổi', pg_temp.vt(pg_temp.t(1), 2)),
  ('token sửa của danh sách đã xóa', pg_temp.t(40)),
  ('token xem cũ của danh sách đã xóa', pg_temp.vt(pg_temp.t(40), 1)),
  ('token xem mới nhất của danh sách đã xóa', pg_temp.vt(pg_temp.t(40), 2))
) as t(label, v);

-- Đổi lần hai: cặp của lần đầu không còn là lần gửi lại
do $$
begin
  perform public.pl_rotate_edit(pg_temp.t(11), pg_temp.t(13));
end;
$$;
select pg_temp.not_found($$select public.pl_rotate_edit(pg_temp.t(1), pg_temp.t(11))$$, 'gửi lại cặp đầu sau khi đã đổi lần hai: PL_LIST_NOT_FOUND');
select is(public.pl_rotate_edit(pg_temp.t(11), pg_temp.t(13)) #> '{list,view_version}', '5'::jsonb, 'gửi lại cặp mới nhất vẫn được');
select pg_temp.not_found(
  format('select public.pl_rotate_edit(%L, pg_temp.t(13))', pg_temp.vt(pg_temp.t(11), 4)),
  'token xem cũ cộng token sửa đang sống: không phải gửi lại'
);
select pg_temp.not_found(
  format('select public.pl_rotate_edit(%L, pg_temp.t(13))', pg_temp.vt(pg_temp.t(13), 5)),
  'token xem đang sống cộng token sửa đang sống: PL_LIST_NOT_FOUND'
);

-- ===========================================================================
-- pl_delete_list
-- ===========================================================================
select pg_temp.not_found($$select public.pl_get_list(pg_temp.t(40))$$, 'xóa danh sách: link sửa chết');
select pg_temp.not_found(format('select public.pl_get_list(%L)', pg_temp.vt(pg_temp.t(40), 2)), 'xóa danh sách: link xem chết');
select is(public.pl_get_lists(array[pg_temp.t(40), pg_temp.vt(pg_temp.t(40), 2)]), '[]'::jsonb, 'xóa danh sách: pl_get_lists bỏ qua');
select pg_temp.not_found($$select public.pl_delete_list(pg_temp.t(40))$$, 'xóa lần nữa: PL_LIST_NOT_FOUND');

reset role;
select is(
  (select count(*) || '/' || count(*) filter (where retired_at is null) from places.tokens where list_id = pg_temp.get('l40')::uuid),
  '3/0',
  'xóa danh sách: ba hash của nó ở lại sổ và đều đã nghỉ'
);
select isnt(
  (select deleted_at from places.lists where id = pg_temp.get('l40')::uuid),
  null,
  'xóa danh sách là xóa mềm'
);
set local role authenticated;

do $$
begin
  perform public.pl_create_list('Đổi rồi xóa', pg_temp.t(50));
  perform public.pl_rotate_edit(pg_temp.t(50), pg_temp.t(51));
  perform public.pl_delete_list(pg_temp.t(51));
end;
$$;
select pg_temp.not_found($$select public.pl_rotate_edit(pg_temp.t(50), pg_temp.t(51))$$, 'gửi lại đổi link sửa sau khi danh sách đã xóa: PL_LIST_NOT_FOUND');
select is(pg_temp.snap(pg_temp.t(13)) ->> 'role', 'edit', 'xóa danh sách khác không đụng tới danh sách 1');

-- ===========================================================================
-- Bất biến, rồi xóa cứng (dọn dẹp bằng SQL) vẫn giữ chỗ các hash
-- ===========================================================================
reset role;
select is(
  (select count(*)
     from places.lists l
    where l.deleted_at is null
      and (select array_agg(t.kind order by t.kind) from places.tokens t where t.list_id = l.id and t.retired_at is null)
          is distinct from array['edit', 'view']),
  0::bigint,
  'mỗi danh sách chưa xóa có đúng một token sửa sống và một token xem sống'
);
select lives_ok(
  format('delete from places.lists where id = %L', pg_temp.get('l40')),
  'xóa cứng danh sách được'
);
select is(pg_temp.entry(pg_temp.t(40)), 'edit đã nghỉ', 'xóa cứng: hash vẫn ở lại sổ');
set local role authenticated;
select pg_temp.invalid(
  $$select public.pl_create_list('Sau khi xóa cứng', pg_temp.t(40))$$,
  'token', 'id_taken',
  'xóa cứng: token đó vẫn không được cấp lại'
);

select * from finish();
rollback;
