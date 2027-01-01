# Hợp đồng API: module Quán ăn (places), phiên bản 2

Nguồn sự thật cho SQL và client. Thiết kế: [2026-12-27-places-design.md](../superpowers/specs/2026-12-27-places-design.md), tài khoản [2027-01-01-accounts-design.md](../superpowers/specs/2027-01-01-accounts-design.md). Mẫu về cách viết hàm, lỗi và quyền: [bill-split-api.md](bill-split-api.md). Đổi hợp đồng thì hỏi chủ repo trước.

## 1. Mô hình truy cập

- Mỗi danh sách có hai khóa: **token sửa** (đọc và ghi) và **token xem** (chỉ đọc, bị lọc). Dùng link không cần đăng nhập. Đăng nhập chỉ cần để tạo danh sách, quản lý hồ sơ và làm chủ (mục 1a).
- Token gồm 24 ký tự base64url, mẫu `^[A-Za-z0-9_-]{24}$`. Token sửa do client sinh (18 byte từ `crypto.getRandomValues`), bắt buộc truyền, server không tự sinh.
- **Token xem do server tính từ token sửa**, không lưu ở đâu dạng gốc:
  `substr(translate(encode(sha256(convert_to('callone:places:view:' || <view_version> || ':' || <token_sua>, 'UTF8')), 'base64'), '+/', '-_'), 1, 24)`.
  Người gọi bằng token sửa nhận `view_token` trong snapshot.
- Database chỉ lưu `sha256(convert_to(token, 'UTF8'))`, trong **sổ token** `places.tokens`. Mọi hash từng cấp (sửa lẫn xem) ở lại sổ mãi mãi, kể cả sau khi đổi link hay xóa danh sách. Vì vậy một token đã từng tồn tại không bao giờ được cấp lại cho bất cứ việc gì.
- Token sai định dạng, không tồn tại, đã đổi, danh sách đã xóa, **hoặc token xem dùng cho hàm ghi** đều trả cùng một lỗi `PL_LIST_NOT_FOUND`.
- Client luôn gọi bằng POST (mặc định của `supabase.rpc`).
- `id` của danh sách không phải bí mật: một mình nó không cho quyền gì (mục 1a).

### 1a. Tài khoản và chủ danh sách

- Danh sách có thể có chủ (`owner_id`): người tạo, hoặc người nhận bằng `pl_claim_list`.
- Mọi hàm nhận `p_token` (trừ `pl_create_list`, `pl_claim_list`, `pl_rotate_view`, `pl_rotate_edit`) và các phần tử của `pl_get_lists` nhận thêm **id danh sách**, chỉ khi người gọi đã đăng nhập và là chủ. Quyền khi đó là `edit`, `view_token` trong snapshot là `null` (database không có token gốc). Mọi trường hợp khác: `PL_LIST_NOT_FOUND`, `pl_get_lists` bỏ qua.
- Người giữ link sửa vẫn sửa, đổi link, xóa được như cũ. Đổi link sửa không đổi chủ.
- `pl_claim_list` cần token sửa: ai giữ link sửa của một danh sách chưa có chủ đều nhận được, và nhận rồi thì đổi link không gỡ được quyền của họ.
- Hồ sơ `public` (mặc định): ai cũng thấy tên, ảnh và các quán **đã ăn, không ẩn** của mọi danh sách người đó làm chủ. Hồ sơ `private`: chỉ người có link thấy. Không hàm nào trả email, và hàm công khai không trả id danh sách, token hay thời điểm.
- Tên và ảnh hồ sơ lấy từ `user_metadata` của JWT, người dùng tự sửa được: đừng coi là danh tính đã xác minh.

## 2. Bố cục database

Schema `places` chứa bảng và hàm nội bộ, không lộ qua API. `public` chỉ có 16 hàm `pl_*`. Quy tắc quyền, RLS, `security definer`, `set search_path = ''`, `revoke` rồi `grant`, không overload, khối `revoke all` cuối migration: như mục 2 của hợp đồng Chia tiền. `pl_get_list`, `pl_get_lists`, `pl_my_lists`, `pl_public_profiles` và `pl_public_profile` khai báo `stable`.

Module không gọi hàm của schema `bill_split`: hàm cắt chuỗi, raise lỗi, khóa client được viết riêng trong schema `places`.

## 3. Bảng

