# Module Học tiếng Anh

Luyện tiếng Anh giao tiếp và ôn từ vựng ở `/english`. Phần từ vựng mỗi ngày một bài khoảng 5 đến 10 phút: ôn từ sắp quên rồi học vài từ mới. Học được khi chưa đăng nhập nhưng không lưu; đăng nhập Google thì tiến độ lưu trên máy và đồng bộ với tài khoản.

Thiết kế và lý do chọn: [bản 1, từ vựng](superpowers/specs/2026-12-27-english-design.md), [bản 2, giao tiếp](superpowers/specs/2026-12-27-english-conversation-design.md), [bản 3, Luyện nói và Nghe chép](superpowers/specs/2026-12-27-english-speaking-design.md).

## Các phần giao tiếp

| Phần | Đường dẫn | Tài liệu |
|---|---|---|
| Hội thoại | `/english/talk` | [talk.md](english/talk.md) |
| Luyện nói | `/english/speak` | [speak.md](english/speak.md) |
| Mẫu câu | `/english/phrases` | [phrases.md](english/phrases.md) |
| Luyện nghe | `/english/listen` | [listen.md](english/listen.md) |
| Nghe chép | `/english/dictation` | [dictation.md](english/dictation.md) |
| Phản xạ | `/english/quick` | [quick.md](english/quick.md) |

Mỗi phần nằm trong `features/<tên>/`, không import chéo nhau, trừ `paths.ts` để dẫn link. Phần dùng chung ở `content/`, `data/`, `components/`, `hooks/`. Các phần này không đụng mức nhớ của từ vựng. **Ngày học** là ngày làm xong một bài bất kỳ, kể cả hội thoại.

## Một bài từ vựng

1. Từ đến hạn ôn, tối đa 30 từ, trễ nhất trước.
2. Thẻ giới thiệu từng từ mới ("Biết rồi" thì bỏ hẳn từ đó và lấy từ khác thế vào).
3. Câu hỏi cho các từ mới.

Trả lời sai thì gặp lại câu đó ở cuối bài. Chỉ lần trả lời đầu tính vào lịch ôn, và được lưu ngay. Trả lời đúng câu cuối là tính ngày học. Cú chạm đến trong 0,35 giây sau khi thẻ đổi bị bỏ qua, để bấm đúp không nhảy hai thẻ.

| Mức nhớ | Hỏi kiểu gì | Đúng thì hẹn |
|---|---|---|
| 1 | Từ, chọn nghĩa | mức 2, sau 3 ngày |
| 2 | Nghĩa, chọn từ | mức 3, sau 7 ngày |
| 3 | Nghe, chọn nghĩa | mức 4, sau 14 ngày |
| 4, 5 | Nghĩa, tự gõ từ | mức sau, sau 30 rồi 60 ngày |
| 6 (đã thuộc) | Tự gõ | 60 ngày nữa |

Sai ở mức nào cũng về mức 1, hỏi lại ngày mai. "Ôn lại từ đã học" không nâng mức, chỉ hạ khi sai.

## Dữ liệu trên máy

localStorage, tiền tố `callone:english:`, đọc ghi qua `storage.ts` và `data/slice.ts`, cả hai đi qua `data/accountStorage.ts`: máy chưa thuộc tài khoản nào (`getOwnerId()` là null) thì ghi vào bộ nhớ, tải lại là mất, và dữ liệu cũ trên máy được giữ nguyên chờ lần đăng nhập đầu. Trang chính hiện lời mời đăng nhập.

| Khóa | Gì |
|---|---|
| `progress` | `{ [id từ]: { status: 'learning', box, due, since } | { status: 'known', since } }` |
| `words` | Từ người dùng tự thêm |
| `settings` | `newPerDay` (5, 10, 15, 20), `autoSpeak`, `disabledTopics` |
| `days` | Những ngày đã làm xong một bài bất kỳ |
| `talk` | `{ [id bài]: { done, best, total } }`: ngày xong gần nhất, số lượt đúng ngay cao nhất |
| `phrases` | `{ [id câu]: { status: 'learning', box, due, since } }`, cùng lịch với từ vựng |
| `listen` | `{ missed: [id] }`: tối đa 60 câu nghe chưa ra, để hỏi lại ở lượt sau |
| `dictation` | `{ mode, drafts, done }`: cách chép, bài chép dở theo cảnh, điểm lần đầu cao nhất |
| `speak` | `{ done, again, stepwise, autoEnd, hearing }`: bài đã nói xong, câu cần luyện thêm, ba lựa chọn (`hearing`: đồng ý cho trình duyệt nghe ra chữ, tắt sẵn). Không lưu âm thanh |
| `quick` | `{ timer, best, missed }`: có tính giờ không, kỷ lục 0 đến 10, tối đa 60 câu sai |

