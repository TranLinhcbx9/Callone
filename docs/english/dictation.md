# Nghe chép

`/english/dictation`. Nghe cả một cảnh hai nhân vật rồi chép lại, app chỉ ra từng từ sai, gần đúng hay còn thiếu. Thiết kế: [bản 3, mục 5](../superpowers/specs/2026-12-27-english-speaking-design.md).

## Luồng

1. **Mở đầu:** bối cảnh, hai nhân vật, nghe cả cảnh bao nhiêu lần cũng được. Chọn "Cả đoạn" (mặc định) hoặc "Từng câu".
2. **Cả đoạn:** một ô chữ cho cả cảnh, nghe lại từng câu bằng một chạm. Sau "Chấm bài" thì sửa theo từng câu, câu trọn bị khóa.
3. **Từng câu:** một ô mỗi câu. "Không nghe ra" thì hiện đáp án câu đó.
4. **Kết quả:** điểm lần đầu, điểm sau khi sửa, lời thoại kèm nghĩa, "Chép lại các câu chưa trọn" (chỉ để luyện, không đổi điểm).

Điểm tính ở **lần chấm đầu**. Xem đáp án trước khi chấm lần nào thì không ghi điểm, không ghi ngày học. Muốn được tính ngày học thì phải tự chép ít nhất nửa cảnh.

## Chấm từng từ (`domain/align.ts`)

- Không kể chữ hoa, dấu câu. `I'm` và `I am` như nhau, `7:30` là `seven thirty`, thiếu nháy đơn vẫn đúng nhưng được nhắc.
- **Gần đúng** (nửa điểm): đồng âm (to, two, too), lệch đuôi -s, -d, -ed, sai một chữ cái ở từ dài.
- `can` và `can't` luôn là sai. App không có từ điển nên hai từ gần chữ như walk và work có thể ra gần đúng.
- Còn chữ có dấu tiếng Việt thì app báo đổi bàn phím và không chấm.

## Dữ liệu

Khóa `callone:english:dictation`: `{ mode, drafts, done }`. Bài chép dở được lưu (khác các phần còn lại) vì một cảnh mất 5 đến 10 phút; chép xong thì xóa.

## Thêm cảnh

Thêm file trong `content/scenes/`, rồi `content/index.ts` và `content/released.ts`. Id đã phát hành không đổi, không xóa. Đổi chữ tiếng Anh hay thứ tự câu của cảnh đã phát hành thì tăng `rev`, bản chép dở của cảnh đó sẽ bị bỏ.

**Không chép thoại phim.** Lời thoại và âm thanh phim có bản quyền mà app này công khai, nên mọi cảnh đều tự soạn. Giao diện nói "Cảnh tự soạn, kiểu phim".

## Giới hạn

- Giọng là giọng đọc của máy. Máy chỉ có một giọng Anh thì hai nhân vật khác nhau ở cao độ.
- Một AI khác đã soát lời thoại và chỗ giống phim, chưa có người bản ngữ soát.
- Chưa thử điện thoại thật: bàn phím có che nút "Chấm bài" không, có giữ nguyên khi sang câu không, hai giọng có nghe ra hai người không.
