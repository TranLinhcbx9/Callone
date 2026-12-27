# Luyện nói

Nói cả một cuộc hội thoại với máy bằng giọng của mình, rồi nghe lại. Dùng lại 12 bài của [Hội thoại](talk.md). Code ở `src/modules/english/features/speak/`. Thiết kế: [bản 3, mục 3](../superpowers/specs/2026-12-27-english-speaking-design.md).

Máy nói theo kịch bản. Nó chỉ biết người học đã nói và đã dừng, **không hiểu lời, không chấm phát âm**. Bật "Máy nghe ra chữ để so ý" thì lời nói được trình duyệt đọc thành chữ rồi so với bộ ý (xem dưới).

## Luồng

| Route | Màn |
|---|---|
| `/english/speak` | 12 bài theo 4 nhóm, đánh dấu bài đã xong |
| `/english/speak/<id>` | Nói cả cuộc: mở đầu, từng lượt, câu kết, nghe lại |
| `/english/speak/<id>/lines` | Nói theo từng câu: 5 mẫu câu của bài |

### Nói cả cuộc

1. Màn mở đầu giải thích giới hạn và quyền micro. "Bắt đầu nói chuyện" xin quyền rồi đóng luồng ngay.
2. Máy đọc câu của mình, nghỉ 250ms, mở micro. "Tới lượt bạn" chỉ hiện khi khung âm đầu tiên đã về.
3. Lượt kết thúc khi máy nhận ra đã nói xong, hoặc bấm "Xong".
4. **Nói liền mạch** (mặc định): dưới mỗi lượt hiện câu mẫu và hai cách nói khác, máy đi tiếp. **Dừng từng lượt:** nghe lại mình, xem mọi cách nói, gõ để so ý, tự chấm rồi mới đi tiếp.
5. Màn nghe lại: phát cả cuộc, mỗi lượt có bản ghi (hoặc câu mẫu có nhãn "Câu mẫu"), "Ghi lại", các cách nói, so ý, "Đúng ý" / "Chưa đúng ý".

"Không ghi âm" có ở mọi bước của cuộc nói chuyện và giữ nguyên lượt đang đứng: nói to rồi bấm "Mình nói xong".

**Không bao giờ vừa phát vừa ghi.** Trong lượt của người học không có nút loa hay nút phát nào, trừ "Nghe lại câu của máy": nút này bỏ bản đang ghi, đóng micro, máy đọc lại rồi mở lượt đó.

Trang bị ẩn, cuộc gọi đến hay track bị ngắt thì tắt micro, bỏ bản dở, hiện "Đã tạm dừng". Rời bài thì đóng micro và xóa mọi bản ghi.

### Từng câu

Xem và nghe mẫu, ghi (trần 12 giây), nghe hai giọng liền nhau, chọn "Ổn rồi" hoặc "Cần luyện thêm". Hết 5 câu có thể luyện lại riêng các câu đã đánh dấu. Đọc tự động theo cài đặt; cuộc nói chuyện thì luôn đọc, vì người học đã bấm bắt đầu.

## Ghi và phát

- `audio/recorder.ts` là chỗ duy nhất chạm micro. Thu PCM bằng `AudioWorklet` (`audio/capture.worklet.js`, import bằng `?url&no-inline` để CSP nhận), dự phòng `ScriptProcessor`. Phát bằng `AudioBuffer`. Không `MediaRecorder`, không `blob:`.
- Micro mở theo từng lượt và đóng hẳn trước khi máy phát tiếng.
- Bản ghi chỉ nằm trong bộ nhớ: không lưu, không gửi đi.
- Production cần `microphone=(self)` trong `Permissions-Policy` của `vercel.json`.

## Nhận ra lúc nói xong

Chỉ dựa vào mức âm (dBFS). Mọi con số ở `DETECTOR` trong `domain/detector.ts`.

