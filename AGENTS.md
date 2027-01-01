# AGENTS.md

Luật làm việc cho agent trong repo này. Callone là super app cá nhân: SPA Vite + React 19 + TypeScript chạy như PWA, backend là Supabase, không có server riêng. Module đang chạy thật là Chia tiền (`bill-split`).

## Đọc trước khi sửa

| Sửa gì | Đọc |
|---|---|
| Cấu trúc, tầng, luồng dữ liệu, module mới, PWA, header bảo mật | [docs/architecture.md](docs/architecture.md) |
| Database, migration, RPC | [docs/supabase.md](docs/supabase.md) và [docs/contracts/bill-split-api.md](docs/contracts/bill-split-api.md) |
| Giao diện | [docs/design/ui-spec.md](docs/design/ui-spec.md) |
| Nhật ký (`journal`) | [docs/journal.md](docs/journal.md) và [thiết kế](docs/superpowers/specs/2026-12-26-journal-design.md) |
| Học tiếng Anh (`english`) | [docs/english.md](docs/english.md), thiết kế [từ vựng](docs/superpowers/specs/2026-12-27-english-design.md) , [giao tiếp](docs/superpowers/specs/2026-12-27-english-conversation-design.md) và [Luyện nói, Nghe chép](docs/superpowers/specs/2026-12-27-english-speaking-design.md) |
| Quán ăn (`places`) | [docs/contracts/places-api.md](docs/contracts/places-api.md) và [thiết kế](docs/superpowers/specs/2026-12-27-places-design.md) |

## Lệnh

```bash
npm run dev                   # app ở máy, không có service worker
npm run check                 # lint (oxlint), typecheck, unit test
npm run build                 # typecheck và build production vào dist

# Một file test, hoặc một test theo tên
npx vitest run --project unit src/modules/bill-split/domain/money.test.ts
npx vitest run --project unit src/modules/bill-split/domain/money.test.ts -t "tên test"

npm run db:start              # Supabase local, cần Docker Desktop
npm run db:reset              # chạy lại migration và seed
npm run db:test               # pgTAP
npx supabase test db supabase/tests/database/03_bill_split_members.test.sql   # một file pgTAP
npm run db:lint               # lint hàm plpgsql
npm run db:types              # sinh lại src/shared/types/database.types.ts, không sửa tay file này
npm run db:new -- ten_ngan_gon

npm run test:int              # tầng api với Supabase local, cần .env.local
npm run e2e                   # Playwright trên bản build, cần Supabase local, .env.local và Edge
npx playwright test e2e/group.spec.ts --project=mobile                        # một spec
```

`.env.local` chép từ `.env.example`, URL và key lấy từ `npm run db:status`.

Test thuộc tính trong `domain/split.test.ts` có thể quá hạn 5 giây khi máy chậm chạy cả bộ. Chạy riêng file đó: pass thì không phải lỗi code.

## Luật

