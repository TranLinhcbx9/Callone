# Kiến trúc Callone

Callone là super app cá nhân gồm nhiều module độc lập. Frontend là SPA Vite + React chạy được như PWA. Backend là Supabase, không có server riêng.

## Module hiện có

| Module | Trạng thái |
|---|---|
| `bill-split` (Chia tiền) | Đang chạy: `link`, `ready`, đã đăng ký trong `registry.ts` |
| `journal` (Nhật ký) | `private`, `ready`, đã đăng ký. Không server, không database: ghi thẳng vào Google Drive của người đăng nhập. Xem [journal.md](journal.md) |
| `english` (Học tiếng Anh) | `personal`, `ready`, đã đăng ký. Kho từ nằm trong bản build; tiến độ chỉ được lưu khi đăng nhập, ở localStorage và đồng bộ lên Supabase. Xem [english.md](english.md) |
| `places` (Quán ăn) | `open`, `ready`, đã đăng ký. Hồ sơ công khai theo người, danh sách quán của chủ, có link sửa và link xem bí mật, dữ liệu ở Supabase. Xem [places-api.md](contracts/places-api.md) |

## Cấu trúc thư mục

```
src/
  main.tsx                  # điểm vào
  app/                      # khung app, nơi duy nhất biết danh sách module
    registry.ts             # danh sách module: thêm module = thêm 1 dòng
    router.tsx              # sinh routes từ registry, lazy-load từng trang
    ModuleGate.tsx          # chặn module 'soon' và module 'private' khi chưa đăng nhập
    account/                # đồng bộ theo tài khoản, nút tài khoản
    providers.tsx           # React Query, Toaster
    pwa.ts                  # đăng ký service worker, nhắc cập nhật khi có bản mới
    preloadError.ts         # tải lại một lần khi chunk cũ bị xóa sau deploy
    layout/                 # AppShell
    pages/                  # Home, NotFound, RouteError
    dev/                    # /dev: UI kit và mockup, chỉ có khi chạy dev
  modules/
    <id>/
      index.ts              # manifest AppModule, cửa chính duy nhất của module
      routes.ts             # route con, mọi trang lazy-load
      paths.ts              # nơi duy nhất dựng URL của module
      storage.ts            # dữ liệu localStorage của module
      api/                  # hợp đồng API, gọi RPC, dịch lỗi
      domain/               # logic thuần có test, kiểu model
      hooks/                # React Query hooks
      components/           # component hiển thị, chỉ nhận props
      pages/                # trang: lấy dữ liệu qua hooks, ghép component
  shared/                   # dùng chung cho mọi module
    ui/                     # component shadcn/ui và UI kit
    lib/                    # supabase client, env, errors, format, date, id, storage, historyTrail, text, token, retry
    hooks/
    types/                  # AppModule, database.types.ts
  styles/globals.css        # Tailwind và theme
supabase/
  migrations/               # mỗi thay đổi schema là 1 file SQL
  tests/database/           # test pgTAP
  seed.sql                  # dữ liệu mẫu, chỉ chạy ở local
e2e/                        # Playwright
public/                     # icon, favicon (được precache)
docs/
  contracts/                # hợp đồng API từng module
  design/                   # design spec, ảnh chụp
  superpowers/specs/        # thiết kế từng tính năng trước khi làm
vite.config.ts              # Vite, PWA (manifest, precache), header cho `vite preview`
vercel.json                 # rewrite SPA, header bảo mật, cache
.vercelignore               # thứ không đưa lên Vercel khi `npm run deploy`
```

## Quy tắc phụ thuộc

oxlint chặn các vi phạm sau, chạy `npm run lint` để kiểm:

- `shared/` không import từ `app/` hay `modules/`.
- Một module chỉ import từ `shared/` và chính nó, không import module khác.
- `app/` chỉ import module qua cửa chính `@/modules/<id>`. Riêng `app/dev/` được import sâu để làm mockup.
- Luôn import bằng alias `@/`. Cấm `../`.

Nhờ vậy xóa hay thêm một module không ảnh hưởng module khác.

## Hợp đồng module

Mỗi module export một `AppModule` từ `index.ts`, kiểu ở `src/shared/types/module.ts`:

| Trường | Ý nghĩa |
|---|---|
| `id` | kebab-case, dùng làm tiền tố cho query key và key localStorage |
| `title`, `description`, `icon` | Hiển thị trên Home |
| `basePath` | Ví dụ `/bill-split` |
| `access` | `open`, `link`, `personal` hoặc `private`, xem [Tài khoản](#tài-khoản) |
| `status` | `ready` hoặc `soon` |
| `routes` | Route con, đường dẫn tương đối, mọi trang lazy-load |
| `loadHomeWidget` | Tùy chọn, widget nhỏ trên Home |
| `loadAccountHooks` | Tùy chọn, việc module làm khi đăng nhập và đăng xuất |

Mỗi module có error boundary riêng trong router, lỗi một module không làm sập cả app.

## Tài khoản

Đăng nhập Google qua Supabase Auth (PKCE, `shared/lib/auth.ts`). Google chuyển về `/auth/callback`, trang này đổi code lấy phiên rồi quay về trang cũ.

| `access` | Chưa đăng nhập | Đăng nhập | Module |
|---|---|---|---|
| `open` | Xem được dữ liệu công khai | Thêm và sửa phần của mình | `places` |
| `link` | Cần link bí mật | Như cũ | `bill-split` |
| `personal` | Dùng được, không lưu | Lưu và đồng bộ | `english` |
| `private` | Màn khóa | Dùng được | `journal` |

`access` không bảo vệ dữ liệu: quyền thật nằm ở hàm database (Nhật ký: ở Google). Khung app chỉ tự xử lý `private`; lời mời đăng nhập của `open` và `personal` do module vẽ.

**Chủ máy** (`shared/lib/accountOwner.ts`) là tài khoản mà dữ liệu trên máy thuộc về. Đọc được ngay khi offline, phiên hết hạn cũng không mất; chỉ nút Đăng xuất bỏ nó. Vì vậy `ModuleGate` không khóa module `private` khi máy còn chủ. Luật ở `app/account/session.ts`:

- Đăng nhập: nếu chủ máy là người khác thì hỏi trước khi có `unsavedWarning` (không đồng ý thì giữ nguyên và bỏ phiên mới), rồi gọi `onSignOut` của mọi module (lỗi thì dừng, không đổi chủ), rồi ghi chủ mới, phát sự kiện `storage` cho các store đọc lại, gọi `onSignedIn`.
- Đăng xuất: cần có mạng. Hỏi nếu module nào trả `unsavedWarning`, gọi `onSignOut` mọi module, bỏ chủ máy, bỏ phiên, phát sự kiện `storage`, đặt lại cache React Query. Bỏ phiên lỗi thì trả lại chủ máy và gọi `onSignedIn` để kéo dữ liệu về.

Lúc `onSignOut` chạy vì đổi tài khoản, phiên đăng nhập đã là của người mới: module không được đẩy dữ liệu cũ lên server khi phiên không phải của chủ máy.

## Khởi động và điều hướng

- `main.tsx` dựng `App` gồm `Providers` và `RouterProvider`. Service worker chỉ đăng ký ở bản build.
- `app/router.tsx` sinh route từ `registry.ts`: mỗi module một nhánh ở `basePath`, bọc trong `ModuleGate`, có error boundary riêng. `/dev/*` chỉ có khi chạy dev. `installPreloadErrorHandler()` được gắn trước khi router tải trang đầu.
- `app/providers.tsx` đặt mặc định cho React Query. `networkMode: 'always'` nên mất mạng là báo lỗi ngay, không tạm dừng rồi tự chạy lại sau. Truy vấn chỉ tự thử lại lỗi mạng (tối đa 3 lần), `staleTime` 15 giây, tải lại khi quay về app. Mutation không tự thử lại, module tự quyết (xem dưới).
- Không có thanh trên chung: mỗi trang tự dựng `PageHeader` và `PageBody`. `AppShell` chỉ thêm thanh bên từ 1024px.
- Nút quay lại trong app dùng `useGoBack(trang cha)`: mục lịch sử liền trước đúng là trang cha thì lùi, không thì thay mục hiện tại. Dấu vết lịch sử nằm ở `shared/lib/historyTrail.ts`, do `router.tsx` ghi.
- `RootLayout` khôi phục vị trí cuộn và đưa focus về `#main` khi đổi trang.

## Các tầng trong một module

| Nơi | Làm gì | Ràng buộc |
|---|---|---|
| `api/` | Kiểu JSON trên dây (`contract.ts`), gọi RPC, kiểm và đổi JSON sang model camelCase, dịch lỗi, query key | Chỗ duy nhất biết JSON của server |
| `domain/` | Logic thuần: đọc số tiền, chia tiền, số dư, kiểm form | Không React, không I/O, có unit test cạnh file |
| `hooks/` | React Query, hàng đợi ghi, thử lại, cập nhật cache, đọc store | |
| `components/` | Hiển thị | Chỉ nhận props: không gọi Supabase, React Query, localStorage hay hook của router. Đường dẫn truyền bằng `href`, hành động bằng callback |
| `pages/` | Nối hooks với components, toast, điều hướng | |
| `paths.ts` | Dựng và đọc URL của module | Không viết tay chuỗi đường dẫn ở nơi khác |
| `storage.ts` | Dữ liệu localStorage của module, có `subscribe` cho `useSyncExternalStore` | Kiểm hình dạng dữ liệu đọc ra |

## Luồng dữ liệu của Chia tiền

Server trả **cả nhóm** (snapshot) khi đọc một nhóm và sau mỗi lần ghi vào nhóm (trừ xóa nhóm và đổi link); client tính phần còn lại.

**Đọc:** `useGroup(token)` → `api/rpc.ts` → `bs_get_group` → `api/mappers.ts` kiểm JSON (sai hình dạng thì báo lỗi ngay tại đây, `v` lạ thành lỗi `outdated`) → `Group` trong cache `['bill-split', 'group', token]`. Số dư (`computeBalances`), gợi ý chuyển khoản (`suggestTransfers`) và mã VietQR đều tính ở client từ `Group`.

**Ghi:**

```
trang → hook trong hooks/useMutations.ts
      → createMutationOptions (hooks/mutationOptions.ts)
      → hàng đợi theo nhóm (writeQueue.ts): cùng nhóm chạy lần lượt
      → retryOnNetworkError (retry.ts), chỉ khi gửi lại an toàn
      → api/rpc.ts → public.bs_*: khóa dòng nhóm, kiểm dữ liệu, ghi
      ← snapshot mới nhất
      → commitGroup (cache.ts): hủy lần tải đang chạy, không đè bản mới hơn
```

**Lỗi:** SQL raise `PTxyz` kèm mã `BS_*` → PostgREST trả HTTP `xyz` → `toAppError` → `getBillSplitErrorMessage`. Lỗi cho biết cache đã cũ (`BS_CONFLICT`, `BS_NOT_FOUND`, `BS_MEMBER_IN_USE`, `BS_GROUP_NOT_FOUND`) làm nhóm được tải lại.

**Trên máy** (`storage.ts`): nhóm đã mở (tối đa 200, không tự bỏ nhóm cũ), "mình là ai", ngân hàng nhập lần trước (chỉ mã BIN, không lưu số tài khoản), lần đổi link đang chờ.

## Luồng dữ liệu của Nhật ký

Không qua Supabase. Trình duyệt đăng nhập Google kiểu chuyển trang (quyền `drive.file`), rồi gọi thẳng Drive API (tìm và tạo thư mục, file) và Docs API (đọc, nối vào cuối).

```
bấm Lưu → hooks/useEntries.ts → api/entries.ts (saveEntry)
        → tìm hoặc tạo Nhật ký/<năm>/Tháng <mm>/<dd-mm-yyyy> theo nhãn ẩn (appProperties)
        → đọc file, nối đoạn mới bằng documents.batchUpdate (domain/document.ts dựng lệnh)
```

Phản hồi có thể mất sau khi Google đã ghi. Đoạn đang gửi được nhớ trên máy trước khi gửi; lần sau tìm đoạn đó trong file, có rồi thì không nối lại. App không bao giờ ghi đè nội dung file.

## Luồng dữ liệu của Học tiếng Anh

Kho từ (`domain/bank.ts`) đi cùng bản build và được precache; tiến độ, từ tự thêm và cài đặt ở localStorage khi đã đăng nhập và được đồng bộ lên Supabase (xem [english.md](english.md)).

```
trang → hooks/useEnglishStore.ts → storage.ts (useSyncExternalStore)
bài học: domain/session.ts dựng hàng thẻ một lần lúc vào trang
trả lời → domain/session.applyAnswer → storage.setProgress (lưu ngay từng câu)
```

## Luồng dữ liệu của Quán ăn

Cùng cách làm với Chia tiền: `pages/` → `hooks/useMutations.ts` → `api/rpc.ts` → `public.pl_*`, snapshot trả về được đặt vào cache `['places', 'list', token]`. Khác ở mấy điểm:

- **Hai link.** Token sửa do client sinh, token xem do server tính từ token sửa. Người xem chỉ nhận quán đã ăn và không ẩn.
- **Trang của chủ** (`/places/m/<id>`) không có token trên URL: token lấy từ `storage.ts`. Mở link sửa `/places/l/<token>` thì app lưu token rồi thay URL.
- **Rớt mạng không tạo trùng.** Form giữ bản nháp cùng id quán, token mới và mã lần đổi link được ghi xuống máy trước khi gọi, gửi lại đúng tham số thì server nhận ra. Nội dung đã đổi giữa hai lần thì server báo `PL_CONFLICT` và form gộp với bản mới nhất, không đè (`pages/form/formState.ts`).
- **Google Maps** không dùng API hay key: link ngoài và một thẻ nhúng theo tên, địa chỉ (`domain/mapsLinks.ts`). Người xem chỉ thấy thẻ chủ đã xác nhận đúng quán.

## Ghi an toàn khi rớt mạng

Phản hồi có thể mất sau khi server đã ghi xong, nên phải biết thao tác nào gửi lại được mà không ghi trùng.

| Thao tác | Khi gửi lại | Tự thử lại |
|---|---|---|
| Tạo nhóm | Token do client sinh (`p_token`) nên server trả đúng nhóm đã tạo; form giữ token khi bấm lại cùng nội dung | Có |
| Đổi link | Token mới được ghi xuống máy trước khi gọi; gửi lại đúng cặp cũ và mới | Có |
| Thêm khoản chi, hoàn tác xóa | Id do client sinh nên không tạo bản ghi thứ hai | Có |
| Đổi tên nhóm, lưu thành viên, lưu trả nợ, xóa theo id | Ghi đè hoặc xóa theo id | Có |
| Sửa khoản chi | Theo `version`: nếu lần đầu đã ghi thì lần sau báo `BS_CONFLICT` giả | Không |
| Xóa nhóm | Lần sau báo không tìm thấy | Không |

Nút "Đã trả" giữ một id cho cùng món nợ tới khi biết chắc kết quả (`pages/group/settlementIds.ts`). Đổi link mà mất phản hồi thì trang nhóm, form khoản chi và trang Chia tiền tự hỏi server (chỉ đọc) xem link mới đã dùng được chưa (`useRotationRecovery`, `useSavedGroupsRecovery`).

## Database theo module

- Mỗi module có schema Postgres riêng chứa bảng, ví dụ `bill_split`. Schema này không lộ ra API.
- API công khai của module là các hàm `public.<tiền tố>_*`, ví dụ `bs_*` cho Chia tiền.
- Dữ liệu theo tài khoản cũng đi qua hàm, lọc theo `auth.uid()`, chỉ `grant execute` cho `authenticated` (trừ hàm đọc dữ liệu công khai).

## Quy ước chung

- **Chữ hiển thị bằng tiếng Việt.** Code, tên biến, tên file bằng tiếng Anh.
- **Tiền** là số nguyên đồng. Hiển thị bằng `formatVnd` trong `shared/lib/format.ts`.
- **Ngày** dạng `YYYY-MM-DD` theo giờ Việt Nam, lấy bằng `todayIsoDate()` trong `shared/lib/date.ts`.
- **Id** của bản ghi do client sinh bằng `newId()` để gửi lại khi rớt mạng không tạo bản ghi trùng.
- **Lỗi** đi qua `toAppError` và `getErrorMessage` trong `shared/lib/errors.ts`. Mỗi module có bảng dịch mã lỗi riêng.
- **localStorage** đi qua `createModuleStorage(moduleId)` trong `shared/lib/storage.ts`.

## Thêm module mới

Ví dụ dưới đây thêm module Nhật ký với id `journal` và tiền tố hàm database `jn`. Mỗi bước có một chỗ tham chiếu thật trong module `bill-split`.

Đây chỉ là ví dụ minh họa các bước. [Thiết kế thật của Nhật ký](superpowers/specs/2026-12-26-journal-design.md) khác ở hai điểm: không dùng database, nên bước 6 không áp dụng cho nó.

### 1. Thư mục và cửa chính

Tạo `src/modules/journal/` theo bố cục ở trên. Tối thiểu cần `index.ts` và `routes.ts`; `api/`, `domain/`, `hooks/`, `components/`, `pages/` thêm khi cần. Module chỉ import từ `@/shared/...` và chính nó (`@/modules/journal/...`).

`index.ts` export một `AppModule` và là file duy nhất `app/` được import. Không import trang ở đây, để cả module nằm ở chunk riêng:

```ts
import { BookOpen } from 'lucide-react'
import { journalRoutes } from '@/modules/journal/routes'
import type { AppModule } from '@/shared/types/module'

export const journalModule: AppModule = {
  id: 'journal',
  title: 'Nhật ký',
  description: 'Ghi lại một ngày của bạn.',
  icon: BookOpen,
  basePath: '/journal',
  access: 'private',
  status: 'soon',
  routes: journalRoutes,
}
```

Muốn giữ chỗ trên Home trước khi làm xong thì để `status: 'soon'` và `routes: []`.

### 2. Route

`routes.ts` khai báo route con, đường dẫn tương đối so với `basePath`, mọi trang lazy-load (xem `src/modules/bill-split/routes.ts`):

```ts
import type { RouteObject } from 'react-router'

export const journalRoutes: RouteObject[] = [
  {
    index: true,
    lazy: () => import('@/modules/journal/pages/JournalHomePage').then((m) => ({ Component: m.JournalHomePage })),
  },
]
```

Không phải sửa `router.tsx`: nó sinh route từ registry, bọc mỗi module trong `ModuleGate` và error boundary riêng. Khi đặt đường dẫn, đừng để đoạn cuối có đuôi dạng `.abc` (ví dụ `/journal/2026.10`): `vercel.json` và service worker coi đó là file chứ không phải trang của app.

### 3. Đăng ký

Một dòng trong `src/app/registry.ts`. Ô module trên Home tự xuất hiện từ danh sách này:

```ts
import { billSplitModule } from '@/modules/bill-split'
import { journalModule } from '@/modules/journal'

export const modules: readonly AppModule[] = [billSplitModule, journalModule]
```

### 4. Chặn import chéo

Luật chung chỉ chặn `shared/` và `app/`. Luật "module không import module khác" nằm trong từng khối riêng của `.oxlintrc.json`, nên module mới phải có khối của nó. Chép khối `src/modules/bill-split/**` rồi đổi id:

```json
{
  "files": ["src/modules/journal/**"],
  "rules": {
    "no-restricted-imports": [
      "error",
      {
        "patterns": [
          {
            "group": ["@/app", "@/app/**", "@/modules/**", "!@/modules/journal", "!@/modules/journal/**"],
            "message": "Module chỉ được import từ shared/ và chính nó."
          }
        ]
      }
    ]
  }
}
```

Quên bước này thì lint vẫn xanh dù module import thẳng module khác. Thử bằng cách viết một import sai rồi chạy `npm run lint`.

### 5. Tiền tố theo module

- **Query key** bắt đầu bằng id module, gom ở `api/keys.ts` như `billSplitKeys` (`['bill-split', 'group', token]`). Nhờ vậy xóa cache cả module chỉ cần một lệnh với `['journal']`.
- **localStorage** đi qua `createModuleStorage('journal')` trong `@/shared/lib/storage`, tự thêm tiền tố `callone:journal:` và không ném lỗi khi trình duyệt chặn. Không gọi `localStorage` trực tiếp.
- **Lỗi** có bảng dịch riêng ở `api/errors.ts`, dùng `toAppError` và `getErrorMessage` trong `@/shared/lib/errors`. Mã lỗi có tiền tố riêng (như `BS_` của Chia tiền).

### 6. Database

Làm theo [supabase.md](supabase.md):

1. `npm run db:new -- journal_schema`. Tạo schema riêng `journal` cho bảng và hàm nội bộ, bật RLS, thu hồi mọi quyền của `public`, `anon`, `authenticated` trên schema đó.
2. API công khai của module là các hàm `public.jn_*`: `security definer`, `set search_path = ''`, gọi mọi tên đầy đủ schema, `revoke all ... from public, anon, authenticated` rồi `grant execute ... to ...` đúng đối tượng cần, không overload.
3. Test pgTAP trong `supabase/tests/database/`, lấy bộ test của Chia tiền làm mẫu: tập hàm `anon` gọi được đúng bằng tập `jn_*` (`01_bill_split_security`), không đọc ghi thẳng bảng, dữ liệu giữa các phạm vi không lẫn nhau (`06_bill_split_isolation`).
4. `npm run db:reset`, `npm run db:test`, `npm run db:lint`, rồi `npm run db:types` và commit file kiểu cùng migration.
5. Hàm security definer mà `anon` gọi được sẽ bị security advisor cảnh báo. Nếu đó là chủ đích thì ghi lý do vào `supabase.md` như đã làm cho `bs_*`.

Mô hình "ai giữ token thì dùng được" của Chia tiền chỉ hợp với module `link`. Dữ liệu theo tài khoản lọc theo `auth.uid()`, xem [Tài khoản](#tài-khoản).

### 7. Hợp đồng API

Viết `docs/contracts/journal-api.md` trước khi viết SQL và client, làm nguồn sự thật chung cho hai phía. Lấy `docs/contracts/bill-split-api.md` làm mẫu: mô hình truy cập, bảng, quy tắc chung của hàm ghi, JSON trả về, mã lỗi, chữ ký từng hàm, dữ liệu mẫu, các test database bắt buộc.

Kiểu JSON trên đường truyền đặt ở `src/modules/journal/api/contract.ts`. Kiểu tham số và kết quả của từng hàm do `npm run db:types` sinh vào `src/shared/types/database.types.ts`. Đổi hợp đồng thì sửa tài liệu, kiểu và test cùng lúc.

### 8. Test và kiểm tra

- Logic thuần ở `domain/` có unit test cạnh file (`*.test.ts`), chạy bằng `npm test`. Test cần Supabase local đặt tên `*.int.test.ts`, chạy bằng `npm run test:int`.
- E2E thêm spec vào `e2e/`, chạy bằng `npm run e2e` trên bản build.
- Xong thì `npm run check` và `npm run build` phải sạch.

### Chọn `access`

Chọn một trong bốn loại ở [Tài khoản](#tài-khoản). Module giữ dữ liệu trên máy theo tài khoản thì cài `loadAccountHooks` để đăng xuất và đổi tài khoản xóa sạch. Module `private` được `ModuleGate` khóa sẵn, nhưng hàm database của nó vẫn phải tự chặn: không mở cho `anon`. Chưa có phân quyền theo từng module.

## PWA, offline và cập nhật

- `vite-plugin-pwa` (cấu hình trong `vite.config.ts`) sinh `manifest.webmanifest` và `sw.js` khi build. Dev server không có service worker.
- **Precache**: html, js, css, woff2, svg, png của bản build, gồm mọi chunk lazy-load. App mở được khi mất mạng. Module mới tự được precache, không cần cấu hình thêm.
- **Không có runtimeCaching**: dữ liệu Supabase là cross-origin và luôn đi thẳng ra mạng, service worker không bao giờ lưu. `e2e/pwa.spec.ts` sẽ đỏ nếu ai đó thêm chiến lược cache lúc chạy.
- Mở link hay tải lại thì `index.html` lấy từ precache (trừ đường dẫn có đuôi file), router dựng trang.
- **Cập nhật kiểu `prompt`**: service worker mới tải sẵn ở nền rồi chờ. `src/app/pwa.ts` hiện toast "Đã có phiên bản mới" với nút "Cập nhật" và giữ nguyên cho tới khi được xử lý. Bấm thì bản mới kích hoạt và trang tải lại. App không tự tải lại vì có thể đang nhập dở một khoản chi. Tab khác của app chỉ được nhắc "Tải lại". Tải lại trang bằng tay không áp bản mới, vì service worker cũ còn giữ trang: phải bấm "Cập nhật" hoặc đóng hết các tab.
- Khi người dùng quay lại app (`visibilitychange`), app hỏi trình duyệt có bản mới không, tối đa một lần mỗi 30 phút. Cần vì app cài trên điện thoại ít khi được mở lại từ đầu.

**Phối hợp với `preloadError.ts`.** Sau mỗi deploy, chunk cũ bị xóa khỏi hosting:

| Tình huống | Chuyện xảy ra |
|---|---|
| Tab mở lâu, đã có service worker điều khiển | Chunk cũ vẫn lấy được từ precache của service worker cũ, tab không gặp lỗi. Bản mới chờ ở nền cho tới khi người dùng bấm "Cập nhật" |
| Chưa có service worker điều khiển (lần mở đầu, trình duyệt không hỗ trợ, tải lại cứng) | Lazy-load chunk cũ lỗi, Vite phát `vite:preloadError`, `preloadError.ts` tải lại trang đúng một lần. Cờ trong sessionStorage chặn vòng lặp tải lại |

Hai cơ chế bù nhau và không giẫm nhau. Do đó `vercel.json` phải trả 404 thật cho file có đuôi mà không tồn tại (không rewrite về `index.html`): trả HTML cho một chunk thiếu chỉ đổi lỗi rõ ràng thành lỗi MIME khó đọc.

## Hosting và header bảo mật

`vercel.json` là nơi duy nhất khai báo hosting:

- **Rewrite SPA**: mọi đường dẫn không có đuôi file được trả `index.html`. Vercel kiểm file tĩnh trước rồi mới áp rewrite, nên file thật luôn được ưu tiên.
- **Cache**: `/assets/*` có hash nên `public, max-age=31536000, immutable`. `index.html`, `sw.js`, `manifest.webmanifest`, `registerSW.js` là `no-cache` để bản mới tới ngay.
- **Header bảo mật** cho mọi phản hồi:

| Header | Vì sao |
|---|---|
| `Referrer-Policy: no-referrer` | Link nhóm và link danh sách quán chứa token bí mật trong đường dẫn, không được lộ qua header Referer. Quan trọng nhất |
| `X-Content-Type-Options: nosniff` | Không cho trình duyệt đoán kiểu file |
| `Permissions-Policy` | Tắt camera, thanh toán, USB, Bluetooth, cảm biến... vì app không dùng. Vị trí chỉ mở cho chính app (`geolocation=(self)`, nút "Mình đang ở đây" của Quán ăn), micro cũng vậy (`microphone=(self)`, Luyện nói của Học tiếng Anh). Giữ nguyên clipboard (nút Dán, Sao chép link) và Web Share |
| `Content-Security-Policy` | Script chỉ từ chính app, không inline, không eval. Ảnh ngoài chỉ từ `https://lh3.googleusercontent.com` (ảnh đại diện Google). Kết nối chỉ tới chính app, đúng project Supabase đang dùng, Google Drive và Docs API (module Nhật ký). Khung nhúng chỉ nhận `frame-src https://www.google.com/maps/embed` (thẻ Google Maps của Quán ăn). Không cho trang khác nhúng app (`frame-ancestors 'none'`) |

`geolocation=(self)` và `frame-src` cho Google Maps là hai ngoại lệ chủ repo đã duyệt cho Quán ăn. `microphone=(self)` là ngoại lệ đã duyệt cho Luyện nói: bản ghi âm chỉ nằm trong bộ nhớ của trang. Khung bản đồ không đặt `referrerpolicy` riêng, để `no-referrer` chung được áp.

`style-src` có `'unsafe-inline'` vì sonner và các thư viện Radix (Dialog, Select, ScrollArea) chèn thẻ `<style>` lúc chạy. Script thì không nới.

Thêm dịch vụ bên ngoài (API, ảnh, font, thống kê) hay đổi Supabase sang tên miền riêng thì sửa CSP trong `vercel.json`. `vite preview` đọc đúng mục `/(.*)` của file này (xem `vite.config.ts`) và thêm origin của `VITE_SUPABASE_URL` vào `connect-src` để chạy được với Supabase local, nên `npm run e2e` luôn chạy dưới đúng CSP sẽ deploy. `e2e/pwa.spec.ts` kiểm các header này và báo vi phạm CSP trên trang chủ và trang Chia tiền.

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy app ở máy |
| `npm run check` | Lint, typecheck, unit test |
| `npm run build` | Build production |
| `npm run preview` | Chạy thử bản build, có service worker và header như khi deploy |
| `npm run deploy` | Deploy lên production trên Vercel (cần `vercel login` và `vercel link` trước) |
| `npm run test:int` | Test tích hợp với Supabase local |
| `npm run e2e` | Playwright |
| `npm run db:start`, `db:stop`, `db:status` | Bật, tắt, xem Supabase local |
| `npm run db:reset` | Chạy lại toàn bộ migration và seed |
| `npm run db:test` | Test pgTAP |
| `npm run db:types` | Sinh lại `database.types.ts` |
| `npm run db:push` | Đẩy migration lên Supabase cloud |
