# Thiết kế: Học tiếng Anh, bản 3: Luyện nói và Nghe chép

Ngày 2026-12-27, nhánh `feat/english-lessons`. Đường dẫn code tính từ `src/modules/english/` nếu không ghi khác.

Mục 3, 4, 6, 9, 10 và 11 của [bản 2](2026-12-27-english-conversation-design.md) vẫn áp dụng, trừ chỗ tài liệu này nói khác.

**Đã kiểm**
- Đọc code, `vercel.json`, `vite.config.ts`, e2e hiện có và 71 lượt thoại của 12 bài.
- Luật kiểm ý (3.8): bản thử JS, 66 câu của bài `coffee`, không câu nào lệch kết quả mong đợi.
- Luật nhận ra lúc nói xong (3.4): bản mô phỏng JS với ồn đều, câu ngắn, ngập ngừng, tiếng gõ, tiếng vọng.

**Chưa kiểm:** chưa build, chưa chạy trong trình duyệt, chưa thử micro hay điện thoại.

---

## 1. Tóm tắt

| | Tính năng | Route | Người học làm gì |
|---|---|---|---|
| A | **Luyện nói** (`speak`) | `/english/speak` | Danh sách 12 bài |
| A1 | Nói chuyện với máy | `/english/speak/:id` | Tham gia cả cuộc hội thoại bằng giọng nói, rồi nghe lại cả cuộc |
| A2 | Nói theo từng câu | `/english/speak/:id/lines` | Nghe mẫu, ghi âm, nghe hai giọng liền nhau |
| B | **Nghe chép** (`dictation`) | `/english/dictation`, `/english/dictation/:id` | Nghe cả một cảnh kiểu phim, chép lại, xem đúng sai từng từ |

**Quyết định chính**
1. **Trả lời khác câu mẫu vẫn được.** Không câu trả lời nào làm kẹt cuộc nói chuyện. Mỗi lượt có câu mẫu, 3 đến 5 cách nói khác, và bộ ý để kiểm nghĩa trên máy.
2. **Bản ship không nhận giọng.** Sau mỗi lượt, người học thấy vài cách nói đúng ý và tự xét. Muốn máy so giúp thì gõ lại câu mình vừa nói, máy so ngoại tuyến. Lớp nhận giọng sau này chỉ thay phần gõ (mục 4).
3. **Ghi âm PCM** bằng AudioWorklet, dự phòng `ScriptProcessor`, phát lại bằng `AudioBuffer`. Không dùng `MediaRecorder`, không có `blob:`, CSP giữ nguyên. PCM cũng cho luôn mức âm để biết lúc nói xong.
4. **Micro mở theo từng lượt và đóng hẳn trước khi máy phát bất kỳ tiếng nào.**
5. **Cảnh của Nghe chép không dùng chung với Luyện nói ở bản này.** Cảnh chưa có `cue`, cách đáp hay bộ ý, và học bên này sẽ lộ đáp án bên kia. 12 bài sẵn có là đủ. Không cần làm gì ở `content/` trước khi mở hai đội.
6. **Nghe chép mặc định "Cả đoạn"**, đúng lời chủ app. "Từng câu" là lựa chọn dễ hơn.

**Không làm**
- Chấm phát âm, chấm điểm giọng nói, vẽ mức "giống mẫu".
- Trò chuyện tự do. Việc đó cần dịch vụ AI, khóa, máy chủ, và gửi giọng hoặc chữ ra ngoài. Chỉ ghi lại là bước có thể làm sau, do chủ app quyết.
- Lưu, tải lên hay chia sẻ bản ghi âm.
- Trích lời phim hay âm thanh phim.
- Thư viện mới, dịch vụ ngoài, đổi CSP.

**Vẫn là thất bại nếu**
- Micro còn mở sau khi rời bài, hoặc mở trong lúc máy phát tiếng.
- Giao diện khiến người học tưởng máy hiểu lời họ.
- Máy nói "lệch ý" khi nó chỉ không chắc.
- Từ chối micro thì kẹt.
- Màn hình điện thoại tự tắt giữa cuộc nói chuyện mà app không cố giữ.
- Mất bài chép đang dở.

---

## 2. Việc của điều phối

### 2.1 Nền: commit riêng trước khi mở đội

```ts
// domain/voice.ts
export type CastRole = 'f' | 'm'
export interface CastVoice<T> { voice: T | undefined; pitch: number }
/** Giọng và cao độ cho hai nhân vật. voice undefined: máy không có giọng Anh nào chọn được. */
export function pickCast<T extends VoiceLike & { localService?: boolean }>(voices: readonly T[]): Record<CastRole, CastVoice<T>>

// domain/speechRun.ts: SpeechRequest thêm  cast?: CastRole
// hooks/useSpeech.ts:  SpeakOptions thêm   cast?: CastRole

// hooks/useWakeLock.ts (mới)
/** Giữ màn hình sáng khi active. Máy không hỗ trợ hoặc từ chối thì bỏ qua. */
export function useWakeLock(active: boolean): void
```

**`pickCast`**
- Chỉ lấy giọng `en-*` (nhận cả `en_US`), ưu tiên `localService` vì app phải chạy ngoại tuyến. Hai vai cùng vùng giọng thì tốt hơn, nhưng không bắt buộc.
- Nữ đã biết: Samantha, Karen, Aria, Jenny, Zira. Nam đã biết: Daniel, Guy, David, Mark.
- Có đủ một nữ và một nam **nhận ra theo tên**: cao độ 1 và 1.
- Mọi trường hợp khác (chỉ một giọng, hoặc hai giọng không rõ nam nữ như trên Android): nữ 1.15, nam 0.8. Có hai giọng khác nhau thì vẫn dùng cả hai.
- Không bao giờ lấy giọng đùa: Albert, Bahh, Bells, Boing, Bubbles, Cellos, Jester, Organ, Trinoids, Whisper, Wobble, Zarvox, Bad News, Good News.

**`browserPort`**
- Có `cast`: dùng giọng và cao độ của `pickCast`, bỏ `pitch` của nơi gọi, `utterance.lang` là vùng của giọng đã chọn (không có giọng thì `en-US`).
- Không có `cast`: y như cũ.

**`useWakeLock`:** xin lại khi trang hiện trở lại, thả khi `active` tắt hoặc gỡ component, nuốt mọi lỗi. Luồng xin về muộn sau khi đã tắt thì thả ngay.

**Test:** `pickCast` với 0, 1, 2 và nhiều giọng; chỉ giọng mạng; chỉ giọng đùa; hai giọng không rõ nam nữ. `speechRun` chuyển `cast` nguyên vẹn. Mọi test cũ không đổi.

**Luật import mới:** `paths.ts` của một tính năng được tính năng khác import để dẫn link. Mọi thứ khác trong `features/` vẫn không import chéo.

### 2.2 Ghép bản A

- `vercel.json`: `microphone=()` thành `microphone=(self)`, **cùng commit với code của A**. Service worker cất `index.html` kèm header, nên người đã cài nhận cả hai khi bấm "Cập nhật".
- `e2e/pwa.spec.ts`: kiểm `microphone=(self)` cạnh `camera=()`.
- `routes.ts`: `...speakRoutes`. Trang chính: `<SpeakHomeRow />` đứng **đầu** `ListGroup`.
- **Tổng kết Hội thoại dẫn sang Luyện nói.** Trong `TalkLessonPage`, chân màn tổng kết có thêm nút màu nhấn trọn hàng "Nói chuyện với máy" tới `speakPaths.talk(situation.id)`. "Đóng vai" và "Về danh sách" cùng thành outline, giữ nguyên tên. Đóng vai vẫn còn vì chạy được không cần micro.
- `RoleFooter`: "App không ghi âm, bạn tự so với câu mẫu." nay sai, đổi thành "Phần này không ghi âm, bạn tự so với câu mẫu." Sửa cùng lúc dòng 242 của `e2e/english-talk.spec.ts`. Đây là chỗ duy nhất của spec cũ bị đổi.
- `AGENTS.md`: "Đúng hai ngoại lệ" thành ba, thêm `microphone=(self)` cho Luyện nói. Thêm luật: bản ghi không rời máy và không được lưu; id cảnh Nghe chép đã phát hành không đổi; luật import `paths.ts`.
- `docs/architecture.md` dòng 342 và 345: micro mở cho chính app.
- `docs/english.md`: bảng phần, bảng khóa, việc thử trên điện thoại, luật import. Sửa dòng "App không ghi âm và không chấm phát âm: micro bị chặn" thành "Luyện nói ghi âm nhưng không lưu, không gửi đi, không chấm phát âm".
- `docs/english/talk.md`: các câu "App không ghi âm" thành "phần này", và mô tả nút mới. `docs/english/phrases.md`: "app không dùng micro" thành "phần này không dùng micro".
- `docs/design/ui-spec.md` 8.11 và `scripts/design/capture.mjs` (ảnh từ số 41).

### 2.3 Ghép bản B

- `...dictationRoutes`, `<DictationHomeRow />` ngay sau `ListenHomeRow`.
- `docs/english.md` (bảng phần, bảng khóa, việc thử), `ui-spec.md`, `capture.mjs`.

### 2.4 Sở hữu file

