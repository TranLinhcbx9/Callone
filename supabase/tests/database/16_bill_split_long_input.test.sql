-- Chia tiền: chuỗi rất dài không được giữ database bận (migration bill_split_hardening).
-- normalize(..., nfc) sắp lại dấu tổ hợp bằng thuật toán bậc hai và statement_timeout không ngắt được, nên
-- clean và strip_blank không chuẩn hóa phần dài hơn 2000 ký tự. Mọi giá trị còn lọt được một trường vẫn như cũ.
begin;
set local search_path = public, extensions;
set constraints all immediate;

select plan(8);

-- Trường hợp xấu nhất của bước sắp dấu: dấu lớp 230 đứng trước dấu lớp 220.
create function pg_temp.marks(p_n integer) returns text
language sql
immutable
as $$
  select 'a' || repeat(U&'\0301', p_n) || repeat(U&'\0316', p_n);
$$;

create function pg_temp.err(p_sql text) returns jsonb
language plpgsql
as $$
declare
  v_detail text;
begin
  execute p_sql;
  return null;
exception when others then
  get stacked diagnostics v_detail = pg_exception_detail;
  return jsonb_build_object('state', sqlstate, 'message', sqlerrm, 'detail', nullif(v_detail, '')::jsonb);
end;
$$;

select performs_ok(
  $$select bill_split.clean(pg_temp.marks(16000))$$,
  1000,
  'clean: 32 000 dấu tổ hợp sai thứ tự được trả lại ngay'
);
select performs_ok(
  $$select bill_split.strip_blank(pg_temp.marks(16000))$$,
  1000,
  'strip_blank: 32 000 dấu tổ hợp sai thứ tự được trả lại ngay'
);
select is(
  bill_split.clean(repeat(U&'e\0301', 1000)),
  repeat(U&'\00E9', 1000),
  'clean: đúng 2000 ký tự vẫn chuẩn hóa NFC'
);
select is(
  bill_split.clean(repeat(U&'e\0301', 1000) || 'x'),
  repeat(U&'e\0301', 1000) || 'x',
  'clean: 2001 ký tự thì trả nguyên, không chuẩn hóa'
);
select is(
  bill_split.clean(repeat(' ', 5000) || U&'e\0301' || repeat(U&'\3000', 5000)),
  U&'\00E9',
  'clean: ký tự trắng đệm dài mấy vẫn được cắt trước khi xét ngưỡng'
);
select is(
  bill_split.strip_blank(repeat(' ', 5000) || '0123' || repeat(' ', 5000) || '456'),
  '0123456',
  'strip_blank: số tài khoản có rất nhiều khoảng trắng vẫn được gộp lại'
);

set local role anon;

select is(
  pg_temp.err($$select public.bs_create_group(pg_temp.marks(2000), array['An'])$$),
  jsonb_build_object(
    'state', 'PT422', 'message', 'BS_INVALID',
    'detail', jsonb_build_object('field', 'name', 'reason', 'too_long')
  ),
  'bs_create_group: tên quá ngưỡng vẫn trả lỗi too_long như thường'
);
select is(
  pg_temp.err($$select public.bs_create_group('Đà Lạt', array[pg_temp.marks(2000)])$$) ->> 'message',
  'BS_INVALID',
  'bs_create_group: tên thành viên quá ngưỡng cũng bị từ chối'
);

select * from finish();
rollback;
