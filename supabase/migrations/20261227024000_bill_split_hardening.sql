-- Module Chia tiền (bill-split): chặn một kiểu từ chối dịch vụ bằng chuỗi rất dài. Hợp đồng API không đổi.
--
-- normalize(..., nfc) của Postgres sắp lại dấu tổ hợp bằng thuật toán bậc hai, và vòng lặp đó không xét tín
-- hiệu ngắt: statement_timeout lẫn pg_cancel_backend đều không dừng được. clean và strip_blank chạy nó trước
-- mọi phép kiểm độ dài, nên một chuỗi vài trăm KB toàn dấu tổ hợp (chỉ cần publishable key) giữ một lõi CPU
-- hàng phút, riêng bs_create_group còn đang giữ khóa tạo nhóm của mọi người.
--
-- Vì sao 2000: trường dài nhất của Chia tiền là 500 ký tự (ghi chú khoản chi) và một ký tự NFC tách ra nhiều
-- nhất thành 4 ký tự, nên mọi giá trị còn lọt được một trường vẫn được chuẩn hóa. Thêm trường dài hơn 500 ký
-- tự thì phải nâng ngưỡng này.
--
-- create or replace giữ nguyên chủ sở hữu và quyền của hàm. Các thuộc tính khác phải khai lại đủ.

-- Đổi thứ tự thành cắt trước, chuẩn hóa sau: ký tự trắng đệm ở hai đầu dài mấy cũng được cắt như trước (cắt
-- là tuyến tính), chỉ phần còn lại mới xét ngưỡng. Hai thứ tự cho cùng kết quả vì không ký tự trắng nào ghép
-- với ký tự bên cạnh khi chuẩn hóa, và chuẩn hóa không biến ký tự khác thành ký tự trắng.
-- Phần còn lại dài quá ngưỡng thì trả nguyên dạng đã cắt, bên gọi vẫn báo too_long hoặc format như trước.
create or replace function bill_split.clean(p_text text)
returns text
language sql
immutable
security definer
set search_path = ''
as $$
  select nullif(
    case when char_length(t.v) > 2000 then t.v else normalize(t.v, nfc) end,
    ''
  )
  from (
    select regexp_replace(
      regexp_replace(
        p_text,
        '^[\u0009-\u000d\u0020\u0085\u00a0\u1680\u2000-\u200d\u2028\u2029\u202f\u205f\u2060\u3000\ufeff]+',
        ''
      ),
      '[\u0009-\u000d\u0020\u0085\u00a0\u1680\u2000-\u200d\u2028\u2029\u202f\u205f\u2060\u3000\ufeff]+$',
      ''
    ) as v
    -- offset 0: không cho Postgres gộp truy vấn con, nếu gộp thì regexp chạy hai lần.
    offset 0
  ) as t;
$$;

-- strip_blank cũng đổi thứ tự: bỏ ký tự trắng trước, chuẩn hóa sau. Nơi dùng duy nhất là số tài khoản, chỉ nhận
-- chữ và số ASCII: hai thứ tự chỉ cho kết quả khác nhau khi ký tự trắng ngăn hai ký tự ghép được với nhau, mà
-- ghép xong không bao giờ ra ASCII nên trước và sau đều báo format. Giá trị được nhận thì giống hệt.
create or replace function bill_split.strip_blank(p_text text)
returns text
language sql
immutable
security definer
set search_path = ''
as $$
  select nullif(
    case when char_length(t.v) > 2000 then t.v else normalize(t.v, nfc) end,
    ''
  )
  from (
    select regexp_replace(
      p_text,
      '[\u0009-\u000d\u0020\u0085\u00a0\u1680\u2000-\u200d\u2028\u2029\u202f\u205f\u2060\u3000\ufeff]+',
      '',
      'g'
    ) as v
    -- offset 0: không cho Postgres gộp truy vấn con, nếu gộp thì regexp chạy hai lần.
    offset 0
  ) as t;
$$;

-- Khối phân quyền như các migration trước: migration đụng tới schema bill_split thì lặp lại.
revoke all on all tables    in schema bill_split from public, anon, authenticated;
revoke all on all sequences in schema bill_split from public, anon, authenticated;
revoke all on all functions in schema bill_split from public, anon, authenticated;