| Ai | Được sửa |
|---|---|
| Đội speak | `features/speak/**`, `e2e/english-speak.spec.ts`, `docs/english/speak.md` |
| Đội dictation | `features/dictation/**`, `e2e/english-dictation.spec.ts`, `docs/english/dictation.md` |
| Điều phối | Mọi file còn lại nêu ở mục 2 |

- Đội không commit, build hay chạy e2e. Điều phối ghép rồi chạy e2e, nên `vercel.json` đã đúng khi spec của A chạy lần đầu.
- Hai đội chạy song song sau khi có commit nền. Bản nào xong trước thì ship trước.

---

## 3. Tính năng A: Luyện nói

### 3.1 Màn hình

```
 /english/speak                    Mở đầu /english/speak/coffee
┌──────────────────────────────┐ ┌──────────────────────────────┐
│ ←  Luyện nói            3/12 │ │ ✕  Gọi đồ uống               │
│ Nói chuyện với máy rồi nghe  │ │         (icon lớn)           │
│ lại giọng mình.              │ │ Bạn đứng ở quầy một quán…    │
│ Bắt chuyện                   │ │ Máy đóng vai: Nhân viên      │
│ (i) Làm quen              ✓ ›│ │ 6 lượt, khoảng 3 phút        │
│ (i) Khi chưa nghe kịp       ›│ │ Nói khác câu mẫu cũng được,  │
│ Ăn uống, mua sắm             │ │ miễn đúng ý.                 │
│ (i) Gọi đồ uống             ›│ │ Máy nói theo kịch bản. Nó chỉ│
│ …                            │ │ biết bạn đã nói và đã dừng,  │
│                              │ │ không hiểu bạn nói gì.       │
│                              │ │ (Nói liền mạch|Dừng từng lượt)│
│                              │ │ Tự nhận ra lúc nói xong  (◉) │
│                              │ │ (i) Máy sẽ hỏi quyền micro.  │
│                              │ │ Bản ghi chỉ nằm trong máy,   │
│                              │ │ rời bài là mất.              │
│                              │ ├──────────────────────────────┤
│                              │ │ [    Bắt đầu nói chuyện    ] │
│                              │ │ [ Không ghi âm ][ Từng câu ] │
└──────────────────────────────┘ └──────────────────────────────┘

 Máy nói                           Tới lượt bạn
┌──────────────────────────────┐ ┌──────────────────────────────┐
│ ✕  Gọi đồ uống          3/6  │ │ ✕  Gọi đồ uống          3/6  │
│ ▰▰▰▰▱▱▱▱▱▱                   │ │ ▰▰▰▰▱▱▱▱▱▱                   │
│ (M) What size would you …    │ │ (M) What size would you …    │
│            BẠN 0:03 ▂▅▇▅▂    │ │            BẠN 0:03 ▂▅▇▅▂    │
│   Mẫu: A small one, please.  │ │   Mẫu: A small one, please.  │
│   Cũng được: Small, please.  │ │   Cũng được: Small, please.  │
│ (M) For here or to go?  )))  │ │ (M) For here or to go?       │
├──────────────────────────────┤ ├──────────────────────────────┤
│   Nhân viên đang nói…        │ │ Ý cần nói:  mang đi          │
│ [Nói lại câu vừa rồi]        │ │ ▂▄▆█▇▅▃▂▄▆   ● Đang ghi 0:02 │
│ [Tới lượt tôi luôn]          │ │ [         ✓  Xong          ] │
│                              │ │ Nghe lại câu của máy         │
│                              │ │ Xem câu mẫu     Bỏ qua lượt  │
└──────────────────────────────┘ └──────────────────────────────┘

 Dừng từng lượt                    Nghe lại cả cuộc
┌──────────────────────────────┐ ┌──────────────────────────────┐
│ ✕  Gọi đồ uống          2/6  │ │ ✕  Gọi đồ uống               │
│ ( ▷ Giọng bạn 0:03 ▂▅▇▅▂ )   │ │      Xong cuộc nói chuyện    │
│ Nói cách nào cũng được,      │ │ [ ▷ Nghe lại cả cuộc  0:42 ] │
│ miễn đúng ý "cỡ nhỏ":        │ │ (M) What size would you…     │
│  A small one, please.  (loa) │ │   BẠN ▷ 0:03 ▂▅▇▅▂ [Ghi lại] │
│  Small, please.        (loa) │ │   Nói cách nào cũng được:    │
│  Just a small.         (loa) │ │    A small one, please.(loa) │
│  I'll have a small.    (loa) │ │    Small, please.      (loa) │
│ Gõ câu bạn vừa nói để so ý ⌄ │ │    Just a small.       (loa) │
├──────────────────────────────┤ │   (Đúng ý) (Chưa đúng ý)     │
│ [Nói lại]                    │ │ (M) For here or to go?       │
│ [Chưa đúng ý]  [ Đúng ý ]    │ │   …                          │
└──────────────────────────────┘ ├──────────────────────────────┤
                                 │ [Nói lại từ đầu] [Bài khác]  │
                                 └──────────────────────────────┘
```

A2, một câu trong 5 mẫu câu (`phrases`) của bài:

```
┌──────────────────────────────┐ ┌──────────────────────────────┐
│ ✕  Gọi đồ uống          1/5  │ │ ✕  Gọi đồ uống          1/5  │
│ (hoàn cảnh)                  │ │ "Can I have …, please?"      │
│ Câu cần nói bằng tiếng Việt  │ │ Mẫu         [▷] [Chậm]       │
│ "Can I have …, please?"      │ │ Giọng bạn   [▷] ▂▅▇▆▃▁▄▆     │
│       (loa)    (chậm)        │ │ [  Nghe liền hai giọng     ] │
├──────────────────────────────┤ ├──────────────────────────────┤
│          (  mic  )           │ │ [Ghi lại]                    │
│       Bấm để ghi âm          │ │ [Cần luyện thêm]  [ Ổn rồi ] │
└──────────────────────────────┘ └──────────────────────────────┘
```

- Mỗi trạng thái đúng một nút màu nhấn. Dùng `LessonShell`, `ChatBubble`, `IconTile`, `SegmentedControl`, `Notice` sẵn có.
- Chữ câu của máy hiện ngay khi bắt đầu đọc, có nút "Nghĩa".
- Không vẽ sóng cho giọng mẫu, vì trình duyệt không cho đọc tiếng của `speechSynthesis`.
- Danh sách cách nói luôn có câu mẫu đứng đầu, rồi tới `accept`.

### 3.2 Luồng một cuộc nói chuyện

1. **"Bắt đầu nói chuyện"** làm trong chính cú chạm: `stop()`, `unlock()`, `recorder.prepare()` (tạo hoặc `resume()` AudioContext), rồi xin micro. Được phép thì **đóng luồng ngay**, máy mới nói câu đầu. Đây là lần hỏi quyền duy nhất do app chủ động.
2. **Máy nói** (`partner`): đọc với `PARTNER_PITCH`. Đọc xong hoặc hết giờ dự phòng thì gọi `stop()` để cắt cả tiếng còn sót, chờ 250ms rồi mở micro. Lượt không có câu của người kia (bài hỏi đường) thì mở micro ngay.
3. **Mở micro** (`opening`): "Đang mở micro…". Chỉ hiện "Tới lượt bạn" khi khung âm đầu tiên về, để không mất tiếng đầu câu.
4. **Bạn nói** (`recording`): kết thúc khi tự nhận ra (3.4) hoặc bấm "Xong".
5. **Đóng micro:** dừng mọi track, tháo node, rồi mới sang bước sau.
6. **"Nói liền mạch"** (mặc định): bản ghi vào khung chat, ngay dưới là câu mẫu và hai câu "Cũng được", **chữ nhìn thấy luôn, không phải bấm mở**. Máy nói câu kế.
   **"Dừng từng lượt"**: hiện đủ các cách nói, ô gõ so ý, và chờ người học tự chấm.
7. Sau lượt cuối, máy đọc `closing` nếu có, rồi sang màn nghe lại. Tự chấm và so ý của kiểu liền mạch nằm ở đây.

**Luật tiếng: không bao giờ vừa phát vừa ghi**
- `opening`, `recording`: **không có** nút loa hay nút phát nào trên màn (không truyền `onSpeak`, không truyền nút phát của bản ghi cũ). Ngoại lệ duy nhất là "Nghe lại câu của máy": một sự kiện của reducer, bỏ bản ghi dở, đóng micro, rồi về `partner` của chính lượt đó. "Xem câu mẫu" chỉ hiện chữ.
- `partner`, `closing`: cũng không có nút loa. Chạm loa lúc này sẽ thay lượt đọc, mà `onEnd` không chạy khi bị thay, nên cuộc nói chuyện sẽ đứng.
- Không có ô gõ nào trong kiểu liền mạch: bàn phím che "Xong" và tiếng gõ lọt vào micro.

**Nói lại một lượt**
- Khi máy đang đọc câu kế: "Nói lại câu vừa rồi" dừng máy và quay về lượt trước. Bản cũ chỉ bị thay khi bản mới dùng được.
- Khi đang ghi và đã có tiếng nói: thêm "Ghi lại từ đầu" trong hàng nút phụ.
- Ở màn nghe lại: mỗi lượt có "Ghi lại", dừng mọi tiếng đang phát trước, chỉ thay lượt đó.