| Luật | Giá trị |
|---|---|
| Hiệu chỉnh | 300ms đầu không tính là nói. Nền là mức thấp nhất trong đoạn đó, kẹp -70 đến -30; không đo được thì -50 |
| Nền về sau | Hạ theo ngay; khi không nói thì tăng tối đa 3 dB mỗi giây |
| Bắt đầu nói | từ max(nền + 12, -45); hết nói khi thấp hơn ngưỡng đó 5 dB; `started` khi đủ 150ms trong 300ms |
| Kết thúc | đã nói từ 200ms rồi im 3 giây (tổng tiếng nói dưới 1,5 giây) hoặc 2,2 giây (nói nhiều hơn) |
| Nhắc | 6 giây chưa nói: "Bạn cứ nói, máy đang ghi" |
| Không thu được | 15 giây mà tiếng nói dưới 200ms |
| Quá ồn | 10 giây liền không có khoảng im 300ms: nhắc bấm "Xong" |
| Trần | 30 giây một lượt, 12 giây một mẫu câu |

Bấm "Xong" thì giữ bản ghi, trừ khi cả bản gần như câm (dưới -50 dBFS). Tắt "Tự nhận ra lúc nói xong" thì chỉ còn "Xong" và trần thời gian kết thúc lượt.

## So ý

Người học **gõ lại** câu vừa nói; `domain/meaning.ts` so ngoại tuyến với bộ ý soạn tay của lượt đó.

1. Thường hóa: chữ thường, bung rút gọn, số thành chữ, bỏ tiếng đệm và từ lặp.
2. Trùng câu mẫu hay một cách nói khác thì "đúng ý".
3. Bỏ cụm vô hại (`ignore`) và cụm đưa đẩy (`why not`, `not sure`...; gặp cụm đưa đẩy thì tối đa "không chắc").
4. Tìm mẫu trái ý (`wrong`), trừ khi nó bị phủ định ("not for here, to go").
5. Mỗi nhóm trong `ideas` phải có ít nhất một mẫu; cho chen một từ.

| Kết quả | Khi nào |
|---|---|
| Đúng ý | đủ ý, không có gì đáng ngờ |
| Lệch ý (kèm lý do) | có mẫu trái ý và thiếu ý; hoặc ý bị phủ định ở lượt không phải câu hỏi |
| Không chắc | mọi trường hợp còn lại: thiếu ý, từ phủ định lạ, `doubt`, câu quá 25 từ, vừa sai vừa đủ ý |

Kết quả chỉ chọn sẵn nút tự chấm; người học quyết. Chữ đã gõ và kết quả không được lưu.

**Giới hạn:** không hiểu nghĩa, chỉ tìm cụm từ. Không nhận ra mỉa mai, phủ định kép, ngữ điệu, lỗi ngữ pháp. Câu đúng ý nhưng dùng từ lạ sẽ ra "không chắc". Câu có đủ từ khóa nhưng nghĩa khác có thể ra "đúng ý". Người học gõ chứ không phải máy nghe, nên gõ khác điều đã nói thì máy không biết.

## Dữ liệu

Khóa `callone:english:speak`:

```json
{ "done": { "coffee": "2026-12-27" }, "again": ["<id mẫu câu>"], "stepwise": false, "autoEnd": true }
```

`again` giữ tối đa 60 id, mới nhất ở cuối. Reader ở `data/speak.ts`: trường nào hỏng bỏ trường đó.

Ngày học: cuộc nói chuyện tính khi qua lượt cuối mà số lượt bỏ qua không quá một nửa (ghi lại ở màn nghe lại cũng tính); "Từng câu" tính khi đã tự chấm đủ 5 câu. Chế độ không ghi âm vẫn tính. Không đụng tiến độ từ, hội thoại hay mẫu câu.

## Thêm bộ đáp cho một bài mới

Sau khi thêm bài theo [talk.md](talk.md):

1. `content/answers/<id>.ts`: `answers`, mỗi lượt một `TurnAnswers` (`content/types.ts`), đúng thứ tự.
2. `content/answers/<id>.cases.ts`: `cases`, mỗi lượt ít nhất 3 câu `match` và 3 câu `no` hoặc `unsure`. Chỉ test dùng.
3. Thêm vào `content/index.ts`.
4. Sửa số lượt (71) trong `content/content.test.ts`.
5. Chạy `npx vitest run --project unit src/modules/english/features/speak`. `content/check.ts` báo chỗ sai luật.

Luật soạn:

- `reply` đúng bằng `reply.en`; 3 đến 5 `accept`, ASCII, tối đa 80 ký tự.
- Mọi nhóm ý đều bắt buộc: chỉ đòi điều `cue` nói và điều câu kế của máy dựa vào. Không đòi lời chào hay "please", trừ khi lượt chỉ là phép lịch sự.
- Mẫu viết ở dạng đã thường hóa (`can not`, `i would like`, số bằng chữ).
- `wrong` là đường duy nhất dẫn tới "lệch ý" sai lầm: chỉ thêm mẫu sai trong mọi câu tự nhiên, kèm `why` tiếng Việt. Không chắc thì dùng `doubt`. Không đòi tên riêng và không đưa tên riêng vào `wrong`.
- Lượt là câu hỏi hay lời nhờ thì cân nhắc `question: true` (ý bị phủ định ra "không chắc").
- Câu sai có sẵn của bài không được ra "đúng ý"; chỉ sai ngữ pháp thì khai trong `allowedWrong` kèm lý do.
- **Soát chéo giấu đáp án:** người hoặc agent khác chỉ nhận câu của người kia, `cue` và câu kế, viết 5 câu đúng và 3 câu sai mỗi lượt. Câu đúng bị "lệch" phải sửa; câu sai được "đúng ý" phải xem lại.

## Soát chéo

Điều phối điền số liệu: số lượt đã soát, số câu đúng ra "đúng ý" / "không chắc" / "lệch", số câu sai ra "đúng ý".

## Phải thử trên điện thoại thật

Chưa chạy trên máy thật nào. Theo thứ tự quan trọng:

1. iPhone, cả Safari lẫn app đã cài: có hỏi quyền lại ở mỗi lượt không, và sau khi mở lại app.
2. Sau khi micro đóng, giọng máy có nhỏ đi hoặc chạy sang loa trong không.
3. Máy có tự nhận ra lúc nói xong không, ở phòng yên và quán ồn; 2,2 và 3 giây có vừa không.
4. Màn hình có tự tắt giữa cuộc nói chuyện không, nhất là app đã cài trên iPhone.
5. Bản ghi có dính đuôi giọng máy hay mất tiếng đầu câu không.
6. Gạt im lặng, tai nghe Bluetooth (micro có thể mở chậm 1 đến 2 giây), cuộc gọi đến giữa lượt.
7. Mở link trong Zalo hoặc Facebook: có hiện đúng lời giải thích không.

Nếu mục 1 hoặc 2 hỏng nặng, `recorder.ts` có hai núm chỉnh không đổi luồng: bỏ `audioSession`, hoặc tắt khử vọng, khử ồn, tự tăng âm trong `CONSTRAINTS`.

## Giới hạn

- Chưa có người bản ngữ soát tiếng Anh.
- Tiếng người khác nói gần đó, hoặc tiếng ồn bắt đầu giữa lượt, có thể bị coi là giọng người học.
- Trình đọc màn hình đọc ý cần nói lúc micro đang mở; đọc chậm thì vài chữ có thể lọt vào đầu bản ghi.

## Bước có thể làm sau (chủ app quyết)

- **Trò chuyện tự do:** cần dịch vụ AI, khóa, máy chủ, và gửi giọng hoặc chữ ra ngoài.

## Nghe ra chữ (tắt sẵn)

`recognition/`, chỗ duy nhất chạm `SpeechRecognition`. Chủ app duyệt ngày 27/12/2026 với điều kiện tắt sẵn và người dùng tự bật sau lời giải thích: **trình duyệt có thể gửi giọng nói cho hãng làm ra nó** (Google, Microsoft). CSP không chặn được vì chính trình duyệt gửi. Trình duyệt báo có sẵn bản nhận ngay trên máy thì app xin dùng bản đó.

| Máy | Hoạt động |
|---|---|
| Chrome, Edge máy tính | Vừa ghi âm vừa nghe ra chữ |
| Android | Chỉ một bên giữ được micro: nghe ra chữ khi chọn "Không ghi âm" |
| iPhone, iPad | Ẩn lựa chọn này, vì Safari có lỗi khi nghe và nói xen kẽ |

Không nghe ra chữ thì cuộc nói chuyện vẫn chạy như thường. Chữ nghe được chỉ nằm trong bộ nhớ. Chưa thử với giọng người thật.
