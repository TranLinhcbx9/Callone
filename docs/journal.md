# Module Nhật ký

Viết nhật ký ở `/journal`, phải đăng nhập tài khoản Callone (Google) mới vào được. Bấm **Lưu** chỉ cất đoạn đang gõ (kèm giờ viết) trên máy. Bấm **Lưu vào Drive** thì các đoạn đang chờ của ngày đó được nối lần lượt vào Google Docs trong Drive của chính người đang đăng nhập. Không có đồng bộ tự động: chưa bấm thì bài chỉ nằm trên máy này, xóa dữ liệu trình duyệt là mất. Callone không có server cho module này và không giữ bài viết nào.

```
Nhật ký/
└── 2026/
    └── Tháng 12/
        └── 27-12-2026     (Google Docs)
```

Trong file: dòng ngày kiểu "Tiêu đề 1", mỗi lần lưu một dòng giờ kiểu "Tiêu đề 3" rồi tới chữ. Viết cho ngày cũ thì dòng giờ là `Viết bù 29/12, 08:15`.

Thiết kế và lý do chọn: [spec](superpowers/specs/2026-12-26-journal-design.md).

## Hai lần đăng nhập

- **Tài khoản Callone** (Supabase Auth): chỉ là màn khóa của module (`access: 'private'`). Máy đã đăng nhập một lần thì không khóa nữa kể cả khi mất mạng hay phiên hết hạn, cho tới khi bấm Đăng xuất. Màn khóa không mã hóa gì trên máy.
- **Quyền Drive**: xin riêng như trước, bằng OAuth Client bên dưới. Hai tài khoản Google này không bắt buộc phải trùng nhau.

Đăng xuất Callone (hoặc máy đổi sang tài khoản khác) xóa phiên Google, tài khoản Google đã nhớ, id file và mọi bản nháp của Nhật ký trên máy. Còn chữ chưa lên Drive thì app hỏi trước khi xóa, cả khi Đăng xuất lẫn khi đổi tài khoản. File đã lưu trên Drive không bị đụng tới. Code: `accountHooks.ts`.

## Cài đặt Google (làm một lần)

