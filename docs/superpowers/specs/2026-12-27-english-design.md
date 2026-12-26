# Thiết kế: module Học tiếng Anh, bản 1 (từ vựng)

Ngày: 2026-12-27. Trạng thái: chủ app giao cho tự quyết và làm tới deploy, **chưa duyệt từng mục**. Đã chốt với chủ app: bản đầu tập trung ôn luyện từ vựng, làm theo chuẩn Callone. Phần còn lại là quyết định của người thiết kế, ghi "(tự quyết)" ở chỗ đáng xem lại.

## 1. Để làm gì

Tự luyện từ vựng tiếng Anh cơ bản mỗi ngày, mỗi lần khoảng 5 đến 10 phút: ôn lại đúng lúc sắp quên và học thêm vài từ mới. Module mới của Callone, id `english`, đường dẫn `/english`, tên "Học tiếng Anh" (đúng ô đã chừa trong thiết kế Trang chủ).

## 2. Mục tiêu

- Mở module là biết hôm nay phải làm gì và bắt đầu được bằng một lần bấm.
- Học được ngay, không cần đăng nhập, không cần server, mở được khi mất mạng.
- Thoát giữa chừng không mất phần đã trả lời.

**Không làm ở bản này:** ghép câu, luyện nói (micro đang bị chặn trong `vercel.json`), trò chuyện với AI, thông báo nhắc học, đồng bộ giữa các máy, sao lưu, phiên âm IPA, ảnh minh họa.

**Làm xong mà vẫn là thất bại nếu:** có câu hỏi mà hai đáp án đều đúng; bấm hai lần bị tính hai lần; thoát ra vào lại thì được phát thêm từ mới; dữ liệu lưu hỏng làm trắng trang; Chia tiền hay Nhật ký bị đổi hành vi.

## 3. Chức năng

### 3.1 Trang chính `/english`

- Thẻ "Hôm nay": số từ cần ôn, số từ mới còn trong ngày, chuỗi ngày.
- Nút chính "Bắt đầu học" ở góc dưới.
- Xong phần hôm nay: báo ngày mai ôn bao nhiêu từ, kèm "Học thêm 5 từ mới" và "Ôn lại từ đã học".
- Số từ đã học, đã thuộc. Lối vào "Kho từ vựng" và "Từ bạn thêm".
- Nút cài đặt: số từ mới mỗi ngày (5, 10, 15, 20; mặc định 5), đọc to khi hiện từ (mặc định bật).

### 3.2 Bài học `/english/learn`

- Thứ tự: từ đến hạn ôn (tối đa 30 từ một bài, trễ nhất trước), rồi thẻ giới thiệu các từ mới, rồi câu hỏi cho các từ mới.
- Thẻ từ mới: từ, nút nghe, nghĩa, câu ví dụ và bản dịch. Nút "Tiếp tục" và "Biết rồi". Bấm "Biết rồi" thì từ đó không bao giờ hỏi nữa, không tính vào số từ mới trong ngày, và bài lấy từ khác thế vào.
- Câu hỏi khó dần theo mức nhớ, máy tự chấm:

| Mức | Hỏi | Trả lời |
|---|---|---|
| Từ mới, mức 1 | Từ tiếng Anh | Chọn 1 trong 4 nghĩa |
| 2 | Nghĩa tiếng Việt | Chọn 1 trong 4 từ |
| 3 | Chỉ phát âm | Chọn nghĩa. Máy không đọc được thì hỏi như mức 1 |
| 4 trở lên | Nghĩa, câu ví dụ đục lỗ, chữ đầu và số chữ | Gõ từ |

- Trả lời sai thì thấy đáp án và gặp lại câu đó ở cuối bài cho tới khi đúng. Chỉ lần trả lời đầu tính vào lịch ôn.
- Trả lời xong câu nào lưu ngay câu đó.
- Hết bài: số từ, số đúng ngay lần đầu, số từ mới, chuỗi ngày, danh sách từ sai.

### 3.3 Lịch ôn (tự quyết)

Kiểu hộp Leitner, sáu mức, ngày theo giờ Việt Nam:

| Mức | 1 | 2 | 3 | 4 | 5 | 6 (đã thuộc) |
|---|---|---|---|---|---|---|
| Ôn lại sau (ngày) | 1 | 3 | 7 | 14 | 30 | 60 |

Đúng thì lên một mức. Sai thì về mức 1. Từ mới vào mức 1, hẹn ngày mai, dù câu đầu đúng hay sai. "Ôn lại từ đã học" không nâng mức (học dồn không làm giãn lịch), chỉ hạ mức khi sai.

Chuỗi ngày tính những ngày làm xong ít nhất một bài.

### 3.4 Kho từ `/english/words`

