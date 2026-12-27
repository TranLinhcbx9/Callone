# Thiết kế: Học tiếng Anh, bản 2: giao tiếp

Ngày 2026-12-27. Nhánh `feat/english-lessons` (đang trùng `origin/main`). Chủ app giao tự quyết thiết kế, ưu tiên tiếng Anh giao tiếp, xong tính năng nào thì commit và deploy tính năng đó.

Tài liệu này dựa trên việc đọc code. **Chưa build, chưa test, chưa thử điện thoại.** Đường dẫn code tính từ `src/modules/english/` nếu không ghi khác.

## 1. Tóm tắt

| Thứ tự ship | Tính năng | Route | Người học được gì |
|---|---|---|---|
| 1 (kèm nền) | **Hội thoại** (`talk`) | `/english/talk`, `/english/talk/:id` | 12 bài tình huống: nghe, chọn câu đáp tự nhiên, rồi đóng vai |
| 2 | **Mẫu câu** (`phrases`) | `/english/phrases`, `/english/phrases/review` | 100 câu nguyên vẹn, ôn theo lịch nhớ: ghép câu, rồi tự nói và lật thẻ |
| 3 | **Luyện nghe** (`listen`) | `/english/listen` | Phân biệt câu dễ nghe nhầm, nghe rồi ghép lại câu |
| 4 | **Phản xạ** (`quick`) | `/english/quick` | Nghe một câu, đáp ngay trước khi hết giờ |

Mạch sản phẩm: gặp câu trong tình huống (1), giữ câu trong trí nhớ (2), nghe ra câu (3), bật ra câu nhanh (4). Mỗi tính năng dùng được khi các tính năng sau chưa có.

**Mục tiêu**
- Luyện nguyên câu trong tình huống thật, mỗi lượt 2 đến 5 phút.
- Câu do máy chấm chỉ có một đáp án hợp lý. Chọn sai có lý do bằng tiếng Việt.
- Giao diện sinh động hơn mà vẫn là sổ tay giấy ấm.
- Cách học từ vựng, lịch ôn từ và dữ liệu cũ không đổi.

**Không làm**
- Ghi âm hay chấm phát âm: micro bị chặn. Giao diện không được nói app "nghe" người học.
- Khóa bài, điểm kinh nghiệm, huy hiệu, bảng xếp hạng, âm thanh hiệu ứng.
- Trò ghép cặp từ với nghĩa: trùng với bài từ vựng.
- Sao lưu, đồng bộ: vẫn cần, nhưng là việc khác.
- Thêm thư viện. Sửa `vercel.json`, CSP, `vite.config.ts`, `src/shared/`, `src/styles/`, module khác, `domain/bank.ts`.

**Vẫn là thất bại nếu:** có câu máy chấm mà hai lựa chọn đều hợp lý; tiến độ từ vựng bị đổi; có liên kết tới tính năng chưa ship; hiệu ứng làm người học phải chờ; máy không có giọng đọc thì kẹt.

## 2. Điều đã kiểm trong code

- `storage.ts`: `commit` chỉ ghi khóa có trong `patch`, nên bản app cũ không xóa khóa mới. Reader dựng lại object và bỏ trường lạ, nên **dữ liệu mới phải nằm ở khóa mới**.
- `storage.test.ts` so `getState()` với đúng 4 phần, nên không thêm phần vào `EnglishState`.
- `applyAnswer(progress | undefined, correct, mode, today)` không phụ thuộc `Word`, mẫu câu dùng lại được nguyên vẹn.
- `newTakenToday` và `overview` chỉ đếm id có trong danh sách từ, nên khóa riêng không ảnh hưởng số từ mỗi ngày.
- `useSpeech`: mọi lần gỡ component đều gọi `cancel()` cho cả máy, và không có `onend`. Phải viết lại phần lõi (mục 4.4).
- `EnglishHomePage`: `started` đúng khi `days.length > 0`. Khi `days` tính cả hội thoại, người chưa học từ nào có thể thấy "Xong phần hôm nay". Nền phải đổi điều kiện này.
- `globals.css`: khối reduced-motion rút thời lượng còn 0,01ms nhưng **không xóa `animation-delay`**, và không ảnh hưởng tới độ trễ do JS giữ.
- `LearnPage`: thẻ có `key={position}`, nên "Biết rồi" đổi từ mà không gắn lại thẻ.
- `BottomBar` là `fixed`. Trang có `PageBody padBottom` chỉ chừa 8rem, không đủ cho khu trả lời ba lựa chọn. Bài mới dùng khung riêng (mục 4.5).
- Unit test chạy ở môi trường `node`, không có testing-library. Logic phải tách khỏi hook mới test được.
- `e2e/english.spec.ts` bám vào:
  - các tên "Bắt đầu học", "Học thêm 5 từ mới", "Ôn lại từ đã học", `/Kho từ vựng/`, "Về trang chính";
  - chữ "1 ngày liền" xuất hiện đúng một lần trên màn hình;
  - nhóm "Lựa chọn" có đúng 4 nút trong bài từ vựng;
  - các tiêu đề "Học tiếng Anh", "Xong bài", "Xong phần hôm nay".
- `registry.ts` import `index.ts` và `routes.ts` ngay từ đầu, nên hai file này và mọi `paths.ts` không được import nội dung bài.
- Workbox đã precache mọi js và css, nên chunk mới chạy được khi mất mạng.

## 3. Luật chung

| | Mức nhớ của từ (`progress`) | Hạn mức mỗi ngày | Ghi ngày học (`days`) khi | Khóa mới |
|---|---|---|---|---|
| Hội thoại | không đụng | không có | đáp đúng lượt cuối | `talk` |
| Mẫu câu | không đụng | riêng: 5 câu mới | câu cuối của lượt được chấm đạt | `phrases` |
| Luyện nghe | không đụng | không có | chấm xong câu thứ 10 | `listen` |
| Phản xạ | không đụng | không có | xong câu thứ 10 và đã tự chọn ít nhất 5 câu | `quick` |

- "Ngày học" từ nay là ngày làm xong một bài bất kỳ. Mọi loại bài đều tính vào chuỗi ngày.
- **Ngày:** gọi `todayIsoDate()` tại lúc trả lời, không giữ từ lúc mở trang. Ghi ngày bằng `englishStore.recordDay`.
- **Bấm đúp:** nút đi tiếp, nút lật, nút tự chấm và lựa chọn của câu vừa hiện dùng `useTapGuard` (350ms). Mảnh ghép câu thì không, vì người ta bấm nhanh.
- **Giọng đọc:**
  - Mọi nút "Bắt đầu", "Đóng vai", "Chơi tiếp" gọi `unlock()` đồng bộ ngay trong hàm xử lý cú chạm.
  - Chỉ tự đọc khi `settings.autoSpeak` bật. Luôn có nút nghe lại khi máy đọc được.
  - Không luồng nào chỉ chờ sự kiện của trình duyệt: `useSpeech` có hết giờ dự phòng, và người học luôn có nút đi qua.
- **Thoát:** dùng `useGoBack` về trang cha. Rời trang thì dừng đọc và hủy mọi timer. Không lưu bài dở.
- **Id lạ:** trên URL thì hiện `EmptyState` kèm nút về danh sách. Trong dữ liệu máy thì giữ nguyên, bỏ qua khi dựng bài.
- **Số ngẫu nhiên:** một `seed` mỗi lượt, `seededRandom(seed + vị trí)` cho từng câu, để vẽ lại không xáo lựa chọn.
- Không dùng chữ "{n} ngày liền" ở ngoài hai chỗ đang có.
- **Trợ năng:**
  - Mọi chuỗi tiếng Anh có `lang="en"`.
  - Đúng, sai, lý do và câu mới của người kia được đọc qua vùng live.
  - Trả lời xong thì focus vào "Tiếp tục".
  - Đích bấm từ 40px, mảnh ghép và lựa chọn từ 44px.

