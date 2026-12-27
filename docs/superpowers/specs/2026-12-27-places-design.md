# Thiết kế: module Quán ăn

Ngày: 2026-12-27. Trạng thái: **đã duyệt** ngày 2026-12-27. Sau khi duyệt có chỉnh mục 3 và 4 theo kết quả soi bảo mật; hợp đồng chi tiết ở [places-api.md](../../contracts/places-api.md).

Chỗ ghi (mình đề xuất) là quyết định người viết thiết kế tự đưa ra.

## 1. Để làm gì

Lưu các quán đã ăn và muốn thử kèm ghi chú của riêng mình, rồi gửi bạn bè một link chỉ xem để khi tới một thành phố họ biết ăn ở đâu. Đây là danh sách cá nhân của chủ app. Module mới của Callone, cạnh Chia tiền và Nhật ký.

## 2. Mục tiêu

- Thêm một quán ngay tại bàn, bằng một tay, trong khoảng nửa phút. Chỉ bắt buộc tên và thành phố.
- Người nhận link chọn được quán ngay trên danh sách: điểm, món nên gọi, mức giá.
- Xem được đánh giá Google Maps của từng quán.
- Người xem không sửa được gì, và không thấy quán chủ chưa muốn chia sẻ.

**Không làm ở bản này:** lưu hay xếp hạng theo sao Google; người khác thêm quán vào danh sách của chủ; trang công khai cho người lạ; đăng nhập; API có key của Google; cào dữ liệu từ Google Maps; ảnh món.

**Để sau:** "Hôm nay ăn gì?" bốc ngẫu nhiên (mình đề xuất dời); gửi thẳng từ app Google Maps vào (Android); bản đồ các quán và sắp theo "gần mình"; link mở sẵn một thành phố; người xem chép quán về danh sách của họ; nhập danh sách đã lưu từ Google Maps; nối sang Chia tiền; đọc được khi mất mạng; xuất file sao lưu.

**Làm xong mà vẫn là thất bại nếu:** người xem thấy sao của quán khác mà tưởng là đúng; người xem sửa hay xóa được; mất chữ đang gõ khi chuyển qua Google Maps rồi quay lại; chủ mất danh sách mà chưa từng được nhắc giữ link sửa; Chia tiền hay Nhật ký bị đổi hành vi.

## 3. Chức năng

### 3.1 Trang module (`/places`)

- "Danh sách của bạn" (máy này giữ link sửa) và "Được gửi cho bạn" (link xem đã mở). Một danh sách có cả hai link thì chỉ hiện ở phần đầu.
- Nút chính "Tạo danh sách". Nút phụ "Dán link" để thêm link sửa hay link xem nhận từ nơi khác. App đã cài trên iPhone không dùng chung bộ nhớ với Safari nên cần nút này.

### 3.2 Hai link

- **Link sửa** và **link xem** khác nhau. Mở link nào thì có quyền của link đó.
- Mở link sửa xong, app lưu khóa trên máy rồi đổi thanh địa chỉ sang đường dẫn không chứa khóa. Chủ có bấm nút Chia sẻ của trình duyệt cũng không gửi nhầm quyền sửa.
- Tạo danh sách xong, nhắc ngay "Giữ link sửa này": sao chép hoặc gửi cho chính mình. Lời nhắc còn hiện cho tới khi bạn đã sao chép hoặc gửi link. Mất link sửa là mất quyền sửa, không khôi phục được.
- Menu chia sẻ (chỉ chủ): "Gửi link xem" là nút chính. "Link sửa của bạn" để tách riêng, kèm cảnh báo. "Đổi link xem" (link xem cũ hết dùng). "Đổi link sửa" (đổi cả hai link).
- Chủ còn đổi được tên và xóa được danh sách (hỏi lại trước khi xóa).

### 3.3 Trang danh sách

- Lọc theo thành phố, buổi (sáng, trưa, chiều, tối, khuya) và nhãn. Tìm không cần dấu trong tên, món, nhãn, ghi chú, địa chỉ.
- Mỗi dòng: tên, điểm chủ chấm, món nên gọi, mức giá, tháng ăn gần nhất ("ăn 03/2026"). Trang ghi rõ điểm này là của chủ danh sách, không phải sao Google.
- Chủ: có thêm hai tab "Đã ăn" và "Muốn thử", nhãn "Đang ẩn" trên quán đã ẩn, nút "Thêm quán". Quán mới thêm hay mới sửa nằm trên.
- Người xem: chỉ thấy quán **Đã ăn** và **không bị ẩn**, điểm cao trước rồi tới tháng ăn gần hơn (mình đề xuất). Server không gửi các quán còn lại về máy người xem.

