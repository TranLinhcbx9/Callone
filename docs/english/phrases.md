# Mẫu câu

Học nói cả câu: ghép câu trước, thuộc rồi thì tự nói và tự chấm. Code ở `src/modules/english/features/phrases/`. Thiết kế: mục 5.2 và 6 của [bản 2](../superpowers/specs/2026-12-27-english-conversation-design.md).

## Màn hình

| Route | Màn |
|---|---|
| `/english/phrases` | Thẻ hôm nay và danh sách nhóm câu, kèm số câu đã học. Chạm một nhóm để xem câu, nghĩa và nghe |
| `/english/phrases/review` | Một lượt ôn. `?mode=more` học thêm 5 câu mới, `?mode=practice` luyện lại tối đa 10 câu đã học |

Trang chính có dòng "Mẫu câu": "{n} câu cần ôn", hoặc câu giới thiệu khi không còn câu đến hạn.

## Nguồn câu

100 câu: 40 câu cứu cánh (`features/phrases/content/core.ts`, 8 mục mỗi mục 5 câu) và 5 mẫu câu của mỗi tình huống hội thoại (`content/situations/`).

Câu mới lấy theo thứ tự: tình huống đã làm xong hội thoại (đọc khóa `talk`), rồi gói cứu cánh, rồi các tình huống còn lại.

## Một lượt ôn

1. Câu đến hạn, tối đa 15, trễ nhất trước, cùng ngày thì mức thấp trước.
2. Thẻ giới thiệu từng câu mới. Mỗi ngày 5 câu mới, đếm theo `since` là hôm nay trong khóa `phrases`.
3. Hỏi lại các câu mới.
4. Câu chưa đạt được hỏi lại ở cuối lượt, luôn bằng ghép câu.

| Mức | Cách hỏi | Ai chấm |
|---|---|---|
| Câu mới, 1, 2 | Ghép câu từ các mảnh | App |
| 3 đến 6 | Nói to, lật thẻ, tự chấm | Người học |

- Câu hỏi luôn hiện hoàn cảnh (`cue`, chữ nhỏ) và câu cần nói (`vi`, chữ lớn).
- Ghép câu: "Kiểm tra" chỉ bấm được khi đã dùng hết mảnh. "Chưa nhớ" hiện câu đúng và tính là chưa đạt. Thứ tự từ khác ghi trong `orders` cũng được chấm đúng. Khi đó màn đáp án vẫn hiện câu mẫu.
- Lật thẻ: nói đúng ý bằng một câu ở "Nói thế này cũng được" thì chọn "Nói được".
- "Lật thẻ" và hai nút tự chấm nằm cùng chỗ, nên các nút ở chân màn bỏ qua cú chạm đến trong 350ms sau khi màn đổi.

## Vì sao lật thẻ tự chấm quay lại

Bản 1 đã loại tự chấm, vì với một từ đơn thì app chấm được (chọn hoặc gõ). Với cả câu nói ra miệng thì không: phần này không dùng micro nên không chấm được. Nếu chỉ có ghép câu thì người học không bao giờ phải tự bật ra câu, mà đó mới là thứ cần luyện. Đây là quyết định đi ngược bản 1, có chủ ý.

Để tự chấm bớt dễ dãi, mức 1 và 2 do app chấm: một câu phải được ghép đúng hai lần rồi mới tới phần tự chấm.

## Lịch và dữ liệu

- Dùng `applyAnswer` và `INTERVAL_DAYS` (1, 3, 7, 14, 30, 60 ngày) như từ vựng.
- Chỉ **lần chấm đầu** của mỗi câu trong lượt đổi lịch, lưu ngay lúc chấm.
- Luyện lại: đúng không nâng mức, sai thì về mức 1.
- Ngày học được ghi (`days`) khi câu cuối của lượt được chấm đạt, kể cả khi thoát luôn.
- Lưu ở khóa `callone:english:phrases`, cùng dạng với `progress` nhưng tách riêng. Mẫu câu không đụng `progress` của từ vựng.
- Id lạ trong máy (câu đã bỏ, dữ liệu từ bản mới hơn) được giữ nguyên và bỏ qua khi dựng lượt.

```json
{ "core/let-me-think": { "status": "learning", "box": 2, "due": "2026-12-30", "since": "2026-12-27" } }
```

## Soạn và thêm câu

- Id câu cứu cánh là `core/<slug>`. Id đã phát hành thì không đổi, không xóa, vì tiến độ khóa theo id. Được sửa chữ tiếng Việt, ghi chú.
- `en`: 3 đến 10 từ, nói tự nhiên, dùng dạng rút gọn, số viết bằng chữ, nháy thẳng. Không mở đầu câu bằng tên riêng ngoài danh sách `KEEP_CASE` trong `domain/tiles.ts`.
- `cue` và `vi`: tiếng Việt tự nhiên, xưng "mình" và "bạn". Cặp này không được trùng giữa bất kỳ hai mẫu câu nào. Nó nên chỉ dẫn tới đúng một câu.
- `orders`: mọi thứ tự tự nhiên khác của đúng các từ đó. Cần hơn ba thì viết lại câu.
- `alt`: tối đa hai cách nói khác, không trùng `en`.

Thêm một câu cứu cánh:

1. Thêm vào đúng mục trong `content/core.ts`.
2. Thêm id vào cuối `content/released.ts`.
3. `content/core.test.ts` đang đòi đúng 8 mục mỗi mục 5 câu, đổi số lượng thì sửa test.
4. Chạy `npx vitest run --project unit src/modules/english/features/phrases`.

## Giới hạn

- Đã soát mù thứ tự ghép cả 100 câu (27/12/2026): người soát chỉ thấy hoàn cảnh, nghĩa và các từ đã xáo, mọi thứ tự họ đưa ra app đều nhận. Người soát là AI, chưa có người bản ngữ soát câu tiếng Anh.
- Chưa thử trên điện thoại thật: thẻ lật trên Safari, tự đọc trên iPhone.