Đổi hình dạng một khóa thì `storage.ts` phải đọc được cả dạng cũ: dữ liệu đang nằm trên máy người dùng, không có migration nào chạy giúp.

## Đồng bộ tài khoản

Thiết kế: [tài khoản](superpowers/specs/2027-01-01-accounts-design.md), API: [english-api.md](contracts/english-api.md).

- Đồng bộ đủ 10 khóa ở bảng trên. Khóa `sync` giữ bản gốc của lần đồng bộ trước (`{ owner, keys: { [khóa]: { data, rev } } }`); phần chờ đẩy là phần trên máy khác bản gốc.
- Gộp 3 bên ở `domain/merge.ts`, làm trên JSON thô. Thêm khóa mới thì thêm vào `SYNC_KEYS`, chọn đơn vị gộp, và thêm vào danh sách khóa của `en_save_state`.
- `data/sync.ts`: đẩy 3 giây sau lần ghi cuối, khi ẩn app; kéo khi mở app, khi quay lại app và khi có mạng lại. Trước mỗi lần gọi server đều so phiên đăng nhập với chủ máy.
- Đăng xuất hay đổi tài khoản: đẩy nốt (chờ tối đa 5 giây, chỉ khi phiên còn là của chủ máy) rồi xóa mọi khóa `callone:english:*`.
- `data/accountHooks.ts` kéo theo supabase-js nên chỉ được nạp lười qua `englishModule.loadAccountHooks`.

## Sửa kho từ

Kho ở `domain/bank.ts`, mỗi dòng gồm từ, nghĩa, câu ví dụ, bản dịch. `bank.test.ts` bắt buộc:

- câu ví dụ chứa đúng từ đó (câu hỏi gõ từ đục lỗ chỗ ấy);
- không từ nào lặp.

**id của từ soạn sẵn là chính chữ tiếng Anh viết thường.** Sửa nghĩa, câu ví dụ hay chủ đề thì thoải mái. Đổi chữ tiếng Anh hay xóa một từ là người học mất tiến độ của từ đó.

## Phát âm

Dùng `speechSynthesis` của trình duyệt, không tải gì từ ngoài. Máy không hỗ trợ thì không có nút nghe và không có câu hỏi nghe.

## Phải thử trên điện thoại

Phần này chưa thử được trên máy thật.

1. Mở app đã cài, vào Học tiếng Anh, bắt đầu một bài.
2. Nút loa có ra tiếng Anh không, nhất là trên iPhone.
3. Câu gõ từ: bàn phím bật lên có che mất nút "Kiểm tra" không.
4. Hội thoại: câu của người kia có tự đọc không, khu trả lời có bị thanh dưới của iPhone che không.
5. Luyện nghe: giọng máy đọc các cặp dễ nhầm (nhất là can và can't) có phân biệt được không. Nghe chép: hai nhân vật nghe có ra hai người không, bàn phím có che ô gõ không.
6. Phản xạ: chuyển sang app khác rồi quay lại thì đồng hồ có chạy tiếp phần còn lại không.
7. Luyện nói: hộp hỏi quyền micro, tiếng máy có bị nhỏ đi sau khi ghi âm không (iPhone), máy có tự nhận ra lúc nói xong không. Danh sách đầy đủ ở [speak.md](english/speak.md).

## Giới hạn

- Chưa đăng nhập thì tiến độ không được lưu.
- Tiến độ chưa đẩy được mà máy đổi sang tài khoản khác thì mất.
- Safari trên iPhone (chưa cài ra màn hình chính) xóa dữ liệu sau 7 ngày không mở trang.
- Trình duyệt từ chối ghi localStorage thì tiến độ mất khi tải lại, app không báo.
- Kho từ và hội thoại do người làm soạn, chưa có người bản ngữ soát. Chưa có phiên âm.
- Luyện nói ghi âm nhưng không lưu, không gửi đi, không chấm phát âm. Máy nói theo kịch bản. Nghe ra chữ là lựa chọn tắt sẵn, trình duyệt có thể gửi giọng nói ra ngoài.

## Test

- Unit: `src/modules/english/**/*.test.ts`. E2E đặt sẵn `callone:account:owner` để tiến độ được lưu; đồng bộ chỉ có unit test với server giả.
- E2E: `e2e/english.spec.ts` (từ vựng) và `e2e/english-<phần>.spec.ts`, không cần mạng hay Supabase. Chạy riêng: `npx playwright test e2e/english`.