**"Nghe lại cả cuộc"**
- Phát lần lượt câu máy và bản ghi của bạn, cách nhau 350ms, tô sáng và cuộn tới lượt đang phát. Chạm một lượt để phát từ đó. Có nút dừng.
- Lượt bỏ qua hoặc không ghi âm thì đọc câu mẫu, có nhãn "Câu mẫu", không giả là giọng người học.

**Không ghi âm:** cùng luồng, thay phần ghi bằng "Nói to rồi bấm" và nút "Mình nói xong". Lúc nào cũng chuyển sang được, giữ nguyên lượt đang đứng.

**Giữ màn hình sáng:** `useWakeLock` bật từ `asking` tới hết `closing` và khi đang phát lại cả cuộc.

### 3.3 Trạng thái và lỗi

```ts
// features/speak/domain/conversation.ts, thuần
export type Phase =
  | { kind: 'intro' } | { kind: 'asking' }
  | { kind: 'partner' | 'opening' | 'recording' | 'check' | 'silent'; turn: number }   // check: chỉ khi stepwise
  | { kind: 'paused'; turn: number }
  | { kind: 'problem'; turn: number; problem: MicProblem }
  | { kind: 'closing' } | { kind: 'review' }
export type MicProblem = 'blocked' | 'missing' | 'busy' | 'unsupported'
export type TurnResult = 'recorded' | 'said' | 'skipped'     // said: chế độ không ghi âm
export interface ConversationState {
  phase: Phase
  withMic: boolean
  stepwise: boolean
  results: readonly (TurnResult | null)[]
  /** null: chưa tự chấm. */
  ratings: readonly (boolean | null)[]
}
export function reduce(state: ConversationState, event: ConversationEvent, turns: readonly Turn[]): ConversationState
```

Âm thanh (`Take`) nằm ngoài reducer, trong một ref theo số lượt. Mỗi lần mở micro có một mã; sự kiện mang mã cũ bị bỏ.

| Trường hợp | Người học thấy |
|---|---|
| Đang chờ cho phép | "Đang chờ bạn cho phép micro" và "Hủy". Luồng về sau khi hủy thì đóng ngay |
| `NotAllowedError`, `SecurityError` | "Micro đang bị chặn. Mở cài đặt của trình duyệt hoặc điện thoại, cho phép micro rồi thử lại." |
| `NotFoundError` | "Không tìm thấy micro." |
| `NotReadableError`, `AbortError`, `InvalidStateError` | "Micro đang bận, có thể do cuộc gọi. Thử lại sau." |
| Luồng đã về mà 3 giây không có khung âm nào | như "Micro đang bận" |
| `opening` kéo dài quá 4 giây | Vẫn chờ, thêm dòng "Máy có thể đang hỏi quyền micro." Nút "Không ghi âm" có suốt lúc chờ |
| Không có `mediaDevices`, hoặc cả hai cách thu đều hỏng | "Trình duyệt này không ghi âm được. Thử mở bằng Safari hoặc Chrome." |
| Không nói gì | "Mình chưa thu được tiếng bạn." cùng [Nói lại], [Bỏ qua lượt], [Không ghi âm] |
| Máy không có giọng đọc | Vẫn ghi âm được. Hiện chữ câu của người kia và nút "Tới lượt tôi". Ẩn nút loa |
| `autoSpeak` tắt | A1 vẫn đọc, vì người học đã bấm bắt đầu nói chuyện. A2 theo cài đặt |

Mọi màn lỗi micro có "Thử lại" và "Luyện không ghi âm". Không đặt hết giờ cho chính `getUserMedia`, vì iPhone có thể đang hỏi lại quyền.

**Bị ngắt giữa chừng**
- Trang ẩn, `pagehide`, track `ended`, context `interrupted`: dừng máy đọc và micro ngay, bỏ bản ghi dở, sang `paused`. Quay lại thấy "Đã tạm dừng" và "Tiếp tục", chạy lại lượt đang đứng.
- Đang chờ hộp hỏi quyền thì bỏ qua sự kiện ẩn. Luồng về mà trang vẫn ẩn thì đóng luồng.
- Track `mute` quá 2 giây thì coi là micro bận.
- Rời bài (gỡ component, Back, nút đóng): đóng track đồng bộ, đóng AudioContext, xóa bản ghi trong bộ nhớ, trả `audioSession` về `auto`.

### 3.4 Nhận ra lúc nói xong

`domain/detector.ts`, thuần. Mọi con số là hằng số một chỗ để chỉnh sau khi thử máy thật.

```ts
export type DetectorEvent = 'started' | 'nudge' | 'noisy' | 'end' | 'silent' | 'cap'
export interface TurnDetector {
  /** Trả sự kiện của khung này. Mỗi loại chỉ báo một lần. */
  push(levelDb: number, frameMs: number): DetectorEvent[]
  readonly started: boolean
  /** Có lúc nào vượt -50 dBFS sau 300ms đầu không: để quyết định giữ bản ghi khi bấm "Xong". */
  readonly audible: boolean
  /** 0 đến 1: phần khoảng im đã trôi qua, để vẽ vòng quanh nút "Xong". */
  readonly quiet: number
}
export function createTurnDetector(auto: boolean): TurnDetector
export function levelOf(samples: Float32Array): number      // RMS, sàn -90
```

| Luật | Giá trị |
|---|---|
| Hiệu chỉnh | 300ms đầu không tính là nói. Mức nền = mức thấp nhất trong đoạn đó, bỏ khung toàn số 0, kẹp -70 đến -30. Không có khung nào thì -50 |
| Mức nền về sau | Khung nhỏ hơn thì hạ theo ngay. Khi **không** đang nói, tăng tối đa 3 dB mỗi giây tới mức hiện tại. Đang nói thì đứng yên |
| Bắt đầu nói | mức >= max(nền + 12, -45). Hết nói khi mức < ngưỡng đó trừ 5 dB |
| `started` | đủ 150ms đang nói trong 300ms gần nhất |
| `end` | đã `started`, tổng tiếng nói từ 200ms, rồi im liền **3 giây** khi tổng tiếng nói dưới 1,5 giây, hoặc **2,2 giây** khi đã nói nhiều hơn. Nói tiếp thì đếm lại từ đầu |
| `nudge` | 6 giây chưa `started`: "Bạn cứ nói, máy đang ghi" |
| `silent` | 15 giây mà tổng tiếng nói dưới 200ms: đóng micro |
| `noisy` | nói liền 10 giây không có khoảng im 300ms: "Xung quanh hơi ồn. Nói xong thì bấm Xong" |
| `cap` | 30 giây: đóng micro, giữ bản ghi, báo "Dừng ở 30 giây" |

- **Bấm "Xong" thì tin người học:** giữ bản ghi khi `audible`. Chỉ hiện "Mình chưa thu được tiếng bạn" khi cả bản ghi gần như câm.
- 3 giây là để người mới còn chỗ tìm từ sau "Um… I'd like…". Vòng quanh "Xong" chạy dần trong lúc im để họ biết sắp hết lượt, và bấm "Xong" thì đi ngay.
- Công tắc "Tự nhận ra lúc nói xong", mặc định bật. Tắt thì chỉ "Xong" và `cap` kết thúc lượt.
- Tiếng máy lọt vào micro được chặn bằng: dừng hẳn máy đọc, chờ 250ms, bỏ 300ms đầu khỏi việc nhận tiếng.
- **Giới hạn đã biết:** tiếng người khác nói gần đó, hoặc tiếng ồn bắt đầu giữa lượt, có thể bị coi là giọng người học.

Mô phỏng: ồn đều -60 đến -25 dBFS mà người học im đều ra `nudge` rồi `silent`; từ dài 250ms được nhận; ngập ngừng 2,5 giây sau một mở đầu ngắn không bị cắt; tiếng gõ 80ms và tiếng vọng 250ms không tính; nói trên nền ồn -38 kết thúc đúng.

### 3.5 Thu và phát

```ts
// features/speak/audio/recorder.ts: chỗ duy nhất chạm micro
export interface Take { samples: Float32Array; sampleRate: number; ms: number }
export interface MicHandle {
  /** Đóng micro rồi trả bản ghi thô. */
  finish(): Take
  /** Đóng micro, bỏ bản ghi. */
  discard(): void
}
export interface Recorder {
  readonly supported: boolean
  /** Gọi đồng bộ trong cú chạm. */
  prepare(): void
  open(on: { samples(chunk: Float32Array): void; lost(problem: MicProblem): void }): Promise<MicHandle>
  /** Hủy lần open đang chờ, nếu có. */
  cancelOpen(): void
  play(take: Take, onEnd: () => void): () => void            // trả hàm dừng; onEnd không chạy khi bị dừng
  dispose(): void
}
export function createRecorder(): Recorder
export function micProblemOf(error: unknown): MicProblem

// features/speak/domain/samples.ts, thuần
export function trimSilence(take: Take): Take                // chừa 150ms trước, 250ms sau
export function normalizePeak(take: Take): Take              // đỉnh 0,9; khuếch đại tối đa 8 lần
export function barsOf(take: Take, count: number): number[]  // 0 đến 1, để vẽ sóng
```