## 4. Nền chung (một agent làm trước, rồi đóng băng)

### 4.1 File mới

```
content/types.ts   content/reply.ts (+ test)   content/check.ts (+ test)
content/situations/coffee.ts              bài mẫu, mục 6.2
content/situations/index.ts               \
content/situations/released.ts             > viết xong thì giao cho đội talk
content/situations/situations.test.ts     /
data/slice.ts (+ test)      data/talk.ts (+ test)
domain/tiles.ts (+ test)    domain/week.ts (+ test)    domain/speechRun.ts (+ test)
hooks/useSlice.ts   hooks/useTapGuard.ts   hooks/useReducedMotion.ts
components/LessonShell.tsx  ExitLink.tsx  ReplyOptions.tsx  ChatBubble.tsx
components/TileBuilder.tsx  ProgressRing.tsx  Celebration.tsx  WeekStrip.tsx  IconTile.tsx
motion.css
e2e/support/english.ts                    (ở gốc repo)
```

### 4.2 File cũ được sửa

- `hooks/useSpeech.ts`: vỏ mỏng quanh `speechRun.ts`. Mặc định giữ `en-US`, rate 0,9, pitch 1.
- `domain/voice.ts`: thêm `speechMs` (và test).
- `storage.ts`: chỉ thêm `export` cho `readProgress`.
- `components/ChoiceQuiz.tsx`: đúng thì `en-pop`, sai thì `en-shake`.
- `components/SpeakButton.tsx`: thêm `speaking?: boolean`, `label?: string` (mặc định "Nghe phát âm").
- `components/SessionSummary.tsx`: thêm `ProgressRing` và `Celebration`, **giữ nguyên mọi chữ**.
- `pages/LearnPage.tsx`: `key={`${position}-${word.id}`}`, lớp `en-card-in`, truyền `speaking`. Không đổi logic.
- `pages/EnglishHomePage.tsx`:
  - `WeekStrip` ở đầu trang, ngoài thẻ từ vựng, vì nó tính mọi loại bài.
  - Tiêu đề nhỏ "Hôm nay" đổi thành "Từ vựng hôm nay".
  - Bỏ `FloatingAction`. "Bắt đầu học" thành nút `soft` trọn bề ngang trong thẻ từ vựng, để không che các dòng giao tiếp và nhường màu nhấn cho hội thoại.
  - `started = Object.keys(progress).length > 0`.
- `docs/design/ui-spec.md`: phần chung ở mục 8.

### 4.3 Chữ ký: nội dung, dữ liệu, logic

```ts
// content/types.ts
export interface Line { en: string; vi: string }
export interface WrongReply { en: string; why: string }   // why: tiếng Việt, nói rõ sai ở đâu
export interface ReplySet { reply: Line; wrong: readonly [WrongReply, WrongReply] }

export interface Turn extends ReplySet {
  /** Bỏ trống chỉ ở lượt đầu, khi người học mở lời trước (hỏi đường). */
  partner?: Line
  /** Ý người học muốn nói, ví dụ 'cỡ nhỏ'. Luôn hiện, nhờ vậy chỉ một câu đáp hợp lý. */
  cue: string
}

export interface Phrase {
  /** '<situationId>/<slug>' hoặc 'core/<slug>'. Viết tay, không đổi, không xóa sau khi phát hành. */
  id: string
  en: string                    // 3 đến 10 từ
  vi: string                    // câu cần nói, bằng tiếng Việt
  cue: string                   // hoàn cảnh: 'Người ta nói nhanh quá'
  note?: string
  /** Cách nói khác, hiện ở mặt sau thẻ: "Nói thế này cũng được". */
  alt?: readonly string[]
  /** Thứ tự khác của đúng các từ trong en, cũng chấm đúng khi ghép. */
  orders?: readonly string[]
}

export type SituationIcon = 'handshake' | 'ear' | 'cloud' | 'coffee' | 'utensils' | 'bag'
  | 'map' | 'car' | 'bed' | 'briefcase' | 'phone' | 'health'
export type SituationGroup = 'meet' | 'food' | 'travel' | 'daily'

export interface Situation {
  id: string                    // kebab-case, không dấu chấm vì nằm trong URL
  group: SituationGroup
  title: string
  goal: string
  setting: string
  partnerName: string
  level: 1 | 2
  icon: SituationIcon
  hue: number                   // 18, 62, 112, 168, 215, 262, 305 hoặc 350
  turns: readonly Turn[]        // 5 hoặc 6
  closing?: Line
  phrases: readonly Phrase[]    // đúng 5
  tip: { title: string; explain: string; wrong: string; right: string }
}

// content/situations/index.ts
export const SITUATION_GROUPS: readonly { id: SituationGroup; title: string }[]
export const SITUATIONS: readonly Situation[]
export function findSituation(id: string): Situation | undefined
// content/situations/released.ts: chỉ được thêm
export const RELEASED_SITUATION_IDS: readonly string[]
export const RELEASED_SITUATION_PHRASE_IDS: readonly string[]

// content/reply.ts
export interface Choice { en: string; correct: boolean; why?: string }
export function choicesOf(set: ReplySet, rng: () => number): Choice[]   // 3 lựa chọn đã xáo

// content/check.ts: mảng rỗng là đạt
export function problemsOfEnglish(en: string, maxLength?: number): string[]   // mặc định 80
export function problemsOfVietnamese(vi: string): string[]
export function problemsOfReply(set: ReplySet, maxLength?: number): string[]
export function problemsOfPhrase(phrase: Phrase): string[]
/** Các cặp id trùng cả cue lẫn vi sau khi thường hóa. */
export function duplicatePrompts(phrases: readonly Phrase[]): [string, string][]
/** Id đã phát hành mà nay không còn. */
export function missingIds(released: readonly string[], current: readonly string[]): string[]
/** Tỉ lệ câu mà đáp án đúng dài hơn hẳn cả hai câu sai. */
export function longestAnswerRate(sets: readonly ReplySet[]): number

// domain/tiles.ts
export interface Tile { key: string; text: string }
export function wordsOf(en: string): string[]
export function tilesOf(en: string, extra: readonly string[], rng: () => number): Tile[]
export function endMark(en: string): '?' | '!' | '.'
export function normalizeSentence(text: string): string
export function isBuilt(picked: readonly Tile[], en: string, orders?: readonly string[]): boolean
export const HOMOPHONES: ReadonlySet<string>   // to, two, too, their, there, they're, your, you're, its, it's...

// domain/week.ts
export interface DayCell { date: string; label: string; studied: boolean; isToday: boolean; future: boolean }
export function weekOf(today: string, days: readonly string[]): DayCell[]   // T2 đến CN, tính bằng Date.UTC

// data/slice.ts
export interface Slice<T> {
  get(): T                                   // cùng tham chiếu khi không đổi
  update(change: (current: T) => T): void    // đọc lại bản trong máy trước khi sửa
  subscribe(listener: () => void): () => void
}
export interface SliceOptions {
  storage?: ModuleStorage
  eventTarget?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> | null
}
export function createSlice<T>(key: string, read: (raw: unknown) => T, options?: SliceOptions): Slice<T>
// hooks/useSlice.ts
export function useSlice<T>(slice: Slice<T>): T

// data/talk.ts (nằm ở nền vì cả talk lẫn phrases đều đọc)
export interface TalkResult { done: string; best: number; total: number }
export type TalkMap = Readonly<Record<string, TalkResult>>
export function readTalk(raw: unknown): TalkMap
export const talkSlice: Slice<TalkMap>
export function saveTalk(id: string, correct: number, total: number, today: string): void
```

