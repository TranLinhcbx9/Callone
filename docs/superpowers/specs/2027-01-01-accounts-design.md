# Tài khoản Google: thiết kế (đã duyệt 01/01/2027)

## Mục tiêu

Đăng nhập Google để dữ liệu đi theo người dùng, và chia module thành 4 type để thêm app mới chỉ cần chọn type.

| `access` | Chưa đăng nhập | Đăng nhập | Module |
|---|---|---|---|
| `open` | Xem được dữ liệu công khai | Thêm và sửa phần của mình | `places` |
| `link` | Cần link bí mật | Như cũ | `bill-split` |
| `personal` | Dùng được, không lưu | Lưu và đồng bộ | `english` |
| `private` | Màn khóa | Dùng được | `journal` |

Type không bảo vệ dữ liệu: quyền thật nằm ở hàm database.

## Quyết định

- Đăng nhập: Supabase Auth, Google, PKCE. Đã cân nhắc: lưu vào Drive appData (không cần database nhưng token chỉ sống 1 giờ, không tự đồng bộ được). Đã chọn Supabase.
- Nhật ký vẫn xin quyền Drive riêng như cũ, chỉ thêm màn khóa.
- Chia tiền không đổi, danh sách nhóm đã mở không đồng bộ.
- Không đẩy migration lên cloud, không deploy trong đợt này.

## Nền chung (đã viết)

`shared/lib/auth.ts` (`authStore`, `signInWithGoogle`, `completeSignIn`, `signOut`, `AUTH_CALLBACK_PATH`), `shared/hooks/useAuth.ts`, `shared/lib/accountOwner.ts` (`getOwnerId`, `setOwnerId`, `clearOwnerId`), `AccountHooks` và `loadAccountHooks` trong `shared/types/module.ts`.

Luật chủ máy:
- Đăng nhập xong app gọi `setOwnerId(id)` rồi mới `onSignedIn`.
- Nếu `getOwnerId()` khác tài khoản vừa đăng nhập: gọi `onSignOut` của mọi module trước.
- Đăng xuất: hỏi nếu có `unsavedWarning`, gọi `onSignOut` mọi module, `clearOwnerId`, `signOut`, rồi phát `window.dispatchEvent(new StorageEvent('storage', { key: null }))` để mọi store đọc lại. Đăng nhập cũng phát sự kiện này sau `setOwnerId`.
- Phiên hết hạn không xóa gì: dữ liệu vẫn lưu trên máy, chỉ ngừng đồng bộ.

## Học tiếng Anh

- `getOwnerId() === null`: store đọc ghi vào bộ nhớ, không đụng localStorage. Dữ liệu cũ trên máy được giữ nguyên, lần đăng nhập đầu đưa lên tài khoản. Trang chủ module hiện lời mời đăng nhập.
- Đồng bộ 10 khóa: `progress words settings days talk phrases listen dictation speak quick`. Không đổi hình dạng khóa nào.
- Gộp 3 bên (bản gốc lần đồng bộ trước, trên máy, trên server). Một bên đổi thì lấy bên đó; cả hai đổi thì lấy máy; không có bản gốc thì lấy hợp của hai bên, trùng thì lấy máy. Đơn vị gộp: `progress`, `phrases`, `talk`: từng id. `words`: từng id. `days`: tập. `settings`: từng trường, `disabledTopics` là tập. `listen.missed`: tập. `quick`: từng trường, `missed` là tập. `speak`: `done` từng id, `again` là tập, cờ từng trường. `dictation`: `mode`, `drafts` từng id, `done` từng id.
- Bản gốc lưu ở `callone:english:sync`. Đẩy lên 3 giây sau lần ghi cuối, khi ẩn app và khi có mạng lại; kéo về khi mở app và khi quay lại app.
- Đăng xuất: đẩy nốt, xóa mọi khóa `callone:english:*`. Còn phần chưa đẩy được thì `unsavedWarning` báo.

### API (`english` schema, chỉ `authenticated`)

- `public.en_get_state() → { "v": 1, "keys": { "<key>": { "data": <json>, "rev": <int> } } }`
- `public.en_save_state(p_key text, p_data jsonb, p_expected_rev integer) → { "v": 1, "rev": <int> }`. `p_expected_rev` 0 nghĩa là chưa có. Lệch rev: nếu `data` trên server đúng bằng `p_data` thì coi là gửi lại và trả rev hiện tại, không thì `PT409 EN_CONFLICT`. Khóa ngoài 10 khóa trên hoặc `p_data` null: `PT422 EN_INVALID`. `octet_length(p_data::text) > 500000`: `PT422 EN_LIMIT`. Chưa đăng nhập: `PT401 EN_AUTH_REQUIRED`.