**Luật vòng đời**
- Một số thế hệ, tăng mỗi khi `open`, `cancelOpen` hoặc `dispose`. **Sau mỗi `await`** (`resume`, `getUserMedia`, `addModule`) so lại số đó: cũ thì dừng mọi track vừa nhận và từ chối.
- `resume()` và `addModule()` mỗi thứ chờ tối đa 2 giây.
- `play()` có hẹn giờ dự phòng `take.ms + 1000`, nên phát cả cuộc không bao giờ đứng vì context bị treo.
- Một AudioContext cho cả bài. Trước mỗi lần thu hoặc phát, trạng thái khác `running` và `closed` thì `resume()`.

**Thu**
- Worklet là `audio/capture.worklet.js`, JS thuần, import bằng `?url&no-inline`. Bắt buộc là file cùng origin: bản nhúng `data:` bị `script-src 'self'` chặn. `globPatterns` đã precache `*.js`. Điều phối soát file có thật trong `dist/assets`.
- Worklet gom 2048 mẫu rồi gửi về, không ghi gì ra đầu ra. Nối thẳng `destination`: đầu ra câm nên không hú, và trình duyệt vẫn kéo dữ liệu.
- **Dự phòng:** worklet thiếu hoặc không tải được (có thể xảy ra khi mất mạng) thì dùng `createScriptProcessor(2048, 1, 1)`, không cần file nào. Cả hai hỏng mới báo không ghi âm được.

**iPhone**
- `navigator.audioSession` nếu có: `play-and-record` trước khi mở micro, `playback` sau khi đóng, `auto` khi rời bài. TypeScript chưa có kiểu này, tự khai trong `recorder.ts`.
- Màn nghe lại có dòng nhỏ "Tiếng nhỏ? Tăng âm lượng hoặc cắm tai nghe."

Bộ nhớ xấu nhất khoảng 35 MB (6 lượt, mỗi lượt 30 giây, 48 kHz), thường dưới 5 MB sau khi cắt im.

### 3.6 Nói theo từng câu (A2)

- 5 mẫu câu của bài. Id đã phát hành nên lưu được.
- Bấm để ghi, bấm để dừng, tối đa 12 giây, tự dừng theo cùng bộ nhận ra. Trước khi ghi luôn `stop()`. Đang ghi thì không có nút phát nào.
- "Nghe liền hai giọng": mẫu, nghỉ 300ms, rồi giọng bạn.
- "Cần luyện thêm" thêm id vào `again`, "Ổn rồi" gỡ ra. Hết 5 câu có tổng kết và "Luyện lại các câu này".
- Lỗi micro xử lý như 3.3, và cũng có chế độ không ghi âm.

### 3.7 Dữ liệu và ngày học

```ts
// features/speak/data/speak.ts: khóa callone:english:speak, qua createSlice
export interface SpeakData {
  /** Id bài -> ngày xong gần nhất của cuộc nói chuyện. */
  done: Readonly<Record<string, string>>
  /** Id mẫu câu cần luyện thêm, mới nhất ở cuối, tối đa 60. */
  again: readonly string[]
  stepwise: boolean      // mặc định false
  autoEnd: boolean       // mặc định true
}
```

- Trường hỏng thì riêng trường đó về mặc định. Id lạ giữ lại và bỏ qua.
- **Không lưu âm thanh, chữ đã gõ hay kết quả kiểm ý.**
- **Ngày học:** A1 ghi khi xong lượt cuối và số lượt bỏ qua không quá nửa. A2 ghi khi đã tự chấm đủ 5 câu. Chế độ không ghi âm cũng tính. Gọi `todayIsoDate()` tại lúc đó, lưu ngay; thoát trước khi nghe lại vẫn tính.
- Không đụng `progress`, `talk`, `phrases`.

### 3.8 Đúng nghĩa là được: bộ ý và luật kiểm

**Khi nào chạy.** Người học mở "Gõ câu bạn vừa nói để so ý", gõ rồi bấm "So ý". Chỉ có ở "Dừng từng lượt" và màn nghe lại, kể cả khi không ghi âm. Ô gõ: `lang="en"`, chữ từ 16px, tắt tự viết hoa, tự sửa và soát chính tả.

```ts
// features/speak/content/types.ts
export interface TurnAnswers {
  /** Đúng bằng reply.en của lượt. Test so để nội dung không lệch lượt khi bài đổi. */
  reply: string
  /** 3 đến 5 cách nói khác câu mẫu, tự nhiên. Hiện cho người học và luôn được chấp nhận. */
  accept: readonly string[]
  /** Mọi nhóm đều bắt buộc; một mẫu trong nhóm là đủ. */
  ideas: readonly (readonly string[])[]
  /** Mẫu trái ý. */
  wrong?: readonly { pattern: string; why: string }[]
  /** Gặp thì chỉ được "không chắc". */
  doubt?: readonly string[]
  /** Cụm vô hại, bỏ đi trước khi xét, ví dụ 'no fever'. */
  ignore?: readonly string[]
  /** Lượt là câu hỏi: ý bị phủ định thì "không chắc" chứ không "lệch". */
  question?: boolean
}
// Mẫu: các từ cách nhau bằng dấu cách, 'a|b' là chọn một.

// features/speak/domain/meaning.ts, thuần, không biết chữ tới từ đâu
export type Verdict = 'match' | 'unsure' | 'no'
export interface Judgement { verdict: Verdict; why?: string }
/** Trống thì trả null. */
export function judge(text: string, answers: TurnAnswers): Judgement | null
```

**Các bước**
1. Thường hóa cả câu lẫn mẫu: chữ thường, nháy thẳng, bung rút gọn (`can't` thành `can not`, `'ll` thành `will`, `that's` thành `that is`, `gonna` thành `going to`), số 0 đến 99 thành chữ, bỏ `um uh er ah hmm oh`, gộp từ lặp liền nhau. Dấu `. , ! ? ; :` thành **mốc ngắt vế**, không bị xóa.
2. Trùng `reply` hoặc `accept` (không kể mốc ngắt): **match**.
3. Bỏ các cụm `ignore`. Bỏ các cụm đưa đẩy có phủ định (`why not`, `I don't mind`, `I don't know`, `not sure`, `don't worry`) và nhớ là câu này nhiều nhất chỉ "không chắc".
4. Tìm ý: các từ của mẫu theo thứ tự, chen tối đa một từ giữa hai từ. Mốc ngắt không cản việc tìm ý.
5. Tìm `wrong`, viết liền. Nằm trọn trong một ý đã khớp thì bỏ qua. Bị phủ định thì xóa cả từ phủ định lẫn cụm đó ("not for here, to go"). Còn lại là trái ý thật.
6. **Bị phủ định** nghĩa là có `not`, `never`, `without` trong 3 từ phía trước. Cửa sổ đó **không vượt mốc ngắt vế** và không vượt `just`, `only`, `but`. Chữ "no" đứng riêng không phải phủ định.
7. Tìm ý lại trên phần còn lại rồi kết luận, dừng ở dòng đầu tiên đúng:

| Điều kiện | Kết quả |
|---|---|
| Có trái ý thật, đủ mọi ý (người học tự sửa lời) | unsure |
| Có trái ý thật, thiếu ý | no |
| Có ý chỉ xuất hiện ở dạng phủ định | no; lượt `question` thì unsure |
| Thiếu ý, dài quá 25 từ, hoặc có cụm đưa đẩy ở bước 3 | unsure |
| Còn từ phủ định không thuộc ý nào, hoặc có `doubt` | unsure |
| Còn lại | match |

**Câu chữ**

| Kết quả | Hiện |
|---|---|
| match | "Đúng ý rồi" |
| unsure | "Máy không chắc. Bạn so với mấy cách nói này rồi tự quyết nhé." |
| no | "Có vẻ lệch ý: {why}". Lệch vì phủ định thì why là "câu này đang nói ngược lại ý cần nói" |

- Người học luôn tự chọn được "Đúng ý" hay "Chưa đúng ý". Kết quả của máy chỉ chọn sẵn, không khóa.
- Dòng nhỏ dưới kết quả: "Máy so với các ý soạn sẵn, không thật sự hiểu và không chấm phát âm hay ngữ pháp."

**Dữ liệu mẫu: bài `coffee`**

| Lượt | `accept` | `ideas` | `wrong` |
|---|---|---|---|
| 1 | I'd like an iced coffee, please. / Could I get an iced coffee? / One iced coffee, please. | `[iced\|ice coffee, coffee with ice, cold coffee]`, `[can\|could\|may i have\|get, i would like, i will have\|take\|get, i want, give me, get me, one, please]` | hot; tea; can\|could you have\|get |
| 2 | Small, please. / Just a small. / I'll have a small. | `[small, smallest]` | medium; large; big |
| 3 | Takeaway, please. / I'll take it to go. / It's to go, thanks. | `[to go, take away, takeaway, take out, takeout, take it with me, take it home]` | for here; drink it here; stay here; eat in; have it here |
| 4 | A little bit, please. / Not too much, please. / Yes, but just a little. | `[little, a bit, not much, not too much, not a lot, less sugar, half sugar]` | no sugar; without sugar; a lot; lots of sugar; extra sugar |
| 5 | No, that's all, thank you. / Nothing else, thanks. / No, I'm good, thanks. | `[that is it\|all\|everything, nothing else, no thanks, no thank you, i am good\|fine\|okay, just that]` | me too; one more; another; can\|could i |
| 6 (`question`) | Do you take cards? / Is card okay? / Can I use my card? | `[card\|cards]`, `[pay, take, accept, use, okay\|ok\|fine, by card]` | your card; how much; cash |