Chuỗi được chuẩn hóa NFC rồi cắt ký tự trắng hai đầu (định nghĩa ký tự trắng như mục 3 của hợp đồng Chia tiền). Rỗng sau khi cắt: trường bắt buộc báo `required`, trường tùy chọn lưu `null`.

Chuỗi gửi lên dài hơn 4000 ký tự không được chuẩn hóa hay cắt trắng, server từ chối thẳng (`too_long` hoặc `format`). Không trường nào dài tới vậy; ngưỡng này chặn kiểu chuỗi làm `normalize` chạy không ngắt được.

### `places.lists`
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | uuid | Khóa chính, `gen_random_uuid()` |
| `title` | text | 1 tới 80 |
| `view_version` | integer | Mặc định 1 |
| `last_rotate_op` | uuid | Null. Mã của lần đổi link xem gần nhất |
| `owner_id` | uuid | Null. Tới `auth.users`, `on delete set null` |
| `created_at`, `updated_at` | timestamptz | `now()` |
| `deleted_at` | timestamptz | Null. Xóa mềm |

### `places.profiles`
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `user_id` | uuid | Khóa chính, tới `auth.users`, `on delete cascade` |
| `name` | text | 1 tới 80 |
| `avatar_url` | text | Null hoặc bắt đầu `https://`, tối đa 500 |
| `visibility` | text | `public` (mặc định) hoặc `private` |
| `created_at`, `updated_at` | timestamptz | `now()` |

### `places.tokens`
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `hash` | bytea | Khóa chính |
| `list_id` | uuid | Tới `lists`, `on delete set null` (xóa cứng danh sách vẫn giữ hash) |
| `kind` | text | `edit` hoặc `view` |
| `retired_at` | timestamptz | Null là còn sống |
| `created_at` | timestamptz | `now()` |

Mỗi danh sách chưa xóa có đúng một token sửa sống và một token xem sống.

### `places.places`
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `list_id` | uuid | Tới `lists`, `on delete cascade` |
| `id` | uuid | Client sinh. **Khóa chính `(list_id, id)`** |
| `version` | integer | Mặc định 1, tăng 1 mỗi lần sửa nội dung |
| `name` | text | 1 tới 80 |
| `city` | text | 1 tới 60 |
| `status` | text | `eaten` hoặc `want` |
| `rating` | smallint | Null hoặc 1 tới 5 |
| `dish` | text | Null hoặc tối đa 200 |
| `price_band` | text | Null hoặc `u30`, `30_60`, `60_120`, `120_250`, `o250` |
| `meal_times` | text[] | Tập con không lặp của `morning`, `noon`, `afternoon`, `evening`, `late` |
| `tags` | text[] | Tối đa 10, mỗi nhãn 1 tới 30, không trùng khi không phân biệt hoa thường |
| `address` | text | Null hoặc tối đa 200 |
| `maps_url` | text | Null hoặc hợp lệ theo mục 6, tối đa 1000 |
| `lat`, `lng` | double precision | Cùng null hoặc cùng có; lat −90 tới 90, lng −180 tới 180 |
| `visited_month` | text | Null hoặc `YYYY-MM`, năm 2000 tới 2100, tháng 01 tới 12 |
| `note` | text | Null hoặc tối đa 1000 |
| `hidden` | boolean | Mặc định false |
| `map_card_ok` | boolean | Mặc định false |
| `created_at`, `updated_at` | timestamptz | `now()` |

### `places.settings` và `places.create_log`
Như `bill_split.settings` và `bill_split.create_log`. Khóa được phép: `create_limit_client` (mặc định 5), `create_limit_global` (mặc định 100), `max_places_total` (mặc định 20000).

## 4. Snapshot

```json
{
  "v": 1,
  "role": "edit",
  "list": { "id": "uuid", "title": "Quán ruột", "view_token": "24 ký tự", "view_version": 1, "updated_at": "..." },
  "places": [
    {
      "id": "uuid", "version": 1, "name": "Bún bò cô Ba", "city": "Huế", "status": "eaten", "rating": 5,
      "dish": "bò gân", "price_band": "30_60", "meal_times": ["morning"], "tags": ["bún phở"],
      "address": "1 Lê Lợi", "maps_url": null, "lat": null, "lng": null, "visited_month": "2026-03",
      "note": null, "hidden": false, "map_card_ok": false, "created_at": "...", "updated_at": "..."
    }
  ]
}
```