Bảng `english.state(user_id uuid references auth.users on delete cascade, key text, data jsonb, rev integer, updated_at timestamptz, primary key (user_id, key))`.

## Quán ăn

- `places.profiles(user_id uuid pk → auth.users on delete cascade, name text 1..80, avatar_url text null ≤500 và bắt đầu bằng https://, visibility text 'public'|'private' default 'public', created_at, updated_at)`.
- `places.lists.owner_id uuid null → auth.users on delete set null`.
- Hồ sơ công khai: mọi người thấy tên, ảnh, quán đã ăn và không ẩn. Không lộ email. Hồ sơ riêng tư: chỉ người có link xem thấy, như trước.
- Danh sách cũ chỉ vào hồ sơ khi chủ đăng nhập và bấm nhận, có báo rõ sẽ công khai nếu hồ sơ công khai.
- Chủ sửa trên máy khác: mọi hàm `pl_*` nhận `p_token` được nhận thêm **id danh sách** khi người gọi đăng nhập và là `owner_id`. Snapshot khi đó có `view_token: null`. `pl_rotate_view` và `pl_rotate_edit` không nhận id (PL_LIST_NOT_FOUND). Database vẫn chỉ lưu hash của token.
- Người giữ link sửa vẫn sửa được như cũ.

### API thêm và đổi

| Hàm | Quyền | Trả |
|---|---|---|
| `pl_create_list(p_title, p_token)` | đổi: chỉ `authenticated`, gán `owner_id` | như cũ |
| `pl_upsert_profile()` | authenticated. Tên, ảnh lấy từ `auth.jwt() -> 'user_metadata'` (`full_name`/`name`, `avatar_url`/`picture`), không đổi `visibility` | `{v:1,user_id,name,avatar_url,visibility}` |
| `pl_set_visibility(p_visibility text)` | authenticated | như trên |
| `pl_claim_list(p_token text)` | authenticated, cần token sửa. Chưa có chủ hoặc chủ là mình; của người khác thì `PT409 PL_CONFLICT` detail `{"entity":"list"}` | snapshot role edit |
| `pl_my_lists()` | authenticated | `{v:1,lists:[{id,title,place_count}]}` |
| `pl_public_profiles()` | anon, authenticated. Hồ sơ công khai có ≥1 quán công khai, tối đa 200, mới cập nhật trước | `{v:1,profiles:[{user_id,name,avatar_url,place_count,cities:[..]}]}` |
| `pl_public_profile(p_user_id uuid)` | anon, authenticated. Không có hoặc riêng tư: `PL_LIST_NOT_FOUND` | `{v:1,profile:{user_id,name,avatar_url},places:[<quán dạng người xem>]}` |

Chưa đăng nhập mà gọi hàm cần đăng nhập: anon không có quyền execute. Tổng số hàm `pl_*` thành 16.

### Giao diện

- `/places`: phần "Mọi người" (hồ sơ công khai, của mình có nhãn "Bạn") rồi tới danh sách của mình và được gửi như cũ.
- `/places/u/:userId` và `/places/u/:userId/p/:placeId`: chỉ xem, dùng lại component người xem.
- Đăng nhập rồi: công tắc "Hồ sơ công khai" (mặc định bật). Chưa đăng nhập: nút Tạo danh sách đổi thành lời mời đăng nhập.
- Danh sách mở bằng tài khoản ẩn phần link xem và đổi link; hiện "Chia sẻ hồ sơ".

## App

- Nút tài khoản ở Home (điện thoại) và thanh bên (desktop): đăng nhập, hoặc ảnh, tên, đăng xuất.
- `/auth/callback` đổi code rồi quay về trang cũ; lỗi thì báo và cho về trang chủ.
- `ModuleGate`: `private` chờ lúc `loading`, hiện nút đăng nhập khi `signed-out`. Không khóa nếu `getOwnerId()` còn (offline, phiên hết hạn).
- CSP: thêm `https://lh3.googleusercontent.com` vào `img-src` (ảnh đại diện).
- Nhật ký: đăng xuất xóa phiên Google, tài khoản nhớ, nháp; còn nháp hoặc đoạn chờ thì cảnh báo.

## Chủ repo làm tay

Bật Google provider trên Supabase (Client ID và secret), thêm `https://<project>.supabase.co/auth/v1/callback` vào redirect URI của Google, thêm `<origin>/auth/callback` vào Redirect URLs của Supabase, `db:push`, deploy, thử trên iPhone.