Kết quả đã chạy thử, dùng làm test đầu tiên:

| Lượt | match | no | unsure |
|---|---|---|---|
| 1 | "Um, I'd like a cold coffee please", "i want one ice coffee", "not hot, iced coffee please" | "can I have a hot coffee", "iced tea please", "I don't want an iced coffee" | "coffee please", "can you have an iced coffee please" |
| 2 | "the small one thanks", "can I get a small" | "a large one please", "medium" | "yes please", "this one", "Why not, a small one", "why not a small one", "I don't mind, small" |
| 3 | "I'll take it away", "not for here, to go" | "for here please", "no, not to go" | "I'm going now" |
| 4 | "no, just a little", "not a lot" | "no sugar thanks", "a lot of sugar" | "yes please", "a small one please", "No I don't. Just a little", "no I don't just a little" |
| 5 | "no, I'm good", "nothing else" | "me too thanks", "yes, one more" | "yes", "okay" |
| 6 | "do you accept credit card", "is it okay to pay with card" | "how much is it", "can I pay cash", "can I have your card" | "can I not pay by card" |

Lượt 3 của `pharmacy`: `ignore: ['no fever', 'do not have a fever']`, `doubt: ['yes', 'yeah', 'fever']`. "no fever but a sore throat" phải ra match, "yes, just a sore throat" phải ra unsure.

**Câu tiếp theo của máy phải hợp với mọi câu được chấp nhận.** Nội dung `content/situations` không đổi, nên điều câu sau dựa vào phải là ý bắt buộc. Những lượt dễ sai:

| Lượt | Ý bắt buộc | Vì câu sau là |
|---|---|---|
| meeting 1 | chào làm quen ("nice to meet you" hoặc tương đương). Không bắt buộc nghe ra tên Minh | "Nice to meet you too" |
| weekend 1 | có hỏi lại Ben | "Not bad. Did you…" |
| repeat 3 | câu hỏi có hay không về thứ Năm, không nhận "What day?" | "Yes. And there's…" |
| repeat 6 | đồng ý nhận email | "I'll send it over now" |
| coffee 1, 5 | không nhận câu gọi thêm món | "That's three fifty" |
| restaurant 3 | xin thêm thời gian; chỉ "Not yet" là unsure | "Of course. So, what…" |
| restaurant 6 | xin tính tiền; chỉ "No, thanks" là unsure | "I'll bring it right over" |
| clothes 4 | chật **và** hỏi cỡ lớn hơn | "Here's a large" |
| clothes 6 | đồng ý mua | "You can pay over here" |
| directions 3 | rẽ trái **và** ngân hàng | "Yes, that's right" |
| directions 4 | hỏi có ATM không | "There's one inside" |
| ride 4 | hỏi thời gian, không phải quãng đường | "About twenty minutes" |
| hotel 1 | muốn nhận phòng | "Can I see your passport?" |
| hotel 3 | ba đêm | "My mistake. Three nights" |
| hotel 4 | hỏi giờ ăn sáng | câu sau là giờ |
| work-help 4 | nhờ chỉ cách cập nhật | "Sure. Click here…" |
| work-help 5 | hỏi bao lâu | "Just a couple of minutes" |
| pharmacy 1 | thuốc **và** đau đầu | "How long have you had it?" |
| pharmacy 5 | sau khi ăn | "That's right" |
| pharmacy 6 | buồn ngủ | "No, it shouldn't" |
| phone 2 | chiều thứ Năm | "We're full on Thursday" |
| phone 6 | hỏi cần mang gì | "Just your ID" |

- Tên riêng (Minh, Lan) không bao giờ là lý do kết luận "lệch".
- Lượt chỉ là lời lịch sự (cảm ơn, chào về) nhận rộng.
- **Soát chéo:** một agent khác chỉ thấy câu của người kia, `cue` và câu sau, viết 5 câu đáp đúng ý và 3 câu lệch cho mỗi lượt. Câu đúng ý nào bị chấm "no" thì phải sửa bộ ý. Câu lệch nào được "match" thì xét lại.

### 3.9 Chuyển động

- `en-card-in` khi đổi câu ở A2, `en-bubble` cho câu mới, `en-ripple` quanh avatar người kia khi máy nói, `en-pop` khi "Đúng ý", `Celebration` khi xong cả cuộc.
- Vòng quanh micro: `transform: scale()` theo mức âm, đặt bằng biến CSS qua ref, khoảng 20 lần mỗi giây, không qua state React.
- 12 vạch mức âm: `scaleY`, cùng nhịp. Sóng của bản ghi là vạch tĩnh từ `barsOf`, vào bằng `en-rise`; phần đã phát đổi màu.
- Vòng đếm im quanh "Xong" đọc từ `quiet`.
- Giảm chuyển động: bỏ vòng phóng to, giữ vạch mức âm không có transition, có chấm tĩnh "Đang ghi" và đồng hồ. Không được mất thông tin.

### 3.10 Trợ năng

- Đổi lượt được báo qua `role="status"`: "Tới lượt bạn, ý cần nói: …", "Đã ghi xong". Vùng này trống trong lúc ghi, để trình đọc màn hình không nói vào micro.
- Focus vào "Xong" khi bắt đầu ghi. `useTapGuard` cho nút đi tiếp, tự chấm và "Xong" (350ms đầu của lượt).

### 3.11 File và giao diện ghép

```
features/speak/
  routes.ts  paths.ts  HomeEntry.tsx
  content/{types,index,check}.ts (+ test)   content/answers/<12 bài>.ts
  domain/{conversation,detector,samples,meaning,playlist}.ts (+ test)
  audio/{recorder.ts,capture.worklet.js}
  data/speak.ts (+ test)   hooks/   components/
  pages/{SpeakListPage,ConversationPage,LinesPage}.tsx
```

```ts
export const speakRoutes: RouteObject[]        // speak, speak/:id, speak/:id/lines
export const speakPaths = { list: () => '/english/speak', talk: (id: string) => `/english/speak/${id}`,
  lines: (id: string) => `/english/speak/${id}/lines` } as const
export function SpeakHomeRow(): ReactNode      // "Luyện nói", "Nói chuyện với máy, nghe lại giọng mình"
```

- `SpeakHomeRow` là một `ListRow`, `leading` là `IconTile` có hình micro và màu riêng, để nổi hơn các dòng icon xám.
- Bài đã phát hành và 12 bộ đáp nối bằng id trong `released.ts` của `content/situations`. Tính năng này không có id nội dung mới nên không cần `released.ts` riêng.
- Trong một bài URL không đổi: iPhone từng hỏi lại quyền khi URL đổi.

---

## 4. Lớp nhận giọng (bản nối tiếp, ship sau Luyện nói)

**Chủ app đã duyệt ngày 2026-12-27**, sau khi được báo rõ rủi ro dưới đây, với điều kiện tắt sẵn và người dùng tự bật. Trình duyệt có thể gửi giọng nói cho hãng làm ra nó (Google, Microsoft, Apple). CSP không chặn được, vì chính trình duyệt gửi chứ không phải trang web.

Bản Luyện nói đầu tiên không có dòng code nào chạm `SpeechRecognition`, kể cả hằng số chờ sẵn. Chỗ nối là `judge(text, answers)`.

Bản nối tiếp thêm `features/speak/recognition/`, gỡ bằng cách xóa thư mục và một chỗ gọi:

```ts
export interface Transcriber {
  /** false: máy này không vừa nghe chữ vừa ghi âm được. */
  readonly keepsRecording: boolean
  start(track?: MediaStreamTrack): void
  /** Không quá 1,5 giây. Các bản chữ có thể có, chắc nhất đứng đầu. Rỗng nếu không nghe được. */
  finish(): Promise<string[]>
  abort(): void
}
```

- Nhiều bản chữ: có bản nào `match` và bản đầu không phải `no` thì `match`. Bản đầu `no` và không bản nào `match` thì `no`. Còn lại `unsure`. Thêm bảng lỗi nghe nhầm theo lượt ("two go" là "to go") khi có dữ liệu thật.
- Tắt mặc định. Công tắc nằm trong Luyện nói, lưu ở trường mới `recognition: 'off' | 'device' | 'cloud'` của khóa `speak`.
- Hỏi trước khi bật: "Để đọc lời bạn thành chữ, trình duyệt có thể gửi giọng nói của bạn cho hãng làm trình duyệt (Google, Microsoft, Apple). Bản ghi âm để nghe lại vẫn chỉ nằm trên máy."
- Ưu tiên nhận trên máy: chỉ đặt `processLocally = true` **sau khi** `available()` trả `available`. Trình duyệt không hỗ trợ sẽ bỏ qua thuộc tính này trong im lặng và gửi ra ngoài. Không bao giờ tự rơi sang đường mạng.
- Nhận giọng không được kết thúc hay chặn lượt. Bắt đầu sau khi máy đọc xong, `abort()` trước câu kế và khi rời bài.