### 3.4 Thêm và sửa quán

| Trường | Bắt buộc | Ghi chú |
|---|---|---|
| Tên | Có | Đang gõ mà giống quán đã có thì gợi ý mở quán đó |
| Thành phố | Có | Chọn từ danh sách điểm đến quen gọi (Đà Nẵng, Hội An, Đà Lạt…), gõ thêm được. Điền sẵn thành phố lần trước. "da nang", "ĐN" gộp về "Đà Nẵng"; "Sài Gòn", "HCM" gộp về "TP.HCM" |
| Đã ăn hay Muốn thử | Có | Mặc định Đã ăn |
| Điểm của bạn | Không | 1 đến 5 |
| Món nên gọi | Không | |
| Mức giá một người | Không | Năm mức: dưới 30k, 30–60k, 60–120k, 120–250k, trên 250k (mình đề xuất: bấm một cái, đỡ gõ số) |
| Buổi | Không | Chọn nhiều |
| Nhãn | Không | Bún phở, cà phê, nhậu… gõ thêm được |
| Địa chỉ | Không | Có địa chỉ mới bật được thẻ Google |
| Link Google Maps | Không | Dán cả đoạn chia sẻ cũng được, app lấy ra link. Chỉ nhận link mở địa điểm của Google Maps, không nhận link chỉ đường |
| "Mình đang ở đây" | Không | Lấy tọa độ điện thoại, hiện điểm và sai số để xác nhận rồi mới lưu; sai số trên 100 m thì không nhận. Ghi rõ người xem link cũng thấy điểm này |
| Tháng ăn gần nhất | Không | Tự điền tháng này khi chọn Đã ăn |
| Ghi chú | Không | Mẹo, ví dụ "đi sớm, trưa là hết". Ô ghi rõ "người xem link sẽ thấy" |
| Ẩn khỏi link xem | | Mặc định tắt |

- Đang gõ thì giữ bản nháp trên máy, để chuyển qua Google Maps chép link rồi quay lại không mất.
- Lưu lỗi (mất mạng) thì chữ giữ nguyên, bấm lại không tạo quán trùng.
- Xóa quán thì hỏi lại.

### 3.5 Trang quán

- Thông tin chủ ghi ở trên; phần của Google tách riêng ở dưới.
- **"Xem trên Google Maps":** mở link đã dán; không có thì tìm theo tên, địa chỉ, thành phố.
- **"Chỉ đường":** tới tọa độ đã lưu; không có thì tới tên, địa chỉ, thành phố.
- **"Gửi quán này"** (quán đã ăn và không ẩn): gửi link xem mở thẳng quán đó (mình đề xuất).
- **Thẻ Google Maps** (chỉ khi quán có địa chỉ):
  - Chủ bấm "Xem thử thẻ" thì thẻ mới tải, rồi chọn "Đúng quán" hay "Sai quán".
  - Đã chọn "Đúng quán" thì thẻ hiện cho cả chủ và người xem.
  - Sửa tên, địa chỉ hay thành phố thì phải xác nhận lại.
  - Chủ tắt được thẻ đã bật bất cứ lúc nào bằng "Ẩn thẻ".
  - Thẻ do Google vẽ: app không đọc và không lưu gì trong đó. Dưới thẻ có câu nhắc xem tên trên thẻ có đúng quán không.

## 4. Cách làm

### 4.1 Module

- Id `places`, đường dẫn `/places`, tên hiển thị "Quán ăn" (mình đề xuất: id theo ô "Địa điểm" đã có trong mockup). `access: 'public'`, `status: 'ready'`, theo [mục Thêm module mới](../../architecture.md).
- Link chia sẻ có dạng `/places/l/<token>`, giống Chia tiền. Người xem ở lại đường dẫn đó. Chủ được chuyển sang `/places/m/<id danh sách>`, là đường dẫn không chứa khóa.
- Dữ liệu ở Supabase, schema `places`, client chỉ gọi `public.pl_*`. Viết `docs/contracts/places-api.md` trước khi viết SQL.

### 4.2 Hai khóa