**Người xem** (`"role": "view"`) nhận đúng các khóa sau, không hơn:
- `list`: `id`, `title`.
- mỗi quán: `id`, `name`, `city`, `rating`, `dish`, `price_band`, `meal_times`, `tags`, `address`, `maps_url`, `lat`, `lng`, `visited_month`, `note`, `map_card_ok`.
- chỉ gồm quán `status = 'eaten'` và `hidden = false`.

Không thời điểm, không phiên bản, không trạng thái, không cờ ẩn. `places` sắp theo `updated_at` giảm dần rồi `id` (người sửa) hoặc theo `id` (người xem, client tự sắp). Mảng rỗng là `[]`. Snapshot không chứa token sửa hay hash.

## 5. Lỗi

Raise bằng một hàm nội bộ, `errcode = 'PT' || status`, `message = code`, `detail` là JSON hoặc rỗng, như Chia tiền.

| Mã | HTTP | Khi nào | `details` |
|---|---|---|---|
| `PL_LIST_NOT_FOUND` | 404 | Mọi trường hợp token không dùng được | Rỗng |
| `PL_NOT_FOUND` | 404 | Sửa hoặc bật thẻ cho quán không còn | `{"entity":"place"}` |
| `PL_CONFLICT` | 409 | Sai `version`, hoặc nhận danh sách đã có chủ khác (không có `current_version`) | `{"entity":"place","current_version":3}` hoặc `{"entity":"list","current_version":2}` |
| `PL_INVALID` | 422 | Dữ liệu sai | `{"field":"...","reason":"..."}` |
| `PL_LIMIT` | 422 | 500 quán một danh sách (`places`) hoặc trần toàn hệ thống (`total`) | `{"limit":"places"}` |
| `PL_RATE_LIMITED` | 429 | Tạo danh sách quá nhanh | Rỗng |

`field`: `token`, `new_token`, `title`, `data`, `place_id`, `op_id`, `tokens`, `visibility`, hoặc tên khóa trong `p_data`. `reason`: `required`, `too_long`, `format`, `out_of_range`, `duplicate`, `too_many`, `id_taken`.

## 6. Link Google Maps hợp lệ

SQL và client áp cùng một luật; client còn kiểm lại bằng `new URL()` trước khi đặt vào `href`.

- Tối đa 1000 ký tự. Không ký tự trắng, không ký tự điều khiển, không `\`, không `#`.
- `https://`, host viết thường đúng một trong: `maps.app.goo.gl`, `goo.gl`, `maps.google.com`, `maps.google.com.vn`, `www.google.com`, `google.com`, `www.google.com.vn`, `google.com.vn`. Ngay sau host là `/` hoặc `?` (không userinfo, không cổng).
- `maps.app.goo.gl`: đường dẫn `/<mã>`, mã gồm `[A-Za-z0-9_-]`.
- `goo.gl`: `/maps/<mã>`.
- `maps.google.com(.vn)`: `/`, `/maps` hoặc `/maps/...`.
- `(www.)google.com(.vn)`: `/maps` hoặc `/maps/...`.
- Cấm đường dẫn bắt đầu `/maps/dir` (lộ điểm xuất phát), cấm đoạn `.` hay `..` kể cả viết `%2e`.

Lớp chặn thêm chỉ có ở client (`isDirectionsLink`): link có tham số `saddr` hay `daddr`, hoặc `/maps/dir` viết bằng `//` hay `%xx`, cũng là link chỉ đường. Client không nhận khi dán và không mở link đã lưu (tìm theo tên, địa chỉ, thành phố thay vào). SQL chưa chặn các dạng này: gọi thẳng API vẫn lưu được, và snapshot vẫn trả `maps_url` đó.

## 7. Hàm API

Tham số bắt buộc trước, `default null` sau. Hàm ghi khóa dòng danh sách `for update` rồi mới ghi, đặt `lists.updated_at`, và trả snapshot mới nhất (trừ `pl_delete_list`).