| Nền tảng | Cách làm, phải thử lại lúc làm |
|---|---|
| Chrome máy tính | Ghi âm và nhận giọng cùng lúc từ một track |
| Edge máy tính | Không đưa track |
| Android | Có thể không chạy cùng lúc được. Mặc định ghi âm; "Kiểm nghĩa, không ghi âm" là lựa chọn riêng |
| iPhone | Chưa mở: bản nghiên cứu ghi nhận lỗi WebKit 321436 đúng kiểu nghe, nói xen kẽ này |

---

## 5. Tính năng B: Nghe chép

### 5.1 Màn hình

```
 /english/dictation                Mở đầu
┌──────────────────────────────┐ ┌──────────────────────────────┐
│ ←  Nghe chép                 │ │ ✕  Cái cây của Nora          │
│ Nghe cả cảnh rồi chép lại.   │ │ Nora vừa về sau hai tuần đi  │
│ Cảnh tự soạn, kiểu phim.     │ │ xa. Cô ấy nhờ Sam tưới cây.  │
│ Dễ                           │ │     (N) Nora    (S) Sam      │
│ (i) Cái cây của Nora   82% › │ │ [    ▷ Nghe cả cảnh        ] │
│ (i) Chìa khóa biến mất       │ │ ●●●○○○○○○○○○                 │
│     Đang dở               ›  │ │ ( Cả đoạn | Từng câu )       │
│ Vừa                          │ ├──────────────────────────────┤
│ …                            │ │ [      Bắt đầu chép        ] │
└──────────────────────────────┘ └──────────────────────────────┘

 Cả đoạn, lần đầu                  Từng câu
┌──────────────────────────────┐ ┌──────────────────────────────┐
│ ✕  Cái cây của Nora          │ │ ✕  Cái cây của Nora     4/12 │
│ [▷ Cả cảnh]          [Chậm]  │ │ (N) ✓ Sam, I'm home! How …   │
│ [‹]  [▷ Nghe lại câu 3]  [›] │ │ (S) ✓ It's great. I gave …   │
│ ┌──────────────────────────┐ │ │ ┌ (S) Sam đang nói  ▁▅▃ ───┐ │
│ │ Sam I'm home how is my   │ │ │ │ [▷ Nghe] [Chậm]          │ │
│ │ plant                    │ │ │ │ ┌──────────────────────┐ │ │
│ │ it's great I gave it _   │ │ │ │ │ of course I talk _   │ │ │
│ └──────────────────────────┘ │ │ │ └──────────────────────┘ │ │
│ Đã lưu                       │ │ │ Không nghe ra [Kiểm tra] │ │
│ [         Chấm bài         ] │ │ └──────────────────────────┘ │
└──────────────────────────────┘ └──────────────────────────────┘

 Cả đoạn, sửa từng câu             Kết quả
┌──────────────────────────────┐ ┌──────────────────────────────┐
│ 61% · 9 từ thiếu, 4 gần đúng │ │          ( 74% )             │
│ N ✓ Sam, I'm home! How is …  │ │ Lần đầu 74%, sau khi sửa 92% │
│ S (▷) it's great I gave it   │ │ [ ▷ Nghe cả cảnh ]           │
│   [____] every [days~]       │ │ N  Sam, I'm home! How is …   │
│   ┌────────────────────────┐ │ │ S  It's great. I gave it …   │
│   │ it's great I gave it … │ │ │    Nghĩa                     │
│   └────────────────────────┘ │ │ [Chép lại 4 câu chưa trọn]   │
│ [Gợi ý chữ đầu][Xem đáp án]  │ │                              │
│ [         Chấm lại         ] │ │                              │
└──────────────────────────────┘ └──────────────────────────────┘
```

### 5.2 Luồng

1. **Mở đầu:** bối cảnh, tên và mặt hai nhân vật, cách chép. Tên hiện sẵn nên không là bẫy chính tả. Không có chữ lời thoại.
2. Nghe cả cảnh bao nhiêu lần cũng được, rồi "Bắt đầu chép". Bắt đầu mà chưa nghe cũng được.
3. **Cả đoạn:** một ô chữ cao cố định và tự cuộn bên trong, nghe cả cảnh hoặc từng câu. "Nghe lại câu n" là một chạm, `‹ ›` đổi câu và đọc luôn câu đó. Hàng nút nghe dính ngay trên ô chữ. Không bắt buộc xuống dòng hay ghi tên người nói.
4. **Từng câu:** một ô cho câu đang chép, các câu xong xếp thành kịch bản phía trên. Vào câu mới thì tự đọc nếu `autoSpeak` bật.
5. **Chấm lần đầu tính điểm.** Màn chấm chỉ đánh dấu, không lộ từ thiếu. "Gợi ý chữ đầu" chỉ có từ lúc này nên không ảnh hưởng điểm.
6. **Sửa.** Ở "Cả đoạn", sau lần chấm đầu màn đổi thành **từng câu một ô ngắn**, điền sẵn phần người học đã gõ cho câu đó. Câu trọn thì khóa và hiện dấu kiểm. Mỗi câu có nút nghe riêng. Chấm lại không giới hạn.
7. "Xem đáp án" lộ chữ và chốt các câu chưa trọn. Đúng hết thì tự sang kết quả. "Không nghe ra" ở từng câu: lộ câu đó, 0 điểm nếu chưa chấm lần nào.
8. **Kết quả:** điểm lần đầu, điểm sau khi sửa, lời thoại đầy đủ có đánh dấu, nghĩa, nghe lại có tô sáng câu đang đọc. "Chép lại các câu chưa trọn" là lượt luyện từng câu, không đổi `best`, không lưu nháp.

Mỗi cảnh chỉ có một bản nháp. Mở cảnh đang dở thì hỏi "Chép tiếp" hay "Làm lại từ đầu". Đổi cách chép khi có nháp cũng là làm lại, phải xác nhận.

### 5.3 Phát một cảnh

- Mỗi câu một lượt `speak(en, { cast, id, onEnd })`. Nghỉ 450ms rồi câu kế. `unlock()` trong cú chạm.
- Tốc độ thường là mặc định của `useSpeech`, chậm là `SLOW_RATE`.
- Dừng rồi phát lại từ đầu câu đang đứng. Không dùng `pause()` và `resume()`. Trang ẩn thì dừng.
- `useWakeLock` bật khi đang phát cả cảnh.
- Phân biệt người nói còn bằng avatar, tên và màu, không chỉ bằng giọng.
- Lời nhắc cố định: "Không nghe thấy? Tăng âm lượng và tắt chế độ im lặng."
- Máy không có `speechSynthesis`: ẩn dòng ở trang chính; vào thẳng link thì `EmptyState` như Luyện nghe.

### 5.4 Bàn phím điện thoại

- `<textarea lang="en" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false}>`, chữ từ 16px, tối đa 2000 ký tự (một câu: 200).
- **Bộ gõ tiếng Việt:** gặp `đ` hoặc dấu tiếng Việt (sau NFD) thì báo **ngay khi đang gõ** (chậm 500ms): "Bàn phím đang gõ tiếng Việt. Chuyển sang tiếng Anh rồi sửa lại." Còn chữ có dấu thì nút chấm không chấm, để điểm lần đầu không bị oan.
- Không có khu chân ở màn đang gõ, vì `h-dvh` không co theo bàn phím iPhone. Nút nghe, ô chữ và nút chấm nằm liền nhau trong vùng cuộn. Khi focus thì `scrollIntoView({ block: 'nearest' })`.
- Nút nghe `preventDefault` ở `pointerdown` để bàn phím không đóng.
- Từng câu: giữ nguyên một phần tử `textarea`, focus đồng bộ trong cú chạm "Câu tiếp".
- Enter là "Kiểm tra" ở từng câu (trừ khi `isComposing`), là xuống dòng ở cả đoạn.

### 5.5 Chấm từng từ

```ts
// features/dictation/domain/align.ts, thuần
export type Mark =
  | { kind: 'ok' | 'near' | 'wrong'; typed: string; expected: string; line: number }
  | { kind: 'missing'; expected: string; line: number }
  | { kind: 'extra'; typed: string; line: number }          // typed: chữ gốc người học gõ
export interface Grade { marks: readonly Mark[]; points: number; max: number; percent: number; apostrophe: boolean }
export function grade(lines: readonly string[], typed: string, names?: readonly string[]): Grade
/** Phần người học đã gõ của từng câu, để điền sẵn ô sửa. */
export function typedByLine(grade: Grade, lineCount: number): string[]
export function looksVietnamese(typed: string): boolean
```

**Thường hóa hai bên**
- NFKC, chữ thường, nháy thẳng. Bỏ dấu câu, giữ nháy đơn trong từ. Gạch nối và dấu hai chấm thành khoảng trắng.
- **Chữ số thành chữ** (`2` thành `two`, `7:30` thành `seven thirty`), 0 đến 99. Không đổi ngược lại, vì khi đó `two` thành `2` và không còn khớp cặp đồng âm `to/two`.
- Một bảng nhỏ cho `okay/ok`, `mister/mr`, chính tả Anh và Mỹ.
- Ở cả đoạn, bỏ `Tên:` đầu dòng.

**Quy hoạch động trên từ**