- Khoảng 330 từ soạn sẵn, 14 chủ đề đời thường và công việc, mỗi từ có nghĩa, câu ví dụ và bản dịch (tự quyết: chủ app chưa nói học để làm gì).
- Tìm theo từ hoặc nghĩa, gõ không dấu cũng ra.
- Trang chủ đề: trạng thái từng từ (Mới, Đang học, Đã thuộc, Bỏ qua), bật tắt việc lấy từ mới từ chủ đề này.
- Bấm một từ: nghe, xem ví dụ, ngày ôn, "Biết rồi, bỏ qua" hoặc "Học lại từ đầu" (cả hai có "Hoàn tác").
- **Từ bạn thêm:** bắt buộc từ và nghĩa, câu ví dụ tùy chọn. Sửa, xóa (có "Hoàn tác"). Chặn thêm trùng cả từ lẫn nghĩa. Từ tự thêm được học trước từ soạn sẵn.

## 4. Cách làm

### 4.1 Module

Theo [mục Thêm module mới](../../architecture.md), bỏ phần database và hợp đồng API: `access: 'public'`, `status: 'ready'`, không `api/`. Cấu trúc `domain/` (thuần, có test), `storage.ts`, `paths.ts`, `hooks/`, `components/` (chỉ nhận props), `pages/`.

### 4.2 Dữ liệu trên máy

`createModuleStorage('english')`, bốn khóa: `progress` (mức và ngày ôn của từng từ), `words` (từ tự thêm), `settings`, `days` (ngày đã học xong một bài). Dữ liệu đọc ra được kiểm hình dạng, phần hỏng bị bỏ. Có `subscribe` cho `useSyncExternalStore`, nghe thay đổi từ tab khác. Từ soạn sẵn lấy chính chữ tiếng Anh làm id, nên đừng đổi chữ của một từ đã phát hành (mất tiến độ từ đó).

### 4.3 Phát âm

`speechSynthesis` của trình duyệt, giọng `en-US` nếu có. Không tải gì từ ngoài nên không đụng CSP. Máy không hỗ trợ thì ẩn nút nghe và không ra câu hỏi nghe.

### 4.4 Các cách đã cân nhắc

| Lưu tiến độ ở đâu | Được | Mất | Kết quả |
|---|---|---|---|
| Trên máy | Không đăng nhập, mở là học, chạy khi mất mạng | Không đồng bộ, xóa dữ liệu trình duyệt là mất | **Chọn** |
| Google Drive, như Nhật ký | Theo tài khoản, có ở mọi máy | Phải đăng nhập mỗi giờ, phải chuyển phần đăng nhập vào `shared/` | Để sau |
| Supabase và link bí mật, như Chia tiền | Đồng bộ bằng link | Thêm schema, hàm, test database; máy làm bản này không có Docker để test | Để sau |

| Kiểu ôn | Được | Mất | Kết quả |
|---|---|---|---|
| Lật thẻ, tự chấm "nhớ / quên" | Nhanh, đơn giản | Dễ tự dễ dãi | Loại |
| Máy chấm, khó dần theo mức | Đo đúng, đỡ nhàm | Nhiều loại câu hỏi hơn | **Chọn** |

## 5. Ràng buộc

- Theo [AGENTS.md](../../../AGENTS.md) và [ui-spec](../../design/ui-spec.md). Không thêm thư viện, không sửa `vercel.json`, không đụng `shared/` và các module khác.
- Đang có phiên khác làm module Quán ăn trong worktree riêng. Cả hai cùng sửa `registry.ts`, `.oxlintrc.json`, `e2e/pwa.spec.ts`, `vite.config.ts` và tài liệu: bên đẩy sau phải rebase.

## 6. Việc bạn phải làm

- Thử trên điện thoại thật: nút nghe có ra tiếng không (nhất là iPhone, app đã cài).
- Bấm "Cập nhật" khi app báo có phiên bản mới.

## 7. Rủi ro và giới hạn

- Tiến độ chỉ nằm trên một máy. Safari trên iPhone (chưa cài ra màn hình chính) xóa dữ liệu sau 7 ngày không mở.
- Chất lượng giọng đọc tùy máy. Một số máy không có giọng tiếng Anh.
- Câu chữ của kho từ do người làm soạn, chưa có người bản ngữ soát.
- Trình duyệt từ chối ghi localStorage thì tiến độ mất khi tải lại, app không báo.

## 8. Thế nào là xong

- `npm run check` và `npm run build` sạch.
- e2e: một bài học trọn vẹn, trả lời sai gặp lại, "Biết rồi", thêm từ, từ đến hạn hỏi kiểu gõ, không lỗi trang hay vi phạm CSP.
- Chia tiền và Nhật ký không đổi.
- Trang `/english` mở được trên production.

## 9. Để người làm quyết

Tổ chức code và component, câu chữ, giao diện chi tiết theo ui-spec, danh sách từ cụ thể.
