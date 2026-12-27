# Hội thoại

Luyện đáp lời trong 12 tình huống thật. Code ở `src/modules/english/features/talk/`, nội dung ở `src/modules/english/content/situations/`. Thiết kế: mục 5.1 và 6 của [bản 2](../superpowers/specs/2026-12-27-english-conversation-design.md).

## Luồng

| Route | Màn |
|---|---|
| `/english/talk` | Đường các bài theo 4 nhóm. Không bài nào bị khóa; "Nên học tiếp" là bài chưa xong đầu tiên |
| `/english/talk/<id>` | Mở đầu, đáp lời, tổng kết, đóng vai (tùy chọn). Id lạ thì hiện trang trống có đường về |

Trang chính có khối "Giao tiếp": thẻ mở thẳng bài nên học tiếp; xong hết thì mở danh sách.

1. **Mở đầu:** bối cảnh, mục tiêu, nút "Bắt đầu".
2. **Đáp lời:** mỗi lượt hiện "Bạn muốn: ..." và ba câu đáp xáo ngẫu nhiên. Câu của người kia đến sau ba chấm 400ms; chạm khung chat hoặc trả lời thì hiện ngay. Bật giảm chuyển động thì không có ba chấm.
3. **Tổng kết:** số lượt đúng ngay, 5 mẫu câu, một mẹo.
4. **Đóng vai:** đi lại đoạn đó, người học nói to theo câu tiếng Việt rồi bấm "Hiện câu". Phần này không ghi âm, không chấm. Tổng kết có nút "Nói chuyện với máy" dẫn sang [Luyện nói](speak.md) với chính bài đó. "Bỏ qua đóng vai" về tổng kết.

## Luật chấm và lưu

- Chọn sai thì rung và hiện lý do, chọn lại được. Chỉ **lần chọn đầu** của mỗi lượt tính điểm.
- Lưu ngay khi đáp đúng lượt cuối (kết quả bài và ngày học), thoát sau đó vẫn tính.
- Không đụng tiến độ từ vựng. Đóng vai không đổi điểm.
- Không lưu dở dang: đóng giữa chừng thì làm lại từ đầu.
- Tự đọc chỉ khi cài đặt đọc to đang bật; nút loa luôn có khi máy đọc được.
- Nút ở chân màn bỏ qua cú chạm đến trong 350ms sau khi màn đổi (bấm đúp).

## Dữ liệu

Khóa `callone:english:talk`:

```json
{ "coffee": { "done": "2026-12-27", "best": 5, "total": 6 } }
```

`done` là ngày làm xong gần nhất, `best` là số lượt đúng ngay cao nhất, `total` là số lượt của bài lúc đó. Nơi hiển thị không cho `best` vượt `total`. Reader ở `data/talk.ts`.

## Thêm một bài

1. Tạo `content/situations/<id>.ts` theo hình dạng của `coffee.ts`. Id dạng kebab-case, không dấu chấm vì nằm trong URL.
2. Thêm vào `SITUATIONS` trong `index.ts` đúng thứ tự học (nhóm trước, bài dễ trước).
3. Thêm id bài và 5 id mẫu câu vào `released.ts`. Id đã phát hành không đổi, không xóa.
4. Sửa danh sách id và số lượng trong `situations.test.ts`. Icon hay nhóm mới thì thêm vào `content/types.ts` và `components/situationIcons.ts`.
5. Luật soạn:
   - 5 hoặc 6 lượt, chỉ lượt đầu được thiếu câu của người kia.
   - Đúng 5 mẫu câu, mỗi câu 3 đến 10 từ, cặp `cue` và `vi` không trùng.
   - Tiếng Anh nói thật, có rút gọn, tối đa 80 ký tự, số viết bằng chữ, nháy thẳng.
   - Câu sai phải sai vì lý do gọi tên được, không phải chỉ kém lịch sự hay hơi lạ. Ít nhất một trong hai câu sai đúng ngữ pháp.
   - Câu đúng không được là câu dài nhất ở quá nửa số lượt.
   - Mẫu câu nào đổi thứ tự từ được (please, thanks, từ chỉ thời gian) thì liệt kê các thứ tự đó trong `orders`, nếu không câu ghép đúng bị chấm sai.
6. Chạy `npx vitest run --project unit src/modules/english/content/situations`.
7. **Soát chéo giấu đáp án:** một người hoặc agent khác chỉ nhận câu của người kia, `cue` và ba lựa chọn đã xáo, rồi chọn. Câu nào chọn khác đáp án, hoặc thấy hai câu đều được, thì viết lại và soát lại.

## Giới hạn

- Chưa có người bản ngữ soát tiếng Anh.
- Soát chéo giấu đáp án ngày 27/12/2026 trên bản cuối: 71/71 lượt của 12 bài khớp đáp án, không lượt nào có hai câu cùng đúng. Người soát là AI.
- Không ghi âm, không chấm phát âm.
- Giọng đọc là giọng của máy; máy không có thì ẩn nút loa, mọi bước vẫn đi được.

## Thử trên điện thoại

- iPhone: sau khi bấm "Bắt đầu" câu của người kia có tự đọc không; câu kết có được đọc nối sau câu đáp cuối không.
- Vùng an toàn ở đáy màn, nhất là khi đã cài app.
- Cỡ chữ lớn: ba lựa chọn và lý do sai có còn bấm được không, khu trả lời có cuộn được không.
- Khi lý do sai làm khu chân cao lên, bong bóng cuối có còn thấy không.
- Bấm đúp "Tiếp tục" có nhảy hai lượt không.