Luật của `tiles.ts`:
- `wordsOf` tách theo khoảng trắng, bỏ `. , ! ? ; : " …`, **giữ dấu nháy đơn** (`I'll` khác `Ill`), đổi nháy cong thành thẳng.
- Từ đầu mỗi câu viết thường, trừ khi nằm trong `KEEP_CASE` nội bộ: I, I'm, I'll, I've, I'd, tên ngày và tháng, English, Vietnamese, Vietnam, Hanoi, và các tên Lan, Nam, Minh, Mai, Anna, Tom, Ben. Nội dung không mở đầu câu bằng tên riêng khác. Từ giữa câu giữ nguyên chữ hoa.
- Từ hai mảnh khác nhau trở lên thì không trả về đúng thứ tự câu. Xáo tối đa vài lần, vẫn trùng thì xoay vòng tới khi khác. Một mảnh, hoặc mọi mảnh giống nhau, thì trả nguyên.
- `key` duy nhất kể cả khi từ lặp. `isBuilt` so theo chữ, nên hai mảnh "the" đổi chỗ cho nhau vẫn đúng.
- `normalizeSentence`: thường hóa, gộp khoảng trắng, bỏ dấu câu như trên, giữ nháy đơn.

### 4.4 Chữ ký: giọng đọc

```ts
// domain/voice.ts
export function speechMs(text: string, rate: number): number     // 1500 + 90 * số ký tự / rate

// domain/speechRun.ts: thuần, không biết trình duyệt
export interface SpeechRequest { text: string; rate: number; pitch: number }
export interface SpeechPort { speak(request: SpeechRequest, done: () => void): void; cancel(): void }
export interface SpeechClock { set(run: () => void, ms: number): number; clear(id: number): void; soon(run: () => void): void }
/** end: đọc xong, máy báo lỗi, hoặc hết speechMs. */
export type SpeechOutcome = 'end' | 'stopped' | 'replaced'
export interface SpeechRunner {
  start(owner: object, request: SpeechRequest, onSettled: (outcome: SpeechOutcome) => void): void
  /** Chỉ dừng nếu lượt đang chạy là của owner. */
  stop(owner: object): void
}
export function createSpeechRunner(port: SpeechPort | null, clock: SpeechClock): SpeechRunner

// hooks/useSpeech.ts
export interface SpeakOptions { id?: string; rate?: number; pitch?: number; onEnd?: () => void }
export const SLOW_RATE = 0.65
export const PARTNER_PITCH = 0.85
export function useSpeech(): {
  supported: boolean
  speakingId: string | null                  // options.id, hoặc chính câu đang đọc
  speak: (text: string, options?: SpeakOptions) => void
  stop: () => void
  /** Gọi đồng bộ trong cú chạm đầu tiên: đọc một câu câm để iPhone cho đọc tự động về sau. */
  unlock: () => void
}
```

- Cả module có **một** `SpeechRunner`. Mỗi lượt đọc có một mã; `stop`, câu mới và gỡ component làm mã cũ hết hiệu lực **trước** khi gọi `cancel()`, nên sự kiện `error` do `cancel()` gây ra không lọt ra ngoài.
- `onSettled` chạy đúng một lần. `onEnd` chỉ chạy khi kết quả là `end`.
- Hết giờ thì kết thúc lượt nhưng không cắt tiếng đang đọc.
- Không có máy đọc: kết thúc bằng `end` ở microtask kế tiếp. Người dùng dừng trước đó thì không chạy `onEnd`.
- Gỡ component chỉ dừng lượt do chính nó bắt đầu.

### 4.5 Chữ ký: hook và component

```ts
// hooks/useTapGuard.ts
export function useTapGuard(changeKey: unknown): (event: MouseEvent) => boolean   // true: bỏ qua cú chạm
// hooks/useReducedMotion.ts
export function useReducedMotion(): boolean

// components: mọi kiểu props được export với tên <Component>Props
LessonShell(p: { title: string; backHref: string; done?: number; total?: number; subtitle?: string;
  /** Khu trả lời hoặc nút, ở chân màn hình. */
  footer?: ReactNode
  bodyRef?: Ref<HTMLDivElement>              // vùng cuộn, để cuộn tới bong bóng mới
  children: ReactNode })
ExitLink(p: { href: string; variant?: 'default' | 'outline'; className?: string; children: ReactNode })
ReplyOptions(p: { choices: readonly Choice[]; wrongPicked: readonly string[]; solved: boolean; onPick: (choice: Choice, event: MouseEvent) => void })
ChatBubble(p: { side: 'them' | 'you'; name?: string; line?: Line; typing?: boolean; showVi?: boolean;
  onToggleVi?: () => void; onSpeak?: () => void; speaking?: boolean })
TileBuilder(p: { tiles: readonly Tile[]; picked: readonly string[]; end: string; result: boolean | null; onChange: (keys: string[]) => void })
ProgressRing(p: { value: number; max: number; size: number; children?: ReactNode })     // vòng aria-hidden
Celebration(p: { active: boolean })                                                     // aria-hidden, tự gỡ sau 1,4 giây
WeekStrip(p: { week: readonly DayCell[] })
IconTile(p: { icon: LucideIcon; hue: number; size?: 'md' | 'lg' })                      // aria-hidden

// e2e/support/english.ts
export function watchProblems(page: Page): string[]
export async function seedEnglish(page: Page, data: Record<string, unknown>): Promise<void>
/** missing: gỡ hẳn speechSynthesis. silent: có máy đọc nhưng không bao giờ báo đọc xong. */
export async function fakeSpeech(page: Page, options?: { missing?: boolean; silent?: boolean }): Promise<{ spoken(): Promise<string[]> }>
```

- **`LessonShell`** là cột cao đúng `100dvh`: header, vùng nội dung tự cuộn (`min-h-0 flex-1 overflow-y-auto`), rồi khu chân **không** `fixed`.
  - Khu chân chừa vùng an toàn, cao tối đa 65dvh và tự cuộn khi chữ lớn.
  - Nội dung vì thế không bao giờ nằm dưới khu chân.
  - Dùng cho mọi màn bài học mới. Trang danh sách vẫn dùng `PageHeader` và `PageBody`.
- `LessonShell` và `ExitLink` dùng `useGoBack` như `PageHeader`. Các component còn lại chỉ nhận props.
- **`ReplyOptions`**: nhóm tên "Câu đáp". Câu sai đã bấm thì khóa (`aria-disabled`) và hiện `why` ngay dưới chính nó. Có vùng `role="status"` ẩn đọc "Đúng" hoặc "Chưa đúng" kèm lý do.
- **`ChatBubble`**: nút "Nghĩa" và nút loa cao từ 40px. Khung bọc các bong bóng (của đội talk) mang `role="log"`.
- **`TileBuilder`**: mảnh đã dùng để lại chỗ trống có khung, khay không dồn dưới ngón tay. Mảnh cao từ 44px, nhãn "Bỏ {từ}" khi nằm trong câu. Có vùng `role="status"` cho kết quả.
- **`WeekStrip`**: `role="img"`, `aria-label="Tuần này đã học {n} ngày"`.

### 4.6 Bảng chuyển động (`motion.css`, tiền tố `en-`)

E = `cubic-bezier(0.22, 1, 0.36, 1)`, khai ngay trong file. File được import từ component dùng nó.

