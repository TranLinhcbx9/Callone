# Hợp đồng API: module Học tiếng Anh (english), phiên bản 1

Nguồn sự thật cho SQL và client của phần đồng bộ tiến độ. Thiết kế: [2027-01-01-accounts-design.md](../superpowers/specs/2027-01-01-accounts-design.md). Đổi hợp đồng thì hỏi chủ repo trước.

## 1. Quyền

- Chỉ `authenticated`. `anon` không có quyền execute (PostgREST trả lỗi quyền, mã `42501`).
- Người dùng lấy từ `auth.uid()`. Không hàm nào nhận user id từ client.
- Bảng nằm trong schema `english`, `anon` và `authenticated` không có USAGE, RLS bật và không có policy.

## 2. Bảng `english.state`

`(user_id uuid → auth.users on delete cascade, key text, data jsonb, rev integer, updated_at timestamptz)`, khóa chính `(user_id, key)`.

`key` là một trong: `progress`, `words`, `settings`, `days`, `talk`, `phrases`, `listen`, `dictation`, `speak`, `quick`. Server không đọc hiểu `data`; việc gộp do client làm.

## 3. Hàm

### `public.en_get_state() returns jsonb`, stable
```json
{ "v": 1, "keys": { "days": { "data": ["2027-01-01"], "rev": 1 } } }
```
Chỉ có các khóa đã ghi. Chưa có gì: `"keys": {}`.

### `public.en_save_state(p_key text, p_data jsonb, p_expected_rev integer) returns jsonb`
Trả `{ "v": 1, "rev": <int> }`.

- `p_expected_rev` 0 nghĩa là chưa có, ghi mới với `rev` 1. Đúng `rev` hiện tại: ghi, `rev + 1`.
- Lệch `rev`: nếu `data` trên server đúng bằng `p_data` (so theo jsonb) thì coi là gửi lại và trả `rev` hiện tại. Không thì `EN_CONFLICT`; client kéo về, gộp, đẩy lại.

## 4. Lỗi

`message` là mã lỗi, không có `details`.

| Mã | HTTP | Khi nào |
|---|---|---|
| `EN_AUTH_REQUIRED` | 401 | JWT không có người dùng |
| `EN_INVALID` | 422 | Khóa ngoài danh sách; `p_data` null (kể cả JSON `null`); `p_expected_rev` null hoặc âm |
| `EN_LIMIT` | 422 | `octet_length(p_data::text)` lớn hơn 500000 |
| `EN_CONFLICT` | 409 | Lệch `rev` và nội dung khác |

## 5. Test database

`supabase/tests/database/18_english_state.test.sql`.