Cần một tài khoản Google. Mọi bước ở [Google Cloud Console](https://console.cloud.google.com).

1. **Tạo project** tên `callone`: https://console.cloud.google.com/projectcreate
2. **Bật hai API** cho project đó, mở từng link rồi bấm Enable:
   - https://console.cloud.google.com/apis/library/drive.googleapis.com
   - https://console.cloud.google.com/apis/library/docs.googleapis.com
3. **Màn hình đồng ý:** vào https://console.cloud.google.com/auth/overview, bấm Get started. Tên app `Callone`, email hỗ trợ và email liên hệ là của bạn, Audience chọn **External**.
4. **Quyền:** ở mục Data Access, thêm scope `https://www.googleapis.com/auth/drive.file`.
5. **Publish:** ở mục Audience, bấm **Publish app**. Nếu để Testing thì chỉ tài khoản trong danh sách Test users dùng được và cứ 7 ngày phải đồng ý lại. Quyền `drive.file` thuộc nhóm không nhạy cảm.
6. **OAuth Client:** vào https://console.cloud.google.com/auth/clients, bấm Create client, loại **Web application**.
   - Authorized JavaScript origins: `http://localhost:5173`, `http://localhost:4173`, `https://callone-app.vercel.app`
   - Authorized redirect URIs: `http://localhost:5173/journal`, `http://localhost:4173/journal`, `https://callone-app.vercel.app/journal`
   - `callone-beta.vercel.app` chỉ chuyển hướng sang địa chỉ trên, không dùng nó ở đây.
7. **Đưa Client ID vào app.** Client ID không phải bí mật. Không dùng Client secret.
   - Ở máy: thêm `VITE_GOOGLE_CLIENT_ID=...apps.googleusercontent.com` vào `.env.local`.
   - Trên Vercel: Settings → Environment Variables, thêm `VITE_GOOGLE_CLIENT_ID` cho Production và Preview, rồi Redeploy (biến được nhúng lúc build).

Giữ nguyên một Client ID. App tìm lại bài cũ bằng nhãn ẩn chỉ Client đã tạo ra mới đọc được, đổi sang project khác là app không thấy bài cũ nữa (file vẫn nằm trong Drive).

## Phải thử trên điện thoại trước khi tin dùng

Phần này chưa thử được trên máy thật.

1. Deploy, mở link production trên điện thoại, cài ra màn hình chính.
2. Mở app đã cài, vào Nhật ký, bấm "Kết nối tài khoản Google".
3. Đồng ý xong phải **quay về đúng app đã cài**, không phải kẹt lại trong trình duyệt.
4. Viết một đoạn, bấm Lưu, mở Drive xem file.

Nếu bước 3 hỏng (hay gặp nhất là trên iPhone) thì cần đổi cách đăng nhập: phần đó nằm gọn trong `src/modules/journal/api/auth.ts` và `google.ts`.

## Trục trặc thường gặp

| Thấy | Nguyên nhân |
|---|---|
| Trang Google báo `redirect_uri_mismatch` | Địa chỉ `/journal` của app chưa có trong Authorized redirect URIs (khác `http`/`https`, thừa dấu `/`, hay đang ở bản preview của Vercel với tên miền ngẫu nhiên) |
| "Chưa cấu hình Google Client ID" | Thiếu `VITE_GOOGLE_CLIENT_ID` lúc build |
| "... chưa được bật trong Google Cloud project" | Chưa bật Drive API hoặc Docs API (bước 2) |
| Google cảnh báo "chưa xác minh ứng dụng" | App còn ở Testing, hoặc Google chưa xác minh tên và logo. Bấm Tiếp tục với tài khoản của chính bạn |

## Giới hạn

- Phiên Google sống khoảng 1 giờ. Hết phiên, bấm Lưu vào Drive thì app đi qua Google rồi lưu tiếp.
- App chỉ viết thêm. Sửa chữ cũ, chèn ảnh: bấm "Mở trong Docs". Ảnh hiện trong app là `[ảnh]`.
- App chỉ thấy file do nó tạo. File bạn tự tạo trong thư mục đó không hiện trong app.
- Số chữ ghi kèm file chỉ đếm phần viết qua app.
- Không có khóa riêng: ai cầm điện thoại đang mở khóa và đang đăng nhập Google đều đọc được.
- Tài liệu Google khuyên dùng thư viện Google Identity Services thay cho kiểu chuyển trang app đang dùng. App chọn chuyển trang để không nạp script bên ngoài và không nới CSP.

## Còn tồn

Lỗi nhỏ biết rồi nhưng chưa sửa:

- Bấm từ chối quyền khi kết nối từ màn lịch thì không có lời báo.
- Lần lưu đầu của một ngày thất bại sau khi file đã tạo: lịch vẫn đánh dấu ngày đó là đã viết.
- Xem trong app: xuống dòng kiểu Shift+Enter gõ trong Docs bị dính dòng, bảng và thẻ thông minh không hiện.
- Lần lưu nhận lại sau khi rớt mạng (không phải gửi lại) không được tính vào số chữ.
- Trình duyệt từ chối ghi localStorage thì dòng "Nháp đã giữ trên máy" vẫn hiện.
- Gõ ngày bằng bàn phím máy tính thì chuyển trang ngay từ chữ số đầu.
- iOS cũ hơn 26.2: ô viết không tự cao theo chữ, phải cuộn.
- Hai cửa sổ cùng bấm Lưu một lúc vẫn có thể ghi trùng đoạn.

## Test

- Unit: `src/modules/journal/**/*.test.ts`. Drive và Docs giả ở `api/testing/fakeGoogle.ts`, đếm vị trí như Docs thật.
- E2E: `e2e/journal.spec.ts` dùng Google giả, không cần mạng hay Supabase; đặt sẵn `callone:account:owner` để qua màn khóa. Chạy riêng: `npx playwright test journal`.
