# Phản xạ

`/english/quick`, code ở `src/modules/english/features/quick/`. Nghe một câu, chọn câu đáp trước khi hết giờ. Không server: câu soạn sẵn, dữ liệu nằm trên máy.

## Luật chơi

- Một lượt 10 câu, tối đa 4 câu lấy từ các câu từng sai (cũ nhất trước). Gần như câu nào cũng từng sai thì nới giới hạn để lượt vẫn đủ 10.
- Đang nghe: chỉ có sóng âm, tình huống (nếu có) và "Hiện chữ". Đọc xong hoặc bấm "Hiện chữ" thì hiện câu và 3 lựa chọn; 10 giây bắt đầu tính từ lúc đó.
- Tắt tự đọc hoặc máy không có giọng đọc thì vào thẳng bước chọn.
- Nghe lại và ẩn app đều dừng đồng hồ; đọc xong và mở lại app thì chạy tiếp phần còn lại.
- Mỗi câu chọn một lần. Sai hoặc hết giờ thì hiện câu đúng và lý do (hết giờ: lý do của cả hai câu sai). Phải tự bấm "Tiếp tục". Chạm và hết giờ đến cùng lúc thì chỉ tính cái đến trước.
- Đúng liền từ 3 câu hiện "Liên tiếp n". Không trừ điểm, không thưởng tốc độ.
- Xong câu 10 mà tự chọn ít nhất 5 câu thì tính ngày học. Không đụng tiến độ từ vựng.
- Thoát giữa chừng thì bỏ lượt, câu đã sai vẫn được nhớ.

## Dữ liệu trên máy

Khóa `callone:english:quick`, đọc ghi qua `data/quick.ts`:

| Trường | Gì |
|---|---|
| `timer` | Có tính giờ không, mặc định `true` |
| `best` | Số câu đúng cao nhất của một lượt, 0 đến 10 (tắt tính giờ vẫn tính) |
| `missed` | Id câu sai hoặc hết giờ, cũ nhất trước, tối đa 60. Trả lời đúng thì xóa. Id lạ được giữ và bỏ qua |

Trường nào hỏng thì riêng trường đó về mặc định. Đổi hình dạng thì vẫn phải đọc được dạng cũ.

## Sửa nội dung

60 câu ở `content.ts`, 10 nhóm, mỗi nhóm 6. Id dạng `<nhóm>/<slug>`, đã ghi vào `released.ts` thì không đổi, không xóa.

`content.test.ts` kiểm: câu đáp và câu sai tối đa 45 ký tự, câu nghe tối đa 60, `cue` tối đa 40, `why` tối đa 90; không chữ số, không nháy cong; câu nghe không có "read", "live"; không trùng câu đáp; đáp án đúng không được lộ qua độ dài.

Máy không kiểm được, người soạn phải giữ:

- Câu nghe mở thì phải có `cue` để chỉ một câu đáp hợp.
- Mỗi câu sai phải sai vì một lý do gọi tên được (sai nghĩa, lạc đề, sai ngữ pháp), không chỉ kém lịch sự. Ít nhất một trong hai câu sai đúng ngữ pháp.

Câu mới hoặc câu sửa nên cho một người khác trả lời mà không xem đáp án.

## Soát nội dung

- Đọc mù 60 câu (một agent khác chỉ thấy câu nghe, `cue` và ba lựa chọn đã xáo): trùng đáp án 60/60, không câu nào bị coi là có hai đáp án.
- 10 câu có câu sai quá dễ loại đã được viết lại. Đọc mù lại cả bộ sau khi sửa (27/12/2026): 60/60 khớp đáp án, không câu nào có hai đáp án. Người đọc là AI.
- Chưa có người bản ngữ soát tiếng Anh.

## Test

```bash
npx vitest run --project unit src/modules/english/features/quick
npx playwright test e2e/english-quick.spec.ts
```

E2E không cần mạng hay Supabase; giọng đọc được giả lập, hết giờ thử bằng `page.clock`. Khi viết tài liệu này spec mới được typecheck, **chưa chạy lần nào**.

## Phải thử trên điện thoại

Chưa thử trên máy thật.

1. iPhone: sau "Bắt đầu", các câu sau có tự đọc không, và đọc xong lựa chọn có hiện ngay không (nếu máy không báo đọc xong thì phải chờ vài giây, hoặc bấm "Hiện chữ").
2. Đang đếm giờ thì chuyển sang app khác rồi quay lại: giờ còn đúng như lúc rời đi.
3. Màn nhỏ: khi sai hoặc hết giờ, nút "Tiếp tục" vẫn thấy được, khu chân cuộn được.
