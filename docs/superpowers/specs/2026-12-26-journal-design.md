# Thiết kế: module Nhật ký

Ngày: 2026-12-26. Trạng thái: **đã duyệt** ngày 2026-12-27 (kèm màn lịch và chuỗi ngày, màn viết theo phương án A).

**Sửa ngày 2026-12-27:** thêm nút **Lưu** chỉ cất trên máy. Mỗi lần bấm thành một đoạn chờ kèm giờ viết, sửa được tới khi đã gửi lên; **Lưu vào Drive** đẩy các đoạn chờ của ngày đó. Phần này thay cho cách xử lý "không ghi trùng" ở mục 3.2: đoạn đã gửi không sửa được nữa, gửi lại thì bỏ qua nếu đã có trong file.

## 1. Để làm gì

Viết nhật ký mỗi ngày, chủ yếu trên điện thoại bằng bản Callone đã cài ra màn hình chính (PWA), và giữ lâu dài trong Google Drive của chính mình, đọc được cả khi không còn dùng app. Đây là module thứ hai của Callone, cạnh Chia tiền.

## 2. Mục tiêu

- Mở ra là viết được, lưu trong vài giây.
- Không bao giờ mất chữ đã gõ.
- Mỗi ngày một file Google Docs, xếp theo năm rồi tháng.
- Kết nối tài khoản Google ngay trong app.

**Không làm ở bản này:** sửa chữ cũ trong app, định dạng chữ, chèn hay xem ảnh trong app, tìm kiếm, nhắc viết tự động, khóa PIN, chia sẻ, đồng bộ bản nháp giữa các máy, tự lưu khi có mạng lại.

**Để sau:** tâm trạng trong ngày, "ngày này năm trước", lịch cả năm, số chữ và giờ hay viết, nút nhắc qua Google Calendar, câu gợi ý trong ô viết.

**Làm xong mà vẫn là thất bại nếu:** mất chữ đã viết; một đoạn bị ghi hai lần; ghi vào tài khoản Google khác mà người viết không biết; bạn bè đọc được nhật ký của chủ app; Chia tiền bị ảnh hưởng (đổi hành vi, hoặc nới bảo mật quanh link nhóm bí mật).

## 3. Chức năng

### 3.1 Màn viết (`/journal`)

Mở module là vào hôm nay.

Theo phương án A ("trang sổ"), ảnh mockup: [sáng](../../design/screenshots/21-journal-write-mobile-light.png), [tối](../../design/screenshots/21-journal-write-mobile-dark.png), [chưa kết nối](../../design/screenshots/23-journal-connect-mobile-light.png), [tài khoản](../../design/screenshots/26-journal-account-mobile-light.png), [lưu lỗi](../../design/screenshots/24-journal-save-error-mobile-light.png).

- **Header:** nút quay lại, nút mở màn lịch, và avatar tài khoản Google (bấm ra email và "Ngắt kết nối").

- **Chọn ngày:** mũi tên lùi/tiến và ô lịch. Không chọn được ngày tương lai. "Hôm nay" tính theo giờ Việt Nam như phần còn lại của app, nên qua nửa đêm là sang ngày mới. Muốn ghi cho hôm trước thì lùi một ngày.
- **Phần đã viết:** nội dung file Docs của ngày đó, chỉ đọc, giữ nguyên xuống dòng. Ảnh không hiện. Có đủ các trạng thái: đang tải, chưa viết gì, chưa kết nối ("Kết nối Google để xem bài đã viết"), lỗi kèm nút thử lại.
- **Ô viết thêm:** tự giãn theo chữ.
- **Nút chính:** "Lưu vào Drive", hoặc "Kết nối và lưu" khi chưa kết nối. Mờ khi ô trống.
- **Mở trong Docs:** chỉ hiện khi ngày đó đã có file.

### 3.2 Lưu