| Phép | Giá |
|---|---|
| Trùng | 0 |
| 1 từ bằng 2 từ: rút gọn (`i'm`/`i am`, `it's`/`it is`/`it has`, `X're`/`X are`, `can't`/`cannot`/`can not`…) hoặc từ ghép (`alright`/`all right`) | 0 |
| Thiếu hoặc thừa `oh um uh ah hmm` | 0 |
| Gần đúng | 0,6 |
| Sai, thiếu, thừa | 1 |

Bằng giá thì ưu tiên: trùng, sai, thiếu, thừa.

**Gần đúng** (vàng, nửa điểm) là một trong:
- Đồng âm: to/too/two, your/you're, its/it's, there/their/they're, red/read, know/no, hear/here, for/four, right/write, new/knew, our/hour, week/weak, meet/meat, buy/by/bye, one/won, eight/ate, where/wear, see/sea, son/sun.
- Chỉ lệch đuôi `-s`, `-d`, `-ed`: "Nghe kỹ đuôi từ".
- Lệch một ký tự hoặc đảo hai ký tự ở từ từ 4 chữ. Tên nhân vật được lệch 2.

**Luật riêng**
- `can` và `can't` luôn là sai.
- Thiếu nháy đơn (`dont`) vẫn đúng, kèm lời nhắc. Bản thiếu nháy mà là từ khác (`its were well ill id lets`) thì gần đúng.
- Không có từ điển nên `walk` và `work` có thể ra gần đúng. Chấp nhận.

**Điểm** = (đúng + 0,5 × gần đúng) / (số từ của câu, không kể từ đệm, + số từ thừa).

| Câu gốc | Gõ | Điểm |
|---|---|---|
| I'm not making a sandwich. | i am not making sandwich | 4/5 |
| It was written in big red letters. | It was writen in big read letter | 5,5/7 |
| You owe me lunch. | you all me a lunch | 3/5 |
| Meet me at seven thirty. | meet me at 7:30 | 5/5 |
| I don't know. People are strange. | i dont know people're strange | 6/6, nhắc nháy đơn |
| Oh. Was that your name? | was that you're name | 3,5/4 |
| We need two tickets. | we need to tickets | 3,5/4 |

Lần chấm đầu của cả đoạn: nối mọi câu, mỗi từ mang số câu, so **một lần** rồi gom theo câu. Bỏ sót một câu không làm lệch các câu sau. Từ thừa thuộc câu của từ gốc đứng trước. Từ lần hai, chấm từng câu với ô của nó rồi cộng lại.

### 5.6 Dữ liệu và ngày học

```ts
// features/dictation/data/dictation.ts: khóa callone:english:dictation
export type Mode = 'whole' | 'line'
export interface Draft {
  rev: number
  mode: Mode
  /** 'whole', trước lần chấm đầu: chữ đang gõ. */
  passage: string
  /** Chữ ở lần chấm đầu. 'whole': đúng một phần tử, cả đoạn. 'line': theo câu, '' là không nghe ra. Rỗng: chưa chấm. */
  first: readonly string[]
  /** Chữ hiện tại của từng câu. Ở 'whole' chỉ có sau lần chấm đầu. */
  lines: readonly string[]
  /** 'line': câu đang chép. 'whole': luôn 0. */
  line: number
  /** Các câu đã xem đáp án. */
  revealed: readonly number[]
}
export interface DictationData {
  mode: Mode                   // cách chép dùng gần nhất, mặc định 'whole'
  drafts: Readonly<Record<string, Draft>>
  done: Readonly<Record<string, { date: string; best: number }>>   // best: % lần đầu cao nhất
}
```

- Lưu chữ thô rồi tính lại dấu, để sửa thuật toán không làm hỏng dữ liệu cũ.
- Ghi nháp khi chấm, khi ngừng gõ 500ms, khi trang ẩn và khi rời trang. Khác luật "Không lưu bài dở" của bản 2, vì một bài mất 5 đến 10 phút. Xong bài thì xóa nháp.
- `rev` khác thì bỏ nháp, giữ `done`. Id lạ giữ lại và bỏ qua.
- **Ngày học:** khi mọi câu đã trọn hoặc đã xem đáp án, và phần tự chép đủ. Từng câu: ít nhất nửa số câu đã chấm ít nhất một lần. Cả đoạn: đã chấm và số từ gõ ở lần đầu từ nửa số từ của cảnh. Xem đáp án khi chưa chấm lần nào thì không ghi ngày, không ghi `best`.

### 5.7 Nội dung

```ts
export interface Scene {
  id: string                   // kebab-case, ghi vào released.ts rồi thì không đổi, không xóa
  rev: number                  // tăng khi đổi chữ tiếng Anh hay thứ tự câu
  level: 1 | 2 | 3
  title: string
  setting: string
  icon: SceneIcon              // 'plant' | 'key' | 'coffee' | 'briefcase' | 'drum' | 'train' | 'gift' | 'moon', bảng icon riêng
  hue: number
  cast: Readonly<Record<CastRole, string>>       // tên; mỗi cảnh đúng một nữ, một nam
  lines: readonly { who: CastRole; en: string; vi: string; note?: string }[]
}
```

| id | Tên | Mức | Câu | Cảnh |
|---|---|---|---|---|
| `plant` | Cái cây của Nora | 1 | 12 | Sam chăm hộ một cái cây suốt hai tuần, hóa ra là cây nhựa |
| `lost-keys` | Chìa khóa biến mất | 1 | 8 | Sắp trễ, tìm khắp nhà, chìa khóa ở chỗ không ngờ |
| `wrong-coffee` | Nhầm ly cà phê | 1 | 10 | Hai người lạ cầm nhầm ly, không ai chịu nhận |
| `job-nerves` | Năm phút trước phỏng vấn | 2 | 10 | Than thở với người ngồi cạnh, người đó là sếp phỏng vấn |
| `neighbor-drums` | Hàng xóm tập trống | 2 | 12 | Sang than phiền rồi bị rủ vào ban nhạc |
| `last-train` | Chuyến tàu cuối | 2 | 12 | Hai người lỡ tàu, mỗi người giấu một lý do |
| `surprise-party` | Giữ bí mật | 3 | 14 | Cố giấu tiệc bất ngờ, càng nói càng lộ |
| `night-shift` | Tiếng động ở văn phòng | 3 | 14 | Hai bảo vệ đi tìm nguồn tiếng động lúc nửa đêm |

Mục tiêu 8 cảnh. Ship được khi có đủ 3 cảnh mức 1 và ít nhất 2 cảnh mức 2. Màn danh sách không nhắc cảnh chưa có.

**Cảnh mẫu `plant`**

| # | Ai | en | vi |
|---|---|---|---|
| 1 | Nora | Sam, I'm home! How is my plant? | Sam, tớ về rồi! Cây của tớ sao rồi? |
| 2 | Sam | It's great. I gave it water every day. | Tốt lắm. Ngày nào tớ cũng tưới. |
| 3 | Nora | Every day? For two weeks? | Ngày nào cũng tưới? Suốt hai tuần? |
| 4 | Sam | Of course. I talked to it too. | Tất nhiên. Tớ còn nói chuyện với nó nữa. |
| 5 | Nora | Sam, that plant is plastic. | Sam, cây đó bằng nhựa mà. |
| 6 | Sam | Plastic? But it looks so happy. | Nhựa á? Nhưng trông nó vui lắm. |
| 7 | Nora | Didn't you touch the leaves? | Cậu không sờ vào lá à? |
| 8 | Sam | I thought it was just shy. | Tớ tưởng nó chỉ nhút nhát thôi. |
| 9 | Nora | So where is my real plant? | Vậy cây thật của tớ đâu? |
| 10 | Sam | You have a real plant? | Cậu có cây thật à? |
| 11 | Nora | It was in the kitchen, by the window. | Nó ở trong bếp, cạnh cửa sổ. |
| 12 | Sam | Oh. I thought that was a salad. | Ồ. Tớ tưởng đó là rau trộn. |

**Luật soạn**
- Tự soạn hoàn toàn. Không trích, không phỏng sát một cảnh, nhân vật, câu cửa miệng hay thương hiệu có thật. Giao diện nói "Cảnh tự soạn, kiểu phim", không bao giờ nói "trích phim".
- Mỗi câu tối đa 12 từ, mức 1 tối đa 9. Tiếng Anh nói, có rút gọn. Không chữ số, ký hiệu, `gonna/wanna`, chữ có dấu.
- Không để cả câu phụ thuộc một cặp đồng âm hay ngữ điệu. Tên ngắn, dễ nghe, không trùng từ thường.
- Một agent khác soát: lời có tự nhiên không, có giống cảnh phim nào họ biết không.

### 5.8 Chuyển động

- Vạch âm trên avatar đang nói: `en-typing` cho các vạch con, viền `en-ripple`.
- Từ đã chấm vào bằng `en-rise` so le theo `--i`. Câu trọn `en-pop`, có sai `en-shake`. Câu xong vào kịch bản bằng `en-bubble`.
- Kết quả: `ProgressRing`, và `Celebration` khi từ 80%.
- Đúng, gần đúng, sai phân biệt bằng cả màu lẫn dấu (gạch dưới lượn, gạch ngang, ô trống), và có chữ ẩn cho trình đọc màn hình.