- Link sửa là token 24 ký tự do client sinh, như token nhóm của Chia tiền.
- **Link xem được server tính ra từ link sửa** (mình đề xuất), bằng SHA-256 kèm số lần đổi. Máy nào giữ link sửa cũng lấy lại được link xem, từ link xem không suy ngược ra link sửa được, và database vẫn chỉ lưu sha256 của cả hai.
- Mọi token từng cấp được giữ trong một sổ riêng và không bao giờ cấp lại. Nếu không, người cầm link xem có thể đăng ký chính nó làm link sửa của một danh sách khác, hoặc "hồi sinh" link đã đổi.
- "Đổi link xem" tăng số lần đổi. "Đổi link sửa" sinh token sửa mới, kéo theo link xem mới.
- Token mới được ghi xuống máy trước khi gọi server, để mất phản hồi không mất đường vào.

### 4.3 Bảng

`places.lists`, `places.tokens` (sổ token) và `places.places`; cột và ràng buộc ở mục 3 của hợp đồng. Khóa chính của quán là (danh sách, id), nên danh sách này không bao giờ đụng được quán của danh sách khác.

Tối đa 500 quán một danh sách, 20 000 quán toàn hệ thống (đổi được trong `places.settings`), để không ai làm đầy database dùng chung với Chia tiền.

### 4.4 Hàm

| Hàm | Gọi bằng | Việc |
|---|---|---|
| `pl_create_list` | Chưa có link | Tạo danh sách. Gửi lại cùng token trả đúng danh sách đã tạo. Giới hạn 5 lần mỗi client và 100 toàn hệ thống trong 10 phút, như Chia tiền |
| `pl_get_list` | Sửa hoặc xem | Trả quyền, tên danh sách, các quán. Quyền xem bị lọc như mục 3.3. Quyền sửa nhận thêm view_version |
| `pl_get_lists` | Nhiều token | Tóm tắt cho trang module |
| `pl_save_place`, `pl_delete_place` | Sửa | Thêm hoặc ghi đè theo id. Đổi tên, địa chỉ, thành phố thì tắt map_card_ok |
| `pl_set_map_card` | Sửa | Bật, tắt thẻ cho một quán |
| `pl_rename_list`, `pl_delete_list` | Sửa | |
| `pl_rotate_view`, `pl_rotate_edit` | Sửa | Đổi link, gửi lại an toàn |

Token sai, đã đổi, hay dùng link xem để ghi đều trả cùng một lỗi `PL_LIST_NOT_FOUND`. Người xem không nhận thời điểm tạo hay sửa. Hai máy cùng sửa một quán thì máy lưu sau được báo để xem lại, không đè im lặng (nếu đè, một bản nháp cũ có thể mở lại quán đã ẩn). Chữ ký đầy đủ ở [hợp đồng](../../contracts/places-api.md).

### 4.5 Thẻ Google Maps

- Địa chỉ khung: `https://www.google.com/maps/embed?origin=mfe&pb=!1m2!2m1!1s<truy vấn>`, truy vấn là "tên, địa chỉ, thành phố" đã mã hóa, bỏ ký tự `!` vì đó là dấu ngăn trong `pb`.
- Google chỉ hiện sao khi khung rộng từ khoảng 400px: dựng khung 400×400 rồi thu nhỏ bằng CSS cho vừa cột. Cột rộng hơn 400px thì để rộng thật.
- `sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"`, `loading="lazy"`.
- **Không đặt `referrerpolicy` trên khung.** Đường dẫn trang chứa token bí mật; giữ `no-referrer` chung thì Google không nhận được nó.

### 4.6 Đổi cấu hình bảo mật, đúng hai chỗ

1. CSP: thêm `frame-src https://www.google.com/maps/embed` (bạn đã đồng ý).
2. Permissions-Policy: `geolocation=()` thành `geolocation=(self)`, cho nút "Mình đang ở đây" (**cần bạn đồng ý khi duyệt**).

Ghi cả hai ngoại lệ vào `AGENTS.md` và bảng header trong `docs/architecture.md`.

### 4.7 Các cách đã cân nhắc