### Tầng và import
- Chiều phụ thuộc: `app/` → `modules/<id>/` → `shared/`. Module không import module khác; `app/` chỉ import `@/modules/<id>` (trừ `app/dev/`).
- Luôn dùng alias `@/`, không dùng `../`.
- Thêm module phải thêm khối `no-restricted-imports` riêng cho nó trong `.oxlintrc.json`, nếu không lint vẫn xanh dù import chéo.
- `access` của module là một trong `open`, `link`, `personal`, `private` (xem [kiến trúc](docs/architecture.md#tài-khoản)). Module giữ dữ liệu theo tài khoản phải cài `loadAccountHooks`.
- Trong module: `domain/` thuần (không React, không I/O) và có test cạnh file; `components/` chỉ nhận props; `pages/` nối hooks với components.
- URL dựng qua `paths.ts`. localStorage đi qua `createModuleStorage`, gom trong `storage.ts` của module.

### Code
- Chữ người dùng thấy và comment viết tiếng Việt; tên biến, tên file tiếng Anh. Comment giải thích *vì sao*.
- Tiền là số nguyên đồng: hiển thị bằng `formatVnd`, đọc chữ người dùng gõ bằng `parseMoney`, không dùng số thực.
- Ngày là `YYYY-MM-DD` theo giờ Việt Nam: lấy bằng `todayIsoDate()`, không dùng `toISOString()`.
- Lỗi đi qua `toAppError`; mỗi module có bảng dịch mã lỗi riêng ở `api/errors.ts`.
- `shared/ui`: file tên chữ thường là component shadcn, PascalCase là tự viết.

### Ghi dữ liệu
- Id (`newId()`) và token (`newGroupToken()`) do client sinh một lần cho mỗi thao tác và giữ nguyên qua mọi lần gửi lại.
- Chỉ tự thử lại khi rớt mạng **và** gửi hai lần vẫn an toàn. Không tự thử lại `bs_delete_group` và sửa khoản chi theo `version`.
- Chia tiền: mutation mới đặt trong `hooks/mutationOptions.ts`, xếp vào hàng đợi của nhóm và đặt snapshot server trả về vào cache.

- Nhật ký: chỉ nối thêm vào file Docs, không ghi đè. Đoạn đang gửi phải được nhớ trước khi gửi (`onSending`) để gửi lại không ghi trùng.
- Quán ăn: trang của chủ (`/places/m/<id>`) không mang token trên URL, token chỉ nằm trong `storage.ts`. Link sửa và link xem cũng là chìa khóa như token nhóm.
- Tài khoản: máy đổi chủ thì xóa dữ liệu chủ cũ trước khi đồng bộ (`app/account/session.ts`). Phiên hết hạn hay offline không xóa gì, chỉ Đăng xuất mới xóa.
- Học tiếng Anh: tiến độ chỉ được lưu khi đăng nhập, đồng bộ theo tài khoản. Không đổi chữ tiếng Anh hay xóa từ đã có trong `domain/bank.ts` (chữ đó là id của tiến độ). Id nội dung giao tiếp đã ghi trong các file `released.ts` cũng vậy: chỉ thêm, không đổi, không xóa. Dữ liệu mới nằm ở khóa riêng qua `createSlice`, không thêm trường vào khóa cũ; đổi hình dạng dữ liệu thì vẫn đọc được dạng cũ. Các thư mục trong `features/` không import chéo nhau, trừ `paths.ts` để dẫn link.

### Bảo mật
- Token nhóm là chìa khóa duy nhất vào nhóm. Không log, không gửi cho dịch vụ ngoài, không để nằm trong URL của request tới API (RPC luôn gọi bằng POST). Database chỉ lưu sha256.
- Không nới `Referrer-Policy` và CSP trong `vercel.json`. Cần dịch vụ ngoài thì chỉ thêm đúng origin vào `connect-src`. `img-src` chỉ thêm `https://lh3.googleusercontent.com` (ảnh đại diện Google).
- Đúng ba ngoại lệ đã được duyệt. Học tiếng Anh: `microphone=(self)` trong `Permissions-Policy` (Luyện nói; bản ghi âm không rời máy và không được lưu; nhận giọng của trình duyệt phải tắt sẵn và chỉ bật khi người dùng đồng ý). Quán ăn: `frame-src https://www.google.com/maps/embed` (thẻ Google Maps, iframe không đặt `referrerpolicy`) và `geolocation=(self)` trong `Permissions-Policy` (nút "Mình đang ở đây").
- Frontend chỉ dùng publishable key, không bao giờ secret key hay `service_role`.

### Database
- Bảng nằm trong schema riêng của module (`bill_split`), client chỉ gọi `public.bs_*` (Chia tiền), `public.pl_*` (Quán ăn) và `public.en_*` (Học tiếng Anh).
- Hàm mới: `security definer`, `set search_path = ''`, gọi tên đầy đủ schema, `revoke all` rồi mới `grant execute`, không overload.
- Mọi truy vấn dữ liệu của nhóm lọc theo `group_id` của token.
- Migration thêm đối tượng vào schema riêng thì lặp lại khối `revoke all on all tables/sequences/functions` ở cuối.
- Không sửa migration đã đẩy lên cloud, thêm migration mới. Đổi chữ ký hàm thì chạy `db:types` và commit cùng.
- `normalize` của Postgres chạy rất lâu và không ngắt được với chuỗi dấu tổ hợp dài, nên hàm `clean` bỏ qua chuỗi quá 2000 ký tự (Chia tiền) hoặc 4000 ký tự (Quán ăn). Thêm trường dài hơn 500 (Chia tiền) hoặc 1000 ký tự (Quán ăn) thì phải nâng ngưỡng đó.
- Đổi hợp đồng API phải hỏi chủ repo trước, rồi sửa SQL, `api/contract.ts`, tài liệu và test cùng lúc.

### PWA và deploy
- Không thêm `runtimeCaching`. Bản mới chỉ được áp khi người dùng bấm "Cập nhật", app không tự tải lại.
- Đoạn cuối của đường dẫn trang không được có dạng đuôi file (`.abc`).
- **Push lên `main` là lên production** (Vercel). Chỉ push khi người dùng yêu cầu, sau khi `check`, `build` và `e2e` đã qua.

## Xong việc
`npm run check` và `npm run build` phải sạch. Đổi luồng người dùng thì chạy thêm `e2e`; đổi SQL thì chạy `db:reset`, `db:test`, `db:lint`. Bước nào không chạy được (thiếu Docker, thiếu `.env.local`) thì nói rõ.

## Đang dở (27/12/2026)
Nhật ký đã làm theo thiết kế được duyệt nhưng chưa thử với Google thật và chưa thử đăng nhập trong app đã cài trên điện thoại (xem [docs/journal.md](docs/journal.md)).
