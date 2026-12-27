# Luyện nghe

Ở `/english/listen`. Một lượt 10 câu, khoảng 3 phút, tập nghe ra những chỗ người Việt hay nghe nhầm. Code ở `src/modules/english/features/listen/`. Thiết kế: [spec](../superpowers/specs/2026-12-27-english-conversation-design.md), mục 5.3.

## Một lượt

Hai loại câu xen kẽ, bắt đầu bằng loại cặp:

- **Nghe rồi chọn** (5 câu): máy đọc một trong hai câu gần giống nhau, chọn câu vừa nghe. Chấm xong thấy nghĩa cả hai, chỗ khác nhau và nút loa từng câu.
- **Nghe rồi ghép** (5 câu): ghép lại câu đã nghe từ các mảnh, có 2 mảnh gây nhiễu. Câu lấy từ lời thoại của `content/situations` (lời người kia và câu đáp đúng, 4 đến 9 từ). Thiếu câu ghép thì lấp bằng cặp.

Luật:

- Nghe lại không giới hạn, tốc độ thường hoặc chậm.
- "Chịu, xem đáp án" tính là chưa nghe ra, vẫn hiện đủ giải thích rồi chờ "Tiếp tục".
- Mỗi câu chấm một lần, không hỏi lại trong lượt.
- Chấm xong câu thứ 10 là tính ngày học. Không đụng tới mức nhớ của từ.
- Tắt đọc tự động trong cài đặt thì chỉ đọc khi chạm loa.
- Máy không có `speechSynthesis`: trang chính ẩn dòng Luyện nghe, vào thẳng link thì báo không đọc được.

## Dữ liệu trên máy

Khóa `callone:english:listen`: `{ missed: string[] }`, id câu nghe sai, mới nhất ở cuối, tối đa 60.

- Sai thì id xuống cuối danh sách, đúng thì ra.
- Lượt sau ưu tiên tối đa 4 câu sai mới nhất. Chỉ khi thiếu câu khác để đủ 10 mới lấy thêm.
- Id lạ được giữ lại và bỏ qua.

Id là `pair/<slug>` hoặc `<situationId>/<số lượt>/<them|you>`. Đổi thứ tự lượt trong một tình huống thì id câu ghép cũ trỏ sang câu khác hoặc bị bỏ qua.

## Sửa cặp câu

Cặp ở `content/pairs.ts`. Id mới phải thêm vào `content/released.ts`; id đã phát hành không được đổi hay xóa. `pairs.test.ts` kiểm những điều máy kiểm được. Những điều phải tự xét:

- Hai câu tự nhiên, nghĩa khác rõ.
- Khác nhau bằng tai, không chỉ bằng mắt. Phụ âm cuối đứng trước t, d hay chính âm đó bị nuốt ("walked to" nghe như "walk to").
- Không dùng chữ có hai cách đọc (read, live...).
- Nên khác nhau ở một chỗ, để phần tô nổi ngắn.

## Test

- Unit: `npx vitest run --project unit src/modules/english/features/listen`.
- E2E: `e2e/english-listen.spec.ts`, không cần mạng hay Supabase, máy đọc được thay bằng bản giả.

## Giới hạn

- **Chưa cặp nào được nghe trên điện thoại thật.** Giọng máy có thể đọc nhòe can và can't, -teen và -ty, hay đọc kỹ hơn lời mô tả trong ghi chú (wanna, rơi âm h). Nghe thử trước `do-did`, `like-liked`, `ill-take`, `enjoy-enjoyed` và nhóm can/can't.
- Chưa có người bản ngữ soát.
- Máy có giọng đọc nhưng bị câm (tắt tiếng) thì app không biết: dùng "Nghe thử" và "Chịu, xem đáp án".