### `pl_create_list(p_title text, p_token text) returns jsonb`
Chỉ `authenticated`; người tạo thành chủ. Kiểm theo thứ tự:
1. `p_token` sai mẫu: `PL_INVALID token format`.
2. Hash của `p_token` là **token sửa còn sống** của một danh sách chưa xóa: đây là gửi lại, trả snapshot hiện tại, không xét `p_title`, không tính vào giới hạn.
3. Hash có trong sổ token dưới dạng khác (token xem, đã đổi, đã xóa): `PL_INVALID token id_taken`.
4. Giới hạn tốc độ như `bs_create_group` (khóa advisory cho các lần tạo, khóa client từ `request.headers`, chỉ lần thành công mới chiếm chỗ).
5. `title` bắt buộc, tối đa 80.
6. Ghi danh sách, token sửa, token xem (`view_version` 1). Token xem tính ra mà đã có trong sổ thì `PL_INVALID token id_taken`.

### `pl_get_list(p_token text) returns jsonb`, stable
Token sửa hoặc xem. Trả snapshot theo quyền.

### `pl_get_lists(p_tokens text[]) returns jsonb`, stable
Tối đa 50 (`PL_INVALID tokens too_many`), `null` là rỗng. Bỏ qua token không dùng được. Trả `[{ "token", "id", "role", "title", "place_count" }]`, giữ thứ tự đầu vào. `place_count` đếm **đúng tập quán mà quyền đó thấy**.

### `pl_save_place(p_token text, p_place_id uuid, p_data jsonb, p_expected_version integer default null) returns jsonb`
`p_data` là object, chỉ nhận các khóa: `name`, `city`, `status`, `rating`, `dish`, `price_band`, `meal_times`, `tags`, `address`, `maps_url`, `lat`, `lng`, `visited_month`, `note`, `hidden`. Khóa lạ: `PL_INVALID data format`. Thiếu khóa tùy chọn nghĩa là xóa giá trị đó (`meal_times`, `tags` thành `[]`, `hidden` thành false). Sai kiểu JSON: `PL_INVALID <khóa> format`. `map_card_ok` không nằm trong `p_data`.
- **Tạo** (`p_expected_version` null): id chưa có trong danh sách thì kiểm trần (`places` 500, `total`), thêm `version` 1. Id đã có: nội dung sau chuẩn hóa giống hệt thì coi là gửi lại (trả snapshot), khác thì `PL_CONFLICT`.
- **Sửa** (`p_expected_version` có giá trị): không có id thì `PL_NOT_FOUND` (không tạo lại). `version` khác: nếu `version = p_expected_version + 1` và nội dung giống hệt thì là gửi lại, trả snapshot; còn lại `PL_CONFLICT`. Đúng version: ghi, `version + 1`.
- `name`, `address` hoặc `city` đổi thì `map_card_ok = false`.

### `pl_delete_place(p_token text, p_place_id uuid) returns jsonb`
Không có thì thôi.

### `pl_set_map_card(p_token text, p_place_id uuid, p_ok boolean, p_expected_version integer) returns jsonb`
Không có quán: `PL_NOT_FOUND`. `version` khác `p_expected_version`: `PL_CONFLICT`. `p_ok` true mà `address` null: `PL_INVALID address required`. Ghi `map_card_ok`, **không tăng** `version`.

### `pl_rename_list(p_token text, p_title text) returns jsonb`

### `pl_rotate_view(p_token text, p_expected_version integer, p_op_id uuid) returns jsonb`
`view_version = p_expected_version`: cho token xem cũ nghỉ, tính token xem với version mới, lưu `last_rotate_op = p_op_id`. Khác version: nếu `last_rotate_op = p_op_id` thì là gửi lại (trả snapshot), không thì `PL_CONFLICT` (`entity: list`).

### `pl_rotate_edit(p_token text, p_new_token text) returns jsonb`
1. `p_new_token` sai mẫu hoặc bằng `p_token`: `PL_INVALID new_token format`.
2. `p_token` là token sửa sống: `p_new_token` đã có trong sổ thì `PL_INVALID new_token id_taken`. Không thì cho cả token sửa lẫn xem cũ nghỉ, thêm token sửa mới, `view_version + 1`, tính token xem mới.
3. `p_token` không còn sống: nếu nó là token sửa đã nghỉ và `p_new_token` là token sửa sống **của cùng danh sách** thì là gửi lại, trả snapshot. Còn lại `PL_LIST_NOT_FOUND`.

### `pl_delete_list(p_token text) returns void`
Cho mọi token nghỉ, đặt `deleted_at`.