- Ngày chưa có file: app tạo thư mục còn thiếu, tạo Docs tên `dd-mm-yyyy`, dòng đầu là ngày đầy đủ, rồi tới đoạn vừa viết.
- Ngày đã có file: nối đoạn mới vào cuối. Không sửa hay xóa thứ đang có, nên ảnh và định dạng đã thêm trong Docs còn nguyên.
- Mỗi đoạn gồm một dòng giờ (`21:30`) rồi tới chữ. Viết cho ngày cũ thì dòng đó là `Viết bù 29/12, 08:15` (ngày và giờ lúc viết).
- Định dạng trong Docs: dòng ngày kiểu "Tiêu đề 1", dòng giờ kiểu "Tiêu đề 3", chữ kiểu thường. Đoạn mới không lây định dạng của đoạn trước.
- App ghi kèm theo file (nhãn ẩn) số chữ và giờ của các lần lưu, để sau này làm thống kê.
- **Không ghi trùng** (t quyết): mỗi lần bấm Lưu, app nhớ đúng đoạn đang gửi, cả dòng giờ. Nếu lần đó báo lỗi, lần thử sau app tìm đoạn ấy trong **cả file**, không chỉ ở cuối, vì Google có thể đã nhận dù mạng rớt và file sau đó có thể đã được viết thêm từ nơi khác.
  - Không thấy: nối bình thường.
  - Thấy, chữ trong ô y như cũ: coi như đã lưu.
  - Thấy, người viết chỉ gõ thêm vào sau: chỉ nối phần thêm.
  - Thấy, nhưng đoạn cũ đã bị sửa: không nối, giữ chữ trong ô, báo rằng đoạn lúc nãy đã được lưu để người viết bỏ phần trùng. Lần Lưu sau nối đúng những gì còn trong ô.
- Trong lúc lưu, ô viết bị khóa.
- Thành công: ô viết trống, đoạn mới hiện ở phần đã viết, báo "Đã lưu vào Drive".
- Thất bại: chữ giữ nguyên trong ô, báo lý do bằng tiếng Việt (mất mạng, hết phiên, Drive đầy, Google từ chối quyền, chưa bật API).
- Lỡ có hai file cùng một ngày (viết từ hai máy cùng lúc) thì app dùng file tạo trước.

### 3.3 Bản nháp

- Mỗi ngày một bản nháp trên máy, ghi ngay khi gõ.
- Còn nguyên khi đóng app, mất mạng, hết phiên, chuyển sang trang Google, cập nhật app. Xóa sau khi lưu thành công.
- Nháp không sang máy khác. Xóa dữ liệu trình duyệt thì mất nháp; chữ đã lưu vẫn ở Drive.

### 3.4 Tài khoản Google

- **Chưa kết nối:** vẫn viết được. Có nút "Kết nối tài khoản Google".
- **Kết nối:** chuyển sang trang Google, chọn tài khoản, đồng ý cho Callone quản lý các file do chính nó tạo, rồi về đúng màn đang đứng. Bấm từ nút Lưu thì về tới nơi là lưu luôn.
- **Phiên sống khoảng 1 giờ.** Hết phiên: bấm Lưu thì đi qua Google rồi về lưu (máy còn đăng nhập Google thì thường chỉ loé qua). Muốn đọc bài cũ thì bấm Kết nối.
- **Không cho phép quyền:** báo rõ, chữ giữ nguyên.
- **Ngắt kết nối:** quên phiên và tài khoản trên máy này. File trên Drive và bản nháp giữ nguyên. Kết nối lại thì chọn được tài khoản khác.
- **Chưa cấu hình Client ID:** báo rõ, vẫn viết nháp được.

### 3.5 Màn lịch "Đã viết" (`/journal/calendar`)

- Lịch một tháng (tuần bắt đầu từ thứ Hai), chuyển tháng bằng mũi tên. Ngày đã viết có chấm, ngày còn nháp chưa lưu tô màu cảnh báo, hôm nay có viền.
- Bấm một ngày (kể cả ngày trống) để mở màn viết của ngày đó. Ngày tương lai không bấm được.
- Dòng thống kê: số ngày viết liền tới hôm nay, kỷ lục, và số ngày đã viết trên số ngày đã qua của tháng (ví dụ "6 ngày liền · kỷ lục 14 · 18/27 ngày"). Hôm nay chưa viết thì chuỗi tính tới hôm qua. Viết bù vẫn được tính.
- Chưa kết nối: lịch chỉ đánh dấu ngày có nháp, có nút kết nối, không hiện thống kê.
- Nút nổi "Viết hôm nay".

### 3.6 Trong Callone

- Ô "Nhật ký" trên trang chủ và ở thanh bên trên máy tính.
- Lối tắt "Viết nhật ký" khi nhấn giữ icon app trên Android (t quyết; iPhone không hỗ trợ).
- Theo giao diện sáng/tối và mở được khi mất mạng như các trang khác.

## 4. Thư mục trên Drive

```
Nhật ký/
└── 2026/
    └── Tháng 12/
        ├── 25-12-2026
        └── 26-12-2026
```