| Lấy đánh giá Google | Được | Mất | Kết quả |
|---|---|---|---|
| Places API | Sao và vài đánh giá ngay trong app | Google cấm dùng ở Việt Nam | Loại |
| Nút mở Google Maps | Cách chính thức, miễn phí, đủ đánh giá | Phải bấm ra ngoài | **Chọn**, là cách chính |
| Thẻ Maps nhúng không key | Thấy sao ngay trong app | Cách nhúng theo tên không có trong tài liệu, có thể nhầm quán, phải nới CSP | **Chọn**, là phần thêm (bạn chọn) |

| Lưu ở đâu | Được | Mất | Kết quả |
|---|---|---|---|
| Trên máy | Gọn nhất | Không chia sẻ được | Loại |
| Google Drive, như Nhật ký | Dữ liệu nằm trong tài khoản của bạn | Chia sẻ rắc rối, phải đăng nhập | Loại |
| Supabase và link bí mật, như Chia tiền | Chia sẻ bằng link, không đăng nhập | Mất link sửa là mất quyền | **Chọn** |

## 5. Ràng buộc

- [Google Maps Platform cấm](https://cloud.google.com/maps-platform/terms/maps-prohibited-territories) app phát hành ở Việt Nam dùng API của họ. Không có API key, không Places, không Maps JavaScript.
- Theo [AGENTS.md](../../../AGENTS.md) và [ui-spec](../../design/ui-spec.md). Không thêm thư viện.
- **Module Nhật ký đang được làm trong cùng thư mục** và sửa các file chung (`registry.ts`, `.oxlintrc.json`, `vercel.json`, `e2e/pwa.spec.ts`, tài liệu). Chỉ bắt đầu code sau khi Nhật ký đã commit (mình đề xuất).
- Bỏ dấu để tìm (`normalizeSearch`) và sinh token (`newGroupToken`) đang nằm trong `bill-split`, module khác không import được.

## 6. Việc bạn phải làm

- Không cần Google Cloud, không cần key.
- Đẩy migration lên Supabase (`npm run db:push`) và đưa lên production khi bạn muốn. Agent không tự làm hai việc này.
- Thử trên điện thoại thật: thẻ có hiện sao không (Android và iPhone), nút "Mình đang ở đây", mở link xem từ trong Zalo hay Messenger.

## 7. Rủi ro và giới hạn

- Cách nhúng theo tên không có trong tài liệu Google: ngưỡng 400px hay địa chỉ khung có thể đổi bất cứ lúc nào. Hỏng thì vẫn còn hai nút.
- [Điều khoản Google Maps cho người dùng](https://www.google.com/help/terms_maps/) cấm tạo sản phẩm mới dựa trên Google Maps. App chủ yếu là dữ liệu chủ tự ghi nên rủi ro được đánh giá là thấp, nhưng đó là cách hiểu, không chắc chắn.
- Đã chọn "Đúng quán" mà sau này quán đóng hay đổi tên, thẻ có thể hiện quán khác.
- Mở trang quán có thẻ là trình duyệt gọi Google: Google biết IP và quán đang xem, và nhận ra tài khoản Google nếu trình duyệt còn cho cookie bên thứ ba.
- Safari trên iPhone (khi chưa cài app ra màn hình chính) xóa dữ liệu lưu sau 7 ngày không mở trang: mất danh sách đã lưu, phải dán lại link.
- Ai đã cài Callone mở link `/places` lần đầu có thể gặp "Không tìm thấy trang" cho tới khi bấm "Cập nhật".
- Ai có link xem đều xem được; ai có link sửa đều xóa được. Lộ thì đổi link.
- Supabase gói Free tạm dừng sau khoảng 7 ngày không ai dùng.

## 8. Thế nào là xong

- Trên điện thoại thật: tạo danh sách, thêm quán tại chỗ, gửi link xem sang máy khác.
- Máy nhận chỉ thấy quán Đã ăn không ẩn, không có nút sửa. Gọi hàm ghi bằng link xem bị từ chối.
- Thẻ hiện sao khi cột hẹp hơn 400px.
- e2e: các trang `/places` không vi phạm CSP, request tới google.com không mang Referer.
- pgTAP: quyền, lọc quán cho người xem, đổi link, giới hạn.
- `npm run check` và `npm run build` sạch. Chia tiền và Nhật ký không đổi.

## 9. Để người làm quyết

Tổ chức code và component; câu chữ thông báo; giao diện chi tiết theo ui-spec; form là trang riêng hay hộp thoại; danh sách thành phố cụ thể; chuyển hàm dùng chung vào `shared/` hay viết riêng.
