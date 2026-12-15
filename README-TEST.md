# Website học cho bé — source code để test

Bản chụp mã nguồn ngày 14/12/2026 (sau bản sửa âm thanh: 333 clip giọng đọc
thu sẵn). Đây là source của một Muse Space (TypeScript): React ở client,
server actions + SQLite (Drizzle) ở server.

## Trong file zip có gì

```
client/
  index.html            trang gốc
  build.mjs             build client (dùng @hatch/space-sdk/build)
  tsconfig.json
  src/
    App.tsx             toàn bộ giao diện: bản đồ môn, bài học, thú cưng,
                        shop, khu vui chơi, Góc bố mẹ
    data.ts             dữ liệu 19 nhóm môn, 89 bài học mẫu, bộ sinh câu hỏi
    games.tsx           6 trò chơi giải trí dùng vé
    speech.ts           phát giọng đọc (clip thu sẵn + giọng thiết bị)
    speechText.ts       chuẩn hoá câu trước khi đọc (số thành chữ…)
    audioClips.ts       ánh xạ "lang:câu" -> file mp3 (sinh tự động)
    api.ts              client gọi server actions (typed RPC)
    main.tsx            điểm vào React
    theme.css           Tailwind CSS v4 + font Baloo 2 / Be Vietnam Pro
    globals.d.ts        khai báo import .webp/.png/.mp3/.zip
    assets/hero.webp    ảnh bìa trang chủ
    assets/audio/*.mp3  333 clip giọng đọc thu sẵn (Việt + Anh)
    assets/source-code.zip
                        file zip giữ chỗ (xem mục cuối) — bản đầy đủ chỉ
                        tải được từ nút trong Góc bố mẹ của trang đang chạy
server/
  tsconfig.json
  src/actions.ts        toàn bộ server actions: hồ sơ, xu/sao/vé, điểm danh,
                        thú cưng, shop, báo cáo, câu hay nhầm…
  src/schema.ts         schema Drizzle (profile, lesson_progress, sessions,
                        mistakes)
drizzle/                migration SQL tạo bảng
scripts/gen-audio.ts    script sinh clip giọng đọc (cần công cụ tts của Muse)
package.json, bun.lock, bunfig.toml, tsconfig.base.json, space.json
DATA-PLAN.md            ghi chú nguồn dữ liệu và thiết kế
icon.webp               icon của Space
```

Không kèm theo: `node_modules/`, thư mục build (`dist/`), và **dữ liệu học
của bé** (`app.db`) — giải nén ra là một bản sạch, hồ sơ mặc định cấp Lớp 1.

## Lưu ý quan trọng trước khi chạy ngoài Muse

Source này chạy nguyên trạng trong môi trường Muse Space. Mang ra máy
ngoài thì có 2 dependency trỏ vào đường dẫn nội bộ của Muse trong
`package.json`, `bun install` sẽ lỗi ở hai dòng này:

1. `"@hatch/space-sdk": "file:/opt/hatch/..."` — SDK của Muse, không có
   trong zip. Client dùng nó ở `api.ts` (createActionClient), `main.tsx`
   (spaceQueryClient), `App.tsx` (macro actionFields lấy giới hạn input từ
   schema), `client/build.mjs` (buildClient). Server dùng nó ở
   `server/src/actions.ts` (defineAction, z, Ctx, ctx.db, invalidateQueries).
2. `"lucide-react": "file:/home/hatch/..."` — thay bằng bản npm cùng phiên
   bản đang dùng: `"lucide-react": "0.469.0"`.

Các package còn lại (react 19, @tanstack/react-query, drizzle-orm, zod,
tailwindcss 4, tailwindcss-safe-area, typescript) đều lấy từ npm bình thường.

## Cách test ngoài Muse (gợi ý)

**Chỉ test giao diện / bài học / âm thanh (nhanh nhất):**

1. Sửa `lucide-react` như trên, bỏ `@hatch/space-sdk` khỏi dependencies.
2. Thay `client/src/api.ts` bằng một bản giả lập lưu localStorage, giữ
   nguyên các hàm mà `App.tsx` gọi: `getState`, `updateProfile`,
   `completeLesson`, `checkIn`, `spendTicket`, `rewardGame`, `buyItem`,
   `feedPet`, `petAction`, `equipAccessory`, `toggleRoomItem`,
   `deleteMistake`, `clearMistakes`, `resetProgress`. Logic tính sao/xu/vé
   và giá shop nằm trong `server/src/actions.ts` — chép sang bản giả lập.
   Kiểu dữ liệu `ApiResponse` trong `api.ts` cũng cần định nghĩa lại theo
   response của từng action.
3. `main.tsx`: dùng `QueryClient` + `QueryClientProvider` trực tiếp từ
   `@tanstack/react-query` thay cho `spaceQueryClient`.
4. `App.tsx`: bỏ import macro `actionFields` và các chỗ trải `{...FIELDS.…}`
   trên input (chỉ là maxLength/min/max lấy từ schema — thay bằng thuộc
   tính viết tay nếu muốn giữ).
5. Build bằng Vite: thêm plugin React + Tailwind CSS v4, `index.html` trỏ
   script tới `/src/main.tsx`. Import `.mp3`/`.webp`/`.zip` Vite xử lý sẵn;
   `globals.d.ts` đã có khai báo kiểu.

**Chạy cả backend:** viết một server nhỏ (Hono/Express + SQLite) nhận
`POST ./actions` với body `{ action, args }` và trả JSON đúng response của
action tương ứng. `server/src/schema.ts` (Drizzle) và `drizzle/*.sql` dùng
lại nguyên trạng được; phần cần viết lại là lớp `defineAction`/`ctx.db`
trong `actions.ts` — logic nghiệp vụ bên trong giữ nguyên.

**Kiểm tra kiểu:** `bun run typecheck` (tsc cho cả client và server) — cần
đã xử lý dependency `@hatch/space-sdk` như trên thì mới chạy được ngoài Muse.

## Âm thanh

333 clip trong `client/src/assets/audio/` đã kèm sẵn, không cần sinh lại.
`scripts/gen-audio.ts` chỉ chạy được trong môi trường Muse (gọi công cụ
tts đóng gói sẵn); câu sinh ngẫu nhiên (toán, đếm số) đọc bằng giọng của
thiết bị qua `speech.ts` sau khi chuẩn hoá ở `speechText.ts`.

## Về file assets/source-code.zip giữ chỗ

Nút "Tải source code" trong Góc bố mẹ tải chính file zip chứa source này.
Để source giải nén ra vẫn build được (App.tsx import file zip đó), bên
trong zip là một file giữ chỗ nhỏ thay vì bản zip lồng nhau. Muốn có bản
source mới nhất, tải lại từ trang đang chạy.