### 5.9 File và giao diện ghép

```
features/dictation/
  routes.ts  paths.ts  HomeEntry.tsx
  content/{types,index,released}.ts  content/scenes/*.ts  content/scenes.test.ts
  domain/{align,draft}.ts (+ test)   data/dictation.ts (+ test)
  hooks/useScenePlayer.ts   components/   pages/{DictationListPage,DictationPage}.tsx
```

```ts
export const dictationRoutes: RouteObject[]    // dictation, dictation/:id
export const dictationPaths = { list: () => '/english/dictation', scene: (id: string) => `/english/dictation/${id}` } as const
/** "Nghe chép"; phụ đề "Nghe cả cảnh, chép lại từng lời" hoặc "Đang chép dở". null khi máy không đọc được. */
export function DictationHomeRow(): ReactNode
```

`HomeEntry` không import nội dung cảnh. Id cảnh lạ trên URL thì `EmptyState`.

---

## 6. Nghiệm thu

### 6.1 Unit, A

- **`detector`:** ồn đều -42, -35, -30 mà người học im thì không `started`, không `end`; từ dài 250ms; mở đầu ngắn rồi ngập ngừng 2,5 giây không bị cắt; đã nói dài thì im 2,2 giây là xong; tiếng gõ ngắn; tiếng vọng 300ms đầu; ồn bắt đầu giữa lượt ra `noisy`; toàn số 0; `cap`; `autoEnd` tắt.
- **`conversation`:** đủ 6 lượt; lượt đầu không có câu của người kia; nói lại khi máy đang nói; nghe lại câu của máy khi đang ghi; hủy khi đang hỏi quyền; sự kiện mang mã cũ; ẩn trang ở mọi trạng thái; chuyển sang không ghi âm giữa chừng; ngày học khi bỏ qua đúng nửa và quá nửa.
- **`samples`:** cắt im, giới hạn khuếch đại, bản ghi toàn im, `barsOf`. **`playlist`:** có lượt bỏ qua. `micProblemOf` theo từng tên lỗi.
- **`meaning`:** từng dòng của bảng kết luận, cộng mọi câu thử ở 3.8.
- **Nội dung, cả 71 lượt:**
  - số bộ ý bằng số lượt, `reply` khớp `reply.en`;
  - câu mẫu, mọi `accept`, và mọi `alt`, `orders` của mẫu câu cùng chữ với câu đáp ra match, **kể cả khi bỏ bước so nguyên văn**;
  - thêm "um" và bung rút gọn vẫn match;
  - câu sai có sẵn trong bài không được match, trừ danh sách ngoại lệ ghi rõ lý do (chỉ sai ngữ pháp);
  - mỗi lượt ít nhất 3 câu đúng và 3 câu sai hoặc khó, có kết quả mong đợi;
  - mỗi `wrong` có `why` tiếng Việt.

### 6.2 E2E, A (điện thoại và máy tính)

- `document.featurePolicy.allowsFeature('microphone')` là true dưới header thật.
- **Một test thu thật** với `--use-fake-device-for-media-stream`, `--use-fake-ui-for-media-stream`: có bản ghi, phát lại được. Kết thúc bằng "Xong" vì tiếng giả kêu theo nhịp. Hai cờ này là `launchOptions` nên đặt ở đầu file spec, không đặt trong `describe` được. Chưa biết `msedge` không giao diện có nhận hai cờ này không.
- Các test khác thay `getUserMedia` trong chính spec: dao động ký qua `createMediaStreamDestination` (nói rồi im để thử tự dừng), từ chối theo tên lỗi, hoặc gỡ `mediaDevices`.
- Trọn bài `coffee` không chạm nút nào giữa các lượt; tải lại vẫn thấy đã xong và ngày học được ghi.
- **Sau mỗi lượt, khi máy nói và sau khi rời bài, mọi track đều `ended`.** Không lần `speak` nào bắt đầu khi còn track sống. Trong `opening` và `recording` không có nút loa nào trên màn.
- "Nghe lại câu của máy" khi đang ghi: track `ended` trước khi máy đọc, rồi lượt mở lại.
- Rời bài khi `getUserMedia` còn đang chờ: luồng về sau đó cũng `ended`.
- `addModule` hỏng thì vẫn ghi được bằng đường dự phòng.
- **Mất mạng:** một `describe` bật service worker, tải lại dưới service worker, ngắt mạng, mở bài và ghi được.
- Bị chặn, không có micro, không hỗ trợ: đều đi hết bài bằng "Luyện không ghi âm".
- Không nói gì; ẩn trang giữa lượt; nói lại một lượt; "Dừng từng lượt".
- Gõ câu khác mẫu mà đúng ý; gõ câu lệch ý; gõ câu mơ hồ thì không có chữ "sai" hay "lệch" nào.
- `SpeechRecognition` và `webkitSpeechRecognition` thay bằng bẫy: không bao giờ được khởi tạo.
- `fakeSpeech` với `missing` và `silent`. `watchProblems` rỗng. Một lượt `reducedMotion`.

### 6.3 Unit và E2E, B

- `align`: bảng ví dụ 5.5; bốn cặp to/two, for/four, won/one, ate/eight ra gần đúng ở cả hai chiều; `can`/`can't`; từ ghép; nhồi từ thừa; ô trống; bỏ sót một câu ở cả đoạn; `typedByLine` ghép lại đủ chữ đã gõ; mọi câu của mọi cảnh tự chấm 100%.
- `looksVietnamese`: Telex và VNI ra true, nháy cong và gạch ngang dài ra false.
- Cảnh: id duy nhất, không mất id đã phát hành, đúng một nữ một nam, đủ hai người nói, giới hạn từ và ký tự. Reader với dữ liệu rác.
- E2E: trọn cảnh ở cả đoạn, gồm sửa theo từng ô và câu trọn bị khóa; trọn cảnh từng câu; tải lại trước và sau lần chấm đầu rồi chép tiếp; xem đáp án sớm không ghi `best`; chữ có dấu được báo khi đang gõ và không bị chấm; không có giọng đọc; ở 390px nút chấm nằm trong màn hình; hai nhân vật có cao độ khác nhau (đọc `pitch` của utterance giả ngay trong spec, danh sách giọng rỗng nên phải là 1.15 và 0.8).

### 6.4 Chung

- `npm run check`, `npm run build`, các `e2e/english*.spec.ts` cũ xanh. Chỉ đúng một câu chữ trong `english-talk.spec.ts` được sửa (2.2).
- Ảnh sáng, tối, 390px và 1280px; mỗi màn tối đa một nút màu nhấn.
- Mỗi tính năng ship riêng theo mục 11 bản 2. Sau khi A lên production, kiểm header `microphone=(self)` và mở thử một bài.

---

## 7. Không thử được ở đây

Chủ app cần thử trên máy thật, theo thứ tự quan trọng:
1. **iPhone, cả Safari lẫn app đã cài:** có hỏi quyền lại ở mỗi lượt không, và sau khi mở lại app.
2. Sau khi micro đóng, giọng máy có nhỏ đi hoặc chạy sang loa trong không.
3. Máy có tự nhận ra lúc nói xong không, ở phòng yên và ở quán ồn. 2,2 và 3 giây có vừa không.
4. Màn hình có tự tắt giữa cuộc nói chuyện không, nhất là app đã cài trên iPhone.
5. Bản ghi có dính đuôi giọng máy không, và có mất tiếng đầu câu không.
6. Gạt im lặng, tai nghe Bluetooth (micro mở có thể chậm 1 đến 2 giây), cuộc gọi đến giữa lượt.
7. Nghe chép: hai giọng có khác nhau rõ không; bàn phím có che nút chấm không; bàn phím có giữ mở khi sang câu không.
8. Mở link trong Zalo hoặc Facebook: có hiện đúng lời giải thích không.

Nếu mục 1 hoặc 2 hỏng nặng, có hai núm chỉnh trong `recorder.ts` mà không đổi luồng: bỏ `audioSession`, hoặc tắt khử vọng, khử ồn và tự tăng âm trong `getUserMedia`.

## 8. Rủi ro và giới hạn phải ghi vào tài liệu

| Rủi ro | Cách giảm |
|---|---|
| Kiểm ý chấm nhầm | Không chắc thì không nói lệch; người học luôn tự quyết; soát chéo cả 71 lượt |
| Người học tưởng máy hiểu | Lời ngay ở màn mở đầu (3.1) và dưới kết quả so ý |
| Tự dừng sai lúc, tiếng người khác bị tính là giọng mình | Nút "Xong" lớn, "Nói lại câu vừa rồi", tắt được tự nhận ra |
| Mỉa mai, phủ định kép, ngữ điệu không nhận ra | Ghi trong `speak.md` |
| Tiếng Anh chưa có người bản ngữ soát | Ghi rõ trong `speak.md` và `dictation.md` |

## 9. Câu hỏi cho chủ app (không chặn việc làm)

**Có cho phép lớp nhận giọng ở mục 4 không?** Có thì máy tự đọc lời nói thành chữ để kiểm ý, đổi lại giọng nói có thể được gửi cho hãng làm trình duyệt. Chưa trả lời thì bản ship dùng cách tự so và gõ lại câu.