| Lớp | Khi nào | Thời lượng | Đổi gì | Giảm chuyển động |
|---|---|---|---|---|
| `en-card-in` | Thẻ mới | 260ms E | translateX 16px về 0, opacity | hiện ngay |
| `en-rise` | Khối vào trang, so le `--i` × 40ms, tối đa 6 khối | 240ms E | translateY 8px, opacity | hiện ngay, không chờ |
| `en-bubble` | Bong bóng chat mới | 220ms E | translateY 10px, scale 0,96, gốc ở góc bong bóng | hiện ngay |
| `en-typing` | Ba chấm trước câu của người kia, chỉ ở bước Đáp lời | JS giữ 400ms, chạm để bỏ qua | opacity | không hiện ba chấm |
| `en-pop` | Chọn đúng | 280ms E | scale 1, 1.03, 1 | chỉ đổi màu và icon |
| `en-shake` | Chọn sai | 300ms | translateX ±6px | chỉ đổi màu và icon |
| `en-ripple` | Đang đọc | 900ms, lặp khi còn đọc | scale 1.45, opacity | ẩn |
| `en-tile` | Mảnh vào câu | 180ms E | scale 0,9 về 1 | hiện ngay |
| `en-flip` | Lật thẻ | 420ms | rotateY 180 | đổi mặt ngay |
| `en-ring` | Vòng kết quả | 700ms E | stroke-dashoffset | hiện sẵn |
| `en-bit` | Giấy vụn, 18 mảnh, một lần, khi đúng từ 80% | 900ms | transform, opacity | ẩn |
| `en-pulse` | Bài nên học tiếp | 1,4s, đúng 3 lần | scale, opacity của vòng ngoài | ẩn |

Luật:
- Chỉ transform và opacity, trừ `stroke-dashoffset` của vòng tròn.
- Chỉ dùng `fill-mode: backwards`, không dùng `forwards`.
- Mọi `animation-delay` đặt trong `@media (prefers-reduced-motion: no-preference)`.
- Trạng thái nghỉ của `en-ripple`, `en-pulse`, `en-bit` là trong suốt.
- Không logic nào chờ `animationend`. Đổi thẻ không quá 320ms, lật thẻ là ngoại lệ.
- Độ trễ do JS giữ phải hỏi `useReducedMotion()`.

## 5. Bốn tính năng

### 5.0 Trang chính sau cả bốn bản

```
┌───────────────────────────┐
│ ←  Học tiếng Anh        ⚙ │
│ T2 T3 T4 T5 T6 T7 CN      │
│ ●  ●  ○  ◎  ·  ·  ·       │
│ Giao tiếp     Tất cả bài  │
│ ┌───────────────────────┐ │
│ │ (hình)  Hội thoại     │ │
│ │ 3/12 bài              │ │
│ │ Tiếp theo: Gọi đồ uống│ │
│ │ [▷      Vào bài     ] │ │  ← nút màu nhấn duy nhất
│ └───────────────────────┘ │
│ ┌ Mẫu câu    4 câu cần ôn›│ │  bản 2
│ │ Luyện nghe             ›│ │  bản 3
│ └ Phản xạ                ›│ │  bản 4
│ ┌ Từ vựng hôm nay ──────┐ │
│ │ 4 từ cần ôn  5 từ mới │ │
│ │ [    Bắt đầu học    ] │ │  ← soft
│ └───────────────────────┘ │
│ Tiến độ … Kho từ …        │
└───────────────────────────┘
```

Giao tiếp đứng đầu vì đó là thứ chủ app muốn học. Mỗi dòng có phụ đề nói rõ sẽ làm gì.

### 5.1 Hội thoại (`features/talk/`)

```
/english/talk                         Đáp lời
┌───────────────────────────┐        ┌───────────────────────────┐
│ ←  Hội thoại         3/12 │        │ ✕  Gọi đồ uống       2/6  │
│ Bắt chuyện                │        │ ▰▰▰▱▱▱▱▱▱▱                │
│  (✓)  Làm quen            │        │ Nhân viên                 │
│   ┊                       │        │ ( Hi there! What can I  ) │
│  (✓)  Khi chưa nghe kịp   │        │ ( get for you?          ) │
│   ┊                       │        │   ( Can I have an iced  ) │
│  (◎)  Chuyện cuối tuần    │        │   ( coffee, please?     ) │
│       Nên học tiếp        │        │ ( What size…?     (loa) ) │
│ Ăn uống, mua sắm          │        ├─ khu trả lời ─────────────┤
│  ( )  Gọi đồ uống         │        │ Bạn muốn: cỡ nhỏ          │
│   ...                     │        │ [ Yes, I would.         ] │
│                           │        │   Người ta hỏi cỡ nào …   │
│                           │        │ [ A small one, please.  ] │
│                           │        │ [ Just a little, please.] │
└───────────────────────────┘        └───────────────────────────┘
Tổng kết                              Đóng vai
┌───────────────────────────┐        ┌───────────────────────────┐
│        ( vòng 5/6 )       │        │ ( Anything else?  (loa) ) │
│       Xong hội thoại      │        ├───────────────────────────┤
│ Đáp đúng ngay 5/6 lượt    │        │ Đến lượt bạn, nói to:     │
│ Câu đáng nhớ              │        │ "Không, vậy thôi, cảm ơn."│
│  Can I have …       (loa) │        │ [        Hiện câu       ] │
│ Mẹo: Hay nói / Nên nói    │        │ [ Bỏ qua đóng vai       ] │
├───────────────────────────┤        └───────────────────────────┘
│ [Về danh sách][ Đóng vai ]│
└───────────────────────────┘
```

**Luồng một bài**
1. **Mở đầu:** minh họa (`IconTile` lớn và hai bong bóng SVG), bối cảnh, mục tiêu, nút "Bắt đầu" (gọi `unlock()`).
2. **Đáp lời:** khung chat cuộn riêng ở trên, khu trả lời ở chân.
   - "Bạn muốn: {cue}" và 3 lựa chọn hiện ngay từ đầu lượt, không chờ ba chấm. Chạm khung chat hoặc chọn câu đáp thì câu của người kia hiện ngay.
   - Câu của người kia hiện ra thì tự đọc, giọng `PARTNER_PITCH`.
   - Đúng: câu đáp vào khung chat và được đọc lên. "Tiếp tục" thay chỗ các lựa chọn và nhận focus.
   - Sai: rung, hiện lý do ngay dưới câu đó, chọn lại. Chỉ lần chọn đầu của mỗi lượt tính điểm.
   - Bong bóng có nút "Nghĩa", mặc định ẩn nghĩa.
   - Sau lượt cuối, `closing` (nếu có) hiện trong khung chat rồi mới "Tiếp tục" sang tổng kết.
3. **Tổng kết:** vòng kết quả, 5 mẫu câu kèm ghi chú và nút nghe, một mẹo cho người Việt. Nút màu nhấn là "Đóng vai", nút "Về danh sách" là outline.
4. **Đóng vai (tùy chọn):** chạy lại đoạn đó, không có ba chấm.
   - Lượt của bạn hiện **nguyên câu tiếng Việt** (`reply.vi`). Nói to, bấm "Hiện câu", nghe, rồi "Tiếp tục".
   - "Bỏ qua đóng vai" thoát cả bước này, về tổng kết.
   - Không chấm. Giao diện ghi rõ "App không ghi âm, bạn tự so với câu mẫu."
   - Xong thì về tổng kết. Lúc này "Về danh sách" là nút màu nhấn, "Đóng vai lại" là outline.