### Hàm của tài khoản

Chỉ `authenticated`, trừ hai hàm hồ sơ công khai (`anon` và `authenticated`). `anon` gọi hàm cần đăng nhập thì bị từ chối quyền (`42501`).

- `pl_upsert_profile() returns jsonb`: tạo hoặc cập nhật tên, ảnh từ `auth.jwt() -> 'user_metadata'` (`full_name` rồi `name`, không có thì "Người dùng"; `avatar_url` rồi `picture`, không hợp lệ thì null). Không đổi `visibility`. Trả `{"v":1,"user_id","name","avatar_url","visibility"}`.
- `pl_set_visibility(p_visibility text) returns jsonb`: trả như trên. Chưa có hồ sơ thì tạo. Sai giá trị: `PL_INVALID visibility required|format`.
- `pl_claim_list(p_token text) returns jsonb`: cần token sửa (không nhận id, không nhận token xem). Chưa có chủ hoặc chủ là mình: gán chủ, trả snapshot `edit`. Chủ khác: `PL_CONFLICT` `{"entity":"list"}`. Gửi lại được.
- `pl_my_lists() returns jsonb`: `{"v":1,"lists":[{"id","title","place_count"}]}`, danh sách chưa xóa của mình, mới sửa trước.
- `pl_public_profiles() returns jsonb`: `{"v":1,"profiles":[{"user_id","name","avatar_url","place_count","cities":[...]}]}`. Hồ sơ công khai có ít nhất một quán công khai, tối đa 200, mới cập nhật trước. `place_count` và `cities` chỉ tính quán công khai.
- `pl_public_profile(p_user_id uuid) returns jsonb`: `{"v":1,"profile":{"user_id","name","avatar_url"},"places":[...]}`, quán đúng tập khóa của người xem (mục 4), sắp theo id. Không có hoặc riêng tư: `PL_LIST_NOT_FOUND`.

## 8. Dữ liệu mẫu, chỉ ở local

`seed.sql` thêm danh sách **Ăn gì ở Huế**, token sửa `quan-an-demo-token-2026a`, ba quán (một `want`, một ẩn), và đặt `create_limit_client`, `create_limit_global` thành 1 000 000.

## 9. Test database bắt buộc (pgTAP)

- Tập hàm `public` mà `anon` gọi được đúng bằng 12 hàm `bs_*` và 11 hàm `pl_*` (`authenticated`: 16 hàm `pl_*` và 2 hàm `en_*`); không tên nào hai chữ ký; `anon`, `authenticated` không có USAGE trên `places`.
- Người xem: đúng tập khóa ở mục 4; không thấy quán `want` hay ẩn; `pl_get_lists` đếm theo tập đã lọc; mọi hàm ghi với token xem trả `PL_LIST_NOT_FOUND`.
- Sổ token: tạo hoặc đổi sang một token xem, token đã đổi, token của danh sách đã xóa đều bị từ chối.
- Đổi link xem: link cũ chết, gửi lại cùng `p_op_id` không đổi thêm, máy cũ với version cũ nhận `PL_CONFLICT`. Đổi link sửa: cả hai link cũ chết, gửi lại cùng cặp thành công.
- `pl_save_place`: tạo, gửi lại, sửa, gửi lại lần sửa, conflict, không hồi sinh quán đã xóa, `map_card_ok` tắt khi đổi tên, địa chỉ, thành phố.
- Danh sách A không đụng được quán của B dù trùng id.
- Luật link Maps mục 6 (cả link hợp lệ lẫn link giả mạo), giới hạn 500, trần toàn hệ thống, giới hạn tạo.

- Tài khoản (`17_places_accounts`): người khác dùng id không đọc, ghi, nhận được gì; hồ sơ riêng tư và quán ẩn không lộ qua hàm công khai; nhận danh sách; xóa tài khoản.

## 10. Phía client

- Chỉ tự thử lại khi rớt mạng. `pl_create_list`, `pl_save_place`, `pl_delete_place`, `pl_rotate_view`, `pl_rotate_edit` gửi lại được với đúng tham số cũ. Token mới và `p_op_id` được ghi xuống máy trước khi gọi.
- Sau khi mở link sửa, client lưu token rồi **thay URL** bằng đường dẫn không chứa token.
- Không log token, không đưa token vào query string hay dịch vụ ngoài.