- App nhận ra thư mục và file bằng nhãn ẩn nó tự gắn, không theo tên hay vị trí: đổi tên hay dời thư mục "Nhật ký" vẫn dùng tiếp được.
- File hay thư mục đã vào thùng rác thì coi như không còn, lần lưu sau tạo mới.
- App chỉ thấy file do nó tạo. File bạn tự tạo trong thư mục đó không hiện trong app.

## 5. Cách làm

- Chạy ngay trong trình duyệt, không server, không database (bạn chọn).
- Chỉ viết thêm, không sửa chữ cũ (đề xuất của t, chốt khi duyệt).
- Đăng nhập bằng cách chuyển trang, không popup, không nạp script của Google (t quyết: giữ chính sách bảo mật đang có, và popup hay hỏng trong app cài trên iPhone).
- Quyền `drive.file`: chỉ đụng được file do app tạo ra.
- Drive API để tìm, tạo thư mục, tạo file. Docs API để đọc nội dung và nối vào cuối file.

### Các cách đã cân nhắc

| Cách kết nối | Được | Mất | Kết quả |
|---|---|---|---|
| Trong trình duyệt | Gọn, chữ đi thẳng lên Drive | Phiên khoảng 1 giờ | **Chọn** |
| Server Supabase giữ khóa Google | Kết nối một lần, sau này làm được nhắc viết | Nhiều việc hơn hẳn, server giữ quyền vào file | Để dành, nâng lên sau được nếu giữ nguyên Client ID |
| Google Apps Script | Không hết phiên | Không có nút kết nối tài khoản | Loại |

| Mở lại ngày đã viết | Được | Mất | Kết quả |
|---|---|---|---|
| Chỉ viết thêm | Không bao giờ ghi đè, giữ được ảnh và định dạng | Sửa chữ cũ phải mở Docs | **Chọn** |
| Sửa cả bài trong app | Sửa lỗi ngay tại chỗ | Ghi đè làm mất ảnh, định dạng | Loại |

## 6. Ràng buộc

- Theo quy ước dự án: module `journal`, trang lazy-load, chặn import chéo, chữ tiếng Việt, giao diện theo [ui-spec](../../design/ui-spec.md).
- Module để `public` (khác ví dụ `private` trong [architecture](../../architecture.md)): Callone chưa có đăng nhập, và mỗi người chỉ ghi vào Drive của chính họ.
- CSP: thêm `https://www.googleapis.com` và `https://docs.googleapis.com` vào `connect-src`, không đụng `script-src`.
- Không thêm thư viện.

## 7. Việc bạn phải làm trên Google

1. Tạo Google Cloud project, bật **Google Drive API** và **Google Docs API**.
2. Cấu hình màn hình đồng ý (loại External) rồi **Publish**. Nếu để Testing thì chỉ người trong danh sách thử dùng được, và cứ 7 ngày phải đồng ý lại.
3. Tạo OAuth Client loại Web: khai origin và redirect URI (`<địa chỉ app>/journal`) cho cả máy bạn lẫn tên miền thật.
4. Đặt `VITE_GOOGLE_CLIENT_ID` ở máy và trên Vercel.

## 8. Rủi ro và giới hạn

- **Trong app đã cài (PWA):** chuyển sang Google rồi quay về chưa được thử, và dễ trục trặc nhất là trên iPhone. Phải thử ngay khi có Client ID, trong app đã cài trên đúng máy đang dùng. Code được viết trước, phần đăng nhập tách riêng: hỏng thì chỉ thay phần đó.
- Tài liệu Google ghi rằng gọi trực tiếp kiểu chuyển trang này chỉ còn để hỗ trợ hệ thống cũ và gỡ lỗi, và khuyên dùng thư viện của họ. Nếu Google chặn thì phải chuyển sang thư viện đó, tức nạp script của Google và nới CSP.
- **Không có khóa riêng:** ai cầm điện thoại đang mở khóa và đang đăng nhập Google đều mở được nhật ký.
- Bạn bè mở link cũng thấy ô Nhật ký, và họ chỉ ghi vào Drive của họ.

## 9. Thế nào là xong

- Trên điện thoại thật, trong app đã cài: mở, viết, lưu, file nằm đúng chỗ trong Drive.
- Lưu hai lần trong ngày: một file, hai đoạn.
- Mất mạng hoặc hết phiên lúc đang viết: chữ còn nguyên, lưu lại được, không trùng.
- Có test tự động với Google giả lập; `npm run check` và `npm run build` sạch; Chia tiền không đổi.

## 10. Để người làm quyết

Tổ chức code và component, các test cụ thể, câu chữ thông báo lỗi.

Kế hoạch làm: [2026-12-27-journal.md](../plans/2026-12-27-journal.md).