**Luật**
- Lưu `saveTalk` và `recordDay` ngay khi đáp đúng lượt cuối. Thoát sau đó vẫn tính.
- `best` giữ số cao nhất, `done` là ngày gần nhất, `total` là số lượt hiện tại. Hiển thị thì `best` không vượt `total`.
- Không khóa bài. "Nên học tiếp" là bài đầu tiên chưa xong theo thứ tự. Xong hết thì không gắn nhãn.
- Lượt đầu không có `partner`: hiện "Bạn mở lời trước".
- Bong bóng mới được cuộn vào tầm nhìn trong vùng cuộn của `LessonShell`. Giảm chuyển động thì cuộn tức thì.
- Mỗi màn tối đa một nút màu nhấn. Lúc đang chọn câu đáp thì không có nút nào.

**Logic thuần:** `features/talk/domain/talk.ts`

```ts
export interface TalkState { turn: number; wrongPicked: readonly string[]; solved: boolean; firstTry: readonly boolean[] }
export function startTalk(): TalkState
export function pick(state: TalkState, choice: Choice): TalkState   // đã solved, hoặc bấm lại câu sai: trả nguyên state
export function nextTurn(state: TalkState): TalkState               // chỉ khi solved
export function score(state: TalkState): { correct: number; total: number }
export function nextSituation(all: readonly Situation[], done: TalkMap): Situation | null
```

**Trang chính:** `TalkHomeCard` gồm cả `Section` "Giao tiếp" với liên kết "Tất cả bài" và phần thẻ.
- Còn bài: "{n}/{tổng} bài", "Tiếp theo: {tên}", nút màu nhấn "Vào bài" mở thẳng bài đó.
- Xong hết: "Bạn đã xong {tổng} bài", nút "Luyện lại hội thoại" mở danh sách.
- Nhận `children` để các bản sau đặt `ListGroup` ngay dưới thẻ.

### 5.2 Mẫu câu (`features/phrases/`)

```
/english/phrases                      Ghép câu (mức 1, 2)          Nói rồi lật (mức 3 trở lên)
┌───────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────────────┐
│ ←  Mẫu câu                │ │ ✕  Mẫu câu          3/9   │ │ ✕  Mẫu câu          7/9   │
│ ┌ Hôm nay ──────────────┐ │ │ Người ta nói nhanh quá    │ │ ╭───────────────────────╮ │
│ │ 4 câu cần ôn, 5 câu mới│ │ │ Bạn nói lại được không?   │ │ │ Đang nghĩ câu trả lời │ │
│ │ [   Ôn mẫu câu      ] │ │ │ [could][you][say] ____ ?  │ │ │ Để mình nghĩ một chút │ │
│ └───────────────────────┘ │ │ (that) (again) (    )     │ │ │ Nói to rồi lật thẻ    │ │
│ Câu cứu cánh        4/40 ›│ │                           │ │ ╰───────────────────────╯ │
│ Gọi đồ uống         2/5  ›│ ├───────────────────────────┤ ├───────────────────────────┤
│ ...                       │ │ [Chưa nhớ]  [  Kiểm tra ] │ │ [        Lật thẻ        ] │
└───────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘
                                             sau khi lật:    [Chưa nói được] [ Nói được ]
```

**Nguồn câu:** `phrases` của mọi tình huống (60 câu) và gói riêng `features/phrases/content/core.ts` (40 câu cứu cánh): câu giờ, nhờ nhắc lại, đồng ý, không đồng ý nhẹ nhàng, xin phép, cảm ơn, từ chối, kết thúc chuyện.

**Một lượt ôn**
1. Câu đến hạn, tối đa 15, trễ nhất trước.
2. Thẻ giới thiệu câu mới: câu, nghĩa, ghi chú, tự đọc.
3. Hỏi lại các câu mới đó.

Thứ tự lấy câu mới: câu của bài hội thoại đã xong (đọc `talkSlice`), rồi gói cứu cánh, rồi phần còn lại. Mỗi ngày 5 câu mới, đếm theo `since === today` trong khóa `phrases`.

**Hỏi kiểu gì**

| Mức | Cách hỏi | Ai chấm |
|---|---|---|
| Câu mới, 1, 2 | Ghép câu từ các mảnh | Máy |
| 3 trở lên | Nói to, lật thẻ, tự chấm | Người học |

- Cả hai kiểu đều hiện `cue` (nhỏ, hoàn cảnh) **và** `vi` (lớn, câu cần nói). Chỉ hiện hoàn cảnh thì nhiều câu đều hợp.
- Mọi câu có 3 đến 10 từ, nên không có ngoại lệ: câu chỉ tới phần tự chấm sau khi đã ghép đúng hai lần.
- Mặt sau thẻ: câu, nút nghe, ghi chú, và "Nói thế này cũng được" nếu có `alt`. Nói đúng ý bằng một câu `alt` thì chọn "Nói được".
- "Chưa nhớ" ở câu ghép: hiện câu đúng, tính là chưa đạt.

**Vì sao lật thẻ quay lại:** bản 1 loại tự chấm vì từ đơn thì máy chấm được. Nguyên câu nói ra miệng thì máy không chấm được khi không có micro. Đây là quyết định trái với bản 1, nên ghi vào tài liệu.

**Lịch**
- Dùng `applyAnswer` và `INTERVAL_DAYS` có sẵn, lưu vào khóa `phrases`. Không ghi `progress`.
- Chỉ lần chấm đầu của mỗi câu tính vào lịch và lưu ngay. Chưa đạt thì hỏi lại ở cuối lượt.
- `/english/phrases/review?mode=` dùng lại `Mode` và `parseMode`: `today`, `more` (thêm 5 câu mới), `practice` (10 câu đã học, không nâng mức).
- Xong phần hôm nay: "Học thêm 5 câu" (soft) nếu còn câu mới, "Luyện lại" (outline) nếu đã học câu nào.

**Trường hợp biên**
- "Lật thẻ" và hai nút tự chấm nằm cùng chỗ, bắt buộc qua `useTapGuard`.
- Mặt khuất của thẻ có `inert` và `aria-hidden`. Không đặt `overflow: hidden` lên phần tử `preserve-3d` vì Safari vẽ sai.
- Vào `/review` khi không còn gì: `EmptyState` "Xong mẫu câu hôm nay".
- Bấm một nhóm ở danh sách mở `ResponsiveDialog` liệt kê câu, nghĩa và nút nghe.

**Logic thuần:** `domain/phraseSession.ts` (dựng hàng, trả lời, tổng kết), `domain/phraseToday.ts` (đến hạn, câu mới, hạn mức). `data/phrases.ts`: `createSlice('phrases', readProgress)`.

**Trang chính:** `PhrasesHomeRow`, phụ đề "{n} câu cần ôn" hoặc "Ghép câu, rồi tự nói. 5 câu mới mỗi ngày".

### 5.3 Luyện nghe (`features/listen/`)

```
Bắt đầu                        Nghe câu nào?                  Nghe rồi ghép
┌──────────────────────┐ ┌──────────────────────┐ ┌──────────────────────┐
│ ✕  Luyện nghe        │ │ ✕  Luyện nghe  3/10  │ │ ✕  Luyện nghe  4/10  │
│  10 câu, khoảng      │ │      ((( loa )))     │ │      ((( loa )))     │
│  3 phút. Bật tiếng   │ │       Nghe chậm      │ │       Nghe chậm      │
│  hoặc đeo tai nghe.  │ │ [ I can do it.     ] │ │ [for][here] ______ ? │
│  [ Nghe thử ]        │ │ [ I can't do it.   ] │ │ (or) (to) (go) (gone)│
├──────────────────────┤ │                      │ ├──────────────────────┤
│ [     Bắt đầu      ] │ │ Chịu, xem đáp án     │ │ [Chịu…] [ Kiểm tra ] │
└──────────────────────┘ └──────────────────────┘ └──────────────────────┘
```

