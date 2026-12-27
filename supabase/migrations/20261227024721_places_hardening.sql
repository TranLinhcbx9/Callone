-- Module Quán ăn (places): chặn một kiểu từ chối dịch vụ bằng chuỗi rất dài. Hợp đồng API không đổi.
--
-- normalize(..., nfc) của Postgres sắp lại dấu tổ hợp bằng thuật toán bậc hai, và vòng lặp đó không xét tín
-- hiệu ngắt: statement_timeout lẫn pg_cancel_backend đều không dừng được. places.clean chạy nó trước mọi phép
-- kiểm độ dài, nên một title 256 KB toàn dấu tổ hợp (chỉ cần publishable key) giữ một lõi CPU hơn một phút,
-- trong lúc pl_create_list còn đang giữ khóa tạo danh sách của mọi người.
--
-- create or replace giữ nguyên chủ sở hữu và quyền của hàm. Các thuộc tính khác phải khai lại đủ, bỏ sót
-- security definer hay set search_path là mất.

-- Như bản trước, thêm một ngưỡng: chuỗi dài hơn 4000 ký tự thì trả nguyên, không chuẩn hóa, không cắt. Bên
-- gọi vẫn từ chối nó (too_long hoặc format) vì không trường nào dài tới vậy.
-- Vì sao 4000: trường dài nhất là 1000 ký tự (note, maps_url) và một ký tự NFC tách ra nhiều nhất thành 4 ký
-- tự, nên mọi giá trị còn lọt được một trường, kể cả gửi ở dạng tổ hợp (NFD), vẫn được xử lý như cũ.
-- Thêm trường dài hơn 1000 ký tự thì phải nâng ngưỡng này.
create or replace function places.clean(p_text text)
returns text
language sql
immutable
security definer
set search_path = ''
as $$
  -- Dùng case để nhánh chuẩn hóa không hề chạy với chuỗi quá dài.
  select case
    when char_length(p_text) > 4000 then p_text
    else nullif(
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
    )
  end;
$$;

-- Header IP có phần do client tự gửi được (x-forwarded-for, x-real-ip) và được đọc khi đang giữ khóa tạo danh
-- sách, nên ngưỡng 4000 ở trên vẫn là thừa: địa chỉ IP dài nhất chỉ vài chục ký tự. Khác bản trước đúng một
-- chỗ: cắt còn 100 ký tự trước khi xử lý.
create or replace function places.client_key()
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
    select places.clean(left(split_part(h.value, ',', 1), 100))
      into v_ip
      from jsonb_each_text(v_headers) as h(key, value)
     where lower(h.key) in ('cf-connecting-ip', 'x-forwarded-for', 'x-real-ip')
       and places.clean(left(split_part(h.value, ',', 1), 100)) is not null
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

-- Dưới ngưỡng, một title 4000 ký tự dấu tổ hợp vẫn tốn hàng chục mili giây CPU để chuẩn hóa. Bản trước làm việc đó
-- khi đang giữ khóa tạo danh sách chung, mà lần bị từ chối không chiếm chỗ trong giới hạn tạo: gọi lặp mãi là mọi
-- người khác phải xếp hàng. Khác bản trước đúng một chỗ: chuẩn hóa title trước khi lấy khóa. Chuỗi, lỗi và thứ tự
-- báo lỗi (giới hạn tạo trước tên) giữ nguyên.
create or replace function public.pl_create_list(p_title text, p_token text)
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

  -- Phần tốn CPU, làm khi chưa giữ khóa. Chưa báo lỗi ở đây.
  v_title := places.clean(p_title);

  -- Mọi lần tạo chạy lần lượt để đếm giới hạn rồi ghi không bị chen. Phải dò gửi lại lần nữa sau khi có
  -- khóa: lần gửi lại chạy song song với lần đầu sẽ thấy danh sách lần đầu vừa commit.
  perform pg_advisory_xact_lock(hashtextextended('callone.places.create_list', 0));
  v_replay := places.replay_create(p_token);
  if v_replay is not null then
    return v_replay;
  end if;

  perform places.take_create_slot();
  -- req_text gọi clean lần nữa: trên chuỗi đã chuẩn hóa thì chỉ còn một lượt tuyến tính, kết quả không đổi.
  v_title := places.req_text(v_title, 'title', 80);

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

-- Khối phân quyền như cuối migration tạo module: migration đụng tới schema places thì lặp lại.
revoke all on all tables    in schema places from public, anon, authenticated;
revoke all on all sequences in schema places from public, anon, authenticated;
revoke all on all functions in schema places from public, anon, authenticated;