**Một lượt 10 câu**, xen kẽ hai loại:
- **Dễ nghe nhầm** (5 câu): hai câu gần giống nhau, app đọc ngẫu nhiên một trong hai. Nguồn: 40 cặp soạn tay.
- **Nghe rồi ghép** (5 câu): ghép lại câu đã nghe, thêm 2 mảnh gây nhiễu. Nguồn: câu 4 đến 9 từ trong `SITUATIONS`. Âm thanh quyết định thứ tự, nên không có hai đáp án.

**Luật**
- Nghe lại không giới hạn. Tốc độ thường 0,9, chậm 0,65.
- **"Chịu, xem đáp án"** có ở cả hai loại câu. Tính là chưa nghe ra, nhưng vẫn hiện đủ phần giải thích rồi chờ "Tiếp tục".
- Phần giải thích sau khi chấm: loại 1 có nghĩa hai câu, chỗ khác nhau và hai nút nghe để so; loại 2 có câu đúng, nghĩa và nút nghe.
- Mỗi câu chấm một lần, không hỏi lại trong lượt. Câu sai vào `missed` và được ưu tiên ở lượt sau (tối đa 4 câu một lượt). Đúng thì ra khỏi `missed`.
- Mảnh gây nhiễu lấy từ câu khác. Không lấy từ trong `HOMOPHONES`, không trùng mảnh có sẵn.
- `autoSpeak` tắt: không tự đọc, người học bấm nút loa lớn.
- Máy không có `speechSynthesis`: ẩn dòng ở trang chính; vào thẳng URL thì `EmptyState` "Máy này không đọc được tiếng Anh". Máy có mà câm thì nút "Nghe thử" và "Chịu, xem đáp án" là đường ra.
- Kết quả: vòng, các câu cần nghe lại kèm nút nghe, "Nghe tiếp" (màu nhấn), "Về trang chính" (outline).

**Dữ liệu:** `listen: { missed: string[] }`, tối đa 60 id, mới nhất giữ lại. Id là `pair/<slug>` hoặc `<situationId>/<số lượt>/<them|you>`.

**Cặp mẫu**

| Câu A | Câu B | Chỗ khác nhau |
|---|---|---|
| I can't hear you. | I can hear you. | can't đọc rõ âm a, can lướt nhẹ |
| He works here. | He worked here. | âm cuối s và t |
| It's fifteen dollars. | It's fifty dollars. | trọng âm rơi vào teen hoặc fif |
| I want to go. | I won't go. | want to và won't |

**Trang chính:** `ListenHomeRow`, phụ đề "Nghe rồi chọn hoặc ghép lại câu".

### 5.4 Phản xạ (`features/quick/`)

```
Bắt đầu                  Đang nghe                Đang đáp                 Kết quả
┌────────────────────┐ ┌────────────────────┐ ┌────────────────────┐ ┌────────────────────┐
│ ✕  Phản xạ         │ │ ✕  Phản xạ   4/10  │ │ ✕  Phản xạ   4/10  │ │ ✕  Phản xạ         │
│ Nghe một câu, đáp  │ │                    │ │ ▰▰▰▰▰▰▱▱▱  6 giây  │ │    ( vòng 8/10 )   │
│ ngay như ngoài đời.│ │    ((( loa )))     │ │ ( Want to grab   ) │ │     Xong lượt      │
│ Tính giờ      [on] │ │                    │ │ ( lunch?   (loa) ) │ │ Kỷ lục 8/10        │
│ Kỷ lục 8/10        │ │                    │ ├────────────────────┤ │ Câu cần xem lại …  │
│                    │ ├────────────────────┤ │ Bạn đang bận       │ ├────────────────────┤
├────────────────────┤ │ Bạn đang bận       │ │ [ ...            ] │ │[Về trang chính]    │
│ [    Bắt đầu     ] │ │ [    Hiện chữ    ] │ │ [ ...            ] │ │[    Chơi tiếp    ] │
└────────────────────┘ └────────────────────┘ │ [ ...            ] │ └────────────────────┘
                                              └────────────────────┘
```

**Luật**
- 10 câu một lượt, từ 60 câu soạn tay. Ưu tiên tối đa 4 câu sai lần trước.
- `cue` hiện ngay từ đầu nếu có. Đang đọc thì chỉ có sóng âm, `cue` và nút "Hiện chữ" (outline).
- Đọc xong, hoặc bấm "Hiện chữ", thì hiện câu vừa nghe và 3 lựa chọn. **Lúc đó mới bắt đầu tính 10 giây.**
- `autoSpeak` tắt hoặc máy không có giọng: hiện chữ ngay và tính giờ ngay.
- Nghe lại thì đồng hồ dừng tới khi đọc xong.
- Mỗi câu một lần chọn. Sai hoặc hết giờ thì hiện câu đáp và lý do. Người học bấm "Tiếp tục", không tự nhảy.
- Đúng liên tiếp từ 3 câu: nhãn "Liên tiếp 3" nảy nhẹ.
- Không trừ điểm. Không thưởng tốc độ, vì như vậy là khuyến khích đoán bừa. Tắt tính giờ được và app nhớ lựa chọn đó.

**Đồng hồ:** `domain/countdown.ts` thuần, nhận mốc `performance.now()` từ ngoài.
- App bị ẩn thì dừng, hiện lại thì chạy tiếp phần còn lại.
- Hết giờ và cú chạm đến cùng lúc chỉ tính một kết quả, cái đến trước.
- Vạch giờ và số giây `aria-hidden` để không bị đọc liên tục. Màn bắt đầu nói bằng chữ là có 10 giây.

**Dữ liệu:** `quick: { timer: boolean; best: number; missed: string[] }`, mặc định `{ timer: true, best: 0, missed: [] }`. `best` là 0 đến 10. `missed` tối đa 60 id.

**Nội dung:** `features/quick/content.ts`, `QuickPrompt extends ReplySet { id: string; heard: Line; cue?: string }`. 10 nhóm, mỗi nhóm 6 câu: chào hỏi, cảm ơn, xin lỗi, mời rủ, đề nghị giúp, nhờ vả, tin vui, tin buồn, công việc, điện thoại. Câu đáp và câu sai **tối đa 45 ký tự**, câu nghe tối đa 60.

**Trang chính:** `QuickHomeRow`, phụ đề "Nghe một câu, đáp trong 10 giây" hoặc "Kỷ lục {n}/10".

## 6. Nội dung

### 6.1 Khối lượng

| Gói | Số lượng | Ai soạn |
|---|---|---|
| 12 tình huống | 60 đến 72 lượt đáp, 60 mẫu câu, 12 mẹo | talk (nền soạn bài `coffee`) |
| Câu cứu cánh | 40 | phrases |
| Cặp dễ nghe nhầm | 40 | listen |
| Câu phản xạ | 60 | quick |

| Nhóm | Bài (id), theo đúng thứ tự học |
|---|---|
| Bắt chuyện (`meet`) | Làm quen (`meeting`), Khi chưa nghe kịp (`repeat`), Chuyện cuối tuần (`weekend`) |
| Ăn uống, mua sắm (`food`) | Gọi đồ uống (`coffee`), Ở nhà hàng (`restaurant`), Mua quần áo (`clothes`) |
| Đi lại (`travel`) | Hỏi đường (`directions`), Đi xe công nghệ (`ride`), Nhận phòng khách sạn (`hotel`) |
| Công việc, việc cần (`daily`) | Nhờ đồng nghiệp giúp (`work-help`), Gọi điện hẹn lịch (`phone`), Ở nhà thuốc (`pharmacy`) |

### 6.2 Bài mẫu `coffee` (chuẩn chất lượng cho các bài khác)

Bối cảnh: "Bạn đứng ở quầy một quán cà phê, muốn mua mang đi." Người kia: "Nhân viên". Mức 1.

| Người kia | Bạn muốn | Đáp đúng | Sai 1 (lý do) | Sai 2 (lý do) |
|---|---|---|---|---|
| Hi there! What can I get for you? | gọi một ly cà phê đá | Can I have an iced coffee, please? | Can you have an iced coffee, please? (Hỏi nhân viên có uống được không, không phải gọi món cho mình.) | I like iced coffee very much. (Đây là khen, chưa gọi món.) |
| Sure. What size would you like? | cỡ nhỏ | A small one, please. | Just a little, please. (A little là "một chút", không phải cỡ ly.) | Yes, I would. (Người ta hỏi cỡ nào, không hỏi có hay không.) |
| For here or to go? | mang đi | To go, please. | For here, please. (Câu này là uống tại quán.) | I'm going now. (Câu này là "mình đi đây".) |
| Would you like sugar? | ít đường thôi | Just a little, please. | No sugar, thanks. (Câu này là không lấy đường.) | A small one, please. (Small nói cỡ ly, không nói lượng đường.) |
| Anything else? | vậy thôi, cảm ơn | No, that's it, thanks. | Me too, thanks. (Me too là "mình cũng vậy", không trả lời câu hỏi còn gọi gì nữa không.) | You're welcome. (Câu này để đáp lời cảm ơn.) |
| That's three fifty, please. | hỏi trả thẻ được không | Can I pay by card? | Can I have your card? (Câu này xin thẻ của nhân viên.) | How much is the card? (Câu này hỏi giá tấm thẻ.) |

Kết: "Of course. Here's your coffee. Enjoy!"

Mẹo: "Đừng quên a và an". Đồ đếm được, một cái thì có a hoặc an đứng trước. Hay nói: "Can I have sandwich?" Nên nói: "Can I have a sandwich?"

### 6.3 Luật soạn

- Câu người bản ngữ nói thật, dùng dạng rút gọn (I'm, that's). Tối đa 80 ký tự.
- Số viết bằng chữ. Tránh từ có hai cách đọc (read, live) trong câu nghe.
- Câu sai phải sai vì lý do gọi tên được: sai ý, lạc đề, sai ngữ pháp. **Không** dùng câu chỉ "kém lịch sự hơn" hay "hơi lạ".
- Ít nhất một trong hai câu sai phải đúng ngữ pháp, để người học không loại bằng mắt.
- Câu trong "Hay nói" của mẹo phải sai thật, không phải câu đúng nhưng kém khéo.
- Tiếng Việt xưng "mình" và "bạn", ngắn, không dịch từng chữ, không emoji.

### 6.4 Kiểm nội dung

**Test bắt buộc**
- Id duy nhất, đúng dạng, đúng tiền tố. Không id đã phát hành nào biến mất: gói tình huống dùng `content/situations/released.ts`, mỗi gói còn lại giữ `released.ts` trong thư mục của mình.
- Ba lựa chọn khác nhau sau `normalizeSentence`. Mọi `vi`, `why`, `cue` có chữ.
- Không có chữ Việt trong trường `en`, không emoji, nháy thẳng, không chữ số.
- `longestAnswerRate` không quá 0,5 cho mỗi gói tình huống và phản xạ.
- Mỗi bài 5 hoặc 6 lượt; chỉ lượt đầu được thiếu `partner`; đúng 5 mẫu câu.
- Mẫu câu 3 đến 10 từ; `orders` dùng đúng các từ của `en`; cặp `cue` và `vi` không trùng trên toàn bộ 100 câu.
- Test ở nền không khẳng định số bài. Đội talk thêm phép kiểm đủ 12 bài.

**Soát chéo, vì test không bắt được câu gượng:** một agent khác nhận câu của người kia, `cue` và ba lựa chọn đã xáo, không có đáp án, rồi chọn. Câu nào chọn khác, hoặc thấy hai câu đều được, thì viết lại. Vẫn chưa có người bản ngữ soát; ghi rõ trong tài liệu.

## 7. Dữ liệu trên máy

| Khóa | Dạng | Từ bản |
|---|---|---|
| `progress`, `words`, `settings`, `days` | giữ nguyên | đang có |
| `talk` | `{ [situationId]: { done, best, total } }` | 1 |
| `phrases` | `{ [phraseId]: LearningProgress }` | 2 |
| `listen` | `{ missed: string[] }` | 3 |
| `quick` | `{ timer, best, missed }` | 4 |

- Mỗi reader bỏ phần hỏng, giữ phần lành, không ném lỗi.
- Trình duyệt chặn lưu thì dùng bản trong bộ nhớ, như `storage.ts`.
- Test bắt buộc ở nền: nạp dữ liệu 4 khóa của bản hiện tại, ghi vào slice, 4 khóa cũ còn nguyên từng ký tự.

## 8. Bổ sung `docs/design/ui-spec.md` (mục 8.11, chỉ cho module này)

Agent nền soạn, ship cùng bản 1:
- Chuyển động phản hồi và ăn mừng tới 900ms theo bảng 4.6. Đổi thẻ không quá 320ms, lật thẻ 420ms.
- Nét vòng tiến độ, vòng nhịp và viền bong bóng đang đọc được dùng màu nhấn. Không tô khối lớn bằng màu nhấn. Vẫn tối đa mỗi màn một nút màu nhấn.
- Bong bóng người kia nền `bg-card` viền mảnh, của bạn nền `primary-soft`.
- Icon tình huống dùng `avatar-tone` với góc màu có sẵn.
- Minh họa là SVG trong code, dùng biến màu của theme, `aria-hidden`.
- Màn bài học mới dùng `LessonShell`: vùng nội dung tự cuộn, khu trả lời ở chân cao tối đa 65dvh.
- Trang chính theo thứ tự: dải tuần, "Giao tiếp", "Từ vựng hôm nay", "Tiến độ", "Kho từ". Không còn nút nổi; nút màu nhấn là nút hội thoại. Sửa cả wireframe và câu mô tả cũ về nút nổi.

Mỗi tính năng thêm wireframe và mô tả của mình khi ship.

## 9. Chia việc và sở hữu file

| Ai | Được sửa |
|---|---|
| Nền | Mục 4.1 và 4.2 |
| Đội talk | `features/talk/**`, `content/situations/**`, `e2e/english-talk.spec.ts`, `docs/english/talk.md` |
| Đội phrases | `features/phrases/**`, `e2e/english-phrases.spec.ts`, `docs/english/phrases.md` |
| Đội listen | `features/listen/**`, `e2e/english-listen.spec.ts`, `docs/english/listen.md` |
| Đội quick | `features/quick/**`, `e2e/english-quick.spec.ts`, `docs/english/quick.md` |
| Điều phối | `routes.ts`, `index.ts`, `pages/EnglishHomePage.tsx`, `docs/english.md`, `docs/design/ui-spec.md`, `AGENTS.md`, `scripts/design/capture.mjs`; sửa lỗi của nền sau khi đóng băng |

**Cấm với cả bốn đội:** mọi file của nền và điều phối, `domain/bank.ts`, `storage.ts`, `paths.ts`, `e2e/english.spec.ts`, `src/shared/**`, `src/styles/**`, module khác, `package.json`, `vercel.json`, `vite.config.ts`. Cần đổi nền thì báo điều phối, không tự sửa và không chép ra bản riêng.

**Mỗi đội giao ra đúng dạng này**

```ts
// features/<x>/routes.ts: chỉ RouteObject và lazy(), không import nội dung
export const talkRoutes: RouteObject[]          // phrasesRoutes, listenRoutes, quickRoutes
// features/<x>/paths.ts
export const talkPaths = { list: () => '/english/talk', lesson: (id: string) => `/english/talk/${id}` } as const
// phrasesPaths { list, review(mode) }, listenPaths { play }, quickPaths { play }
// features/<x>/HomeEntry.tsx: tự đọc slice của mình
export function TalkHomeCard(props: { children?: ReactNode }): ReactNode   // cả Section "Giao tiếp"
export function PhrasesHomeRow(): ReactNode     // ListenHomeRow, QuickHomeRow: mỗi cái một ListRow, hoặc null
```

- Không import chéo giữa các thư mục `features/`. Phần dùng chung chỉ có `content/`, `data/talk.ts` và nền.
- Các đội dùng chung một thư mục làm việc. Đội không commit, không build, không chạy e2e (`dist-e2e` và cổng 4173 dùng chung).
- Mỗi đội chạy: oxlint và vitest trên file của mình; `tsc -p tsconfig.app.json --noEmit --incremental false` và tương tự với `tsconfig.e2e.json`, chỉ sửa lỗi trong file của mình.
- Đội phrases và listen làm với bài `coffee` trước. Test của họ không giả định số bài hay tên bài khác.

**Bước ghép của mỗi bản** (điều phối làm, ngay trước khi ship)
1. `routes.ts`: thêm import và `...xRoutes`.
2. `EnglishHomePage.tsx`:
   - Bản 1: `<TalkHomeCard />` sau `WeekStrip`.
   - Bản 2: `<ListGroup>` với `PhrasesHomeRow` làm children của `TalkHomeCard`.
   - Bản 3 và 4: thêm một dòng vào `ListGroup` đó.
3. `docs/english.md`: link tới tài liệu của tính năng, dòng mới trong bảng khóa, giới hạn, việc phải thử trên điện thoại.
4. `ui-spec.md`: wireframe của tính năng. `capture.mjs`: ảnh của trang mới.
5. Riêng bản 1: `description` trong `index.ts` thành "Luyện hội thoại và ôn từ mỗi ngày."; luật id nội dung và khóa mới vào `AGENTS.md`.

## 10. Tiêu chí nghiệm thu

**Unit**
- Nền:
  - `tilesOf`: không trả thứ tự đúng, giữ I và I'm, từ lặp, một mảnh, mọi mảnh giống nhau.
  - `isBuilt` nhận `orders`; `I'll` khác `Ill`.
  - `speechRun`: đọc xong, lỗi, hết giờ, bị thay, bị dừng, dừng bởi chủ khác, không có máy đọc. Mỗi trường hợp `onSettled` chạy đúng một lần.
  - `weekOf` đúng khi qua tháng, qua năm và ở Chủ nhật.
  - `createSlice`: ghi từ tab khác, dữ liệu hỏng, lưu bị chặn, 4 khóa cũ còn nguyên.
- talk: bấm lại câu sai không đổi điểm; lần chọn đầu quyết định điểm; `nextSituation`.
- phrases: hạn mức 5 câu mới; thứ tự ưu tiên; chỉ lần chấm đầu đổi lịch; `practice` không nâng mức; mức 1 và 2 luôn là ghép câu.
- listen: đủ 5 và 5; không nhiễu đồng âm; `missed` thêm và bớt đúng; `missed` chứa id lạ vẫn chạy.
- quick: đồng hồ dừng khi ẩn và khi nghe lại; hết giờ và chạm cùng lúc chỉ một kết quả; ưu tiên câu sai.

**E2E mỗi tính năng** (điện thoại và máy tính, có `fakeSpeech`)
- Đi từ trang chính vào, làm trọn một lượt, tải lại trang vẫn còn kết quả, ngày học được ghi.
- Chọn sai rồi làm tiếp; bấm đúp nút đi tiếp chỉ qua một bước; Back không mở lại lượt vừa xong.
- Máy không có giọng đọc, và máy có mà không báo đọc xong, đều đi hết được lượt (listen khi không có giọng: dòng bị ẩn, URL hiện lời giải thích).
- Không lỗi trang, không vi phạm CSP. Chạy một lượt với `reducedMotion: 'reduce'`.
- talk: thoát sau lượt đáp cuối vẫn tính; id lạ hiện trang trống có đường về; giảm chuyển động thì không có ba chấm; ở 390×844 cả ba lựa chọn nằm trong màn hình ở lượt 6.
- listen: "Chịu, xem đáp án" ở cả hai loại câu hiện giải thích và chờ "Tiếp tục".
- quick: dùng `page.clock` để thử hết giờ; "Hiện chữ" mở lựa chọn ngay.
- `e2e/english.spec.ts` **không sửa** và vẫn xanh ở cả bốn bản.

**Xem bằng mắt mỗi bản:** ảnh sáng, tối, 390px và 1280px. Không gì bị che, chữ không tràn, mỗi màn tối đa một nút màu nhấn.

## 11. Ship

1. Nền xong thì chạy `check`, `build`, `e2e/english.spec.ts`, commit riêng trên nhánh, **chưa deploy**, rồi mới mở bốn đội.
2. Mỗi bản: ghép (mục 9), `git add` đúng từng đường dẫn. Không dùng `-A`, vì `.claude/` và file của đội khác đang nằm trong thư mục.
3. Kiểm **đúng thứ đã commit** trong một worktree sạch.
   - Tạo `.env.e2e.local` ở đó (đã gitignore; hiện máy không có file này) với `VITE_SUPABASE_URL=http://127.0.0.1:54321` và một publishable key giả.
   - Chạy `check`, `build`, rồi e2e: các `e2e/english*.spec.ts` đã ship, `e2e/routes.spec.ts`, `e2e/pwa.spec.ts`, `e2e/stale-chunk.spec.ts`. Ghi đủ tên file, không lọc bằng chữ.
   - Một thời điểm chỉ một agent build hoặc chạy e2e.
   - Nếu nối `node_modules` bằng junction thì gỡ junction trước khi xóa worktree.
4. Spec của đội chạy thật lần đầu ở bước này, nên dành sẵn một vòng sửa cho mỗi bản.
5. Fetch, rebase lên `origin/main` (worktree Quán ăn có thể đã đẩy thêm), kiểm lại nếu có thay đổi, rồi đẩy lên `main`. Chủ app đã yêu cầu commit và deploy sau mỗi tính năng.
6. Không dùng `npm run deploy`: lệnh đó tải thư mục đang làm dở lên.
7. Mở production và kiểm route mới. Hỏng thì `git revert` rồi đẩy lại. Khóa dữ liệu mới nằm yên trên máy, không hại gì.

Máy này không có Docker nên `group` và `settle` không chạy được. AGENTS.md yêu cầu e2e qua trước khi đẩy, nên mỗi lần ship phải báo rõ spec nào đã chạy và spec nào chưa.

## 12. Rủi ro còn lại

| Rủi ro | Cách giảm |
|---|---|
| Câu tiếng Anh gượng, hai đáp án đúng | `cue` luôn hiện, soát chéo giấu đáp án. Chưa có người bản ngữ soát |
| iPhone chặn đọc tự động hoặc không báo đọc xong | `unlock()` trong cú chạm, hết giờ dự phòng, nút nghe lại. **Chưa thử máy thật**, không chặn việc ship vì luồng nào cũng đi hết được khi không có tiếng |
| Giọng máy đọc can và can't không rõ | Chủ app nghe thử; cặp nào không ra thì ngừng dùng, giữ id |
| Tự chấm dễ dãi | Hai mức đầu do máy chấm |
| Nhiều chỗ luyện gây nản | Chỉ một nút màu nhấn; mẫu câu tối đa 15 câu ôn và 5 câu mới; phần còn lại tùy thích |
| Mỗi lần ship hiện một lời mời "Cập nhật" | Chấp nhận, tối đa bốn lần |
