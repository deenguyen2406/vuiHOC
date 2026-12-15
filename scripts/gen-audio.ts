// Thu sẵn giọng đọc chuẩn cho các câu cố định (chữ cái, tiếng ghép, từ tiếng
// Anh, câu khen, câu hỏi cố định) bằng công cụ tts đóng gói sẵn, nén 40kbps,
// rồi sinh client/src/audioClips.ts ánh xạ "lang:câu" -> file mp3.
// Câu sinh ngẫu nhiên (toán, đếm…) vẫn đọc bằng giọng của thiết bị qua
// client/src/speech.ts sau khi chuẩn hoá ở speechText.ts.
// Chạy: bun scripts/gen-audio.ts   (bỏ qua clip đã có)
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import {
  EN_BANKS,
  EN_NUMBERS,
  LETTERS,
  PRAISE,
  SYLLABLES,
} from "../client/src/data";
import { normalizeForSpeech } from "../client/src/speechText";

const ROOT = join(import.meta.dir, "..");
const OUT_DIR = join(ROOT, "client/src/assets/audio");
mkdirSync(OUT_DIR, { recursive: true });

const VI_VOICE = "avocado_v2:vd3_vd2_r8_rep5k_3492_v068_28k_g5k"; // nữ, tiếng Việt
const EN_VOICE = "avocado_v2:MAI_01"; // Aria, nữ, tiếng Anh Mỹ

interface Clip {
  key: string; // "vi:<câu gốc>" | "en:<câu gốc>"
  lang: "vi" | "en";
  spoken: string; // câu đưa cho tts (đã chuẩn hoá)
}

const clips = new Map<string, Clip>();
function add(lang: "vi" | "en", text: string) {
  const key = `${lang}:${text}`;
  if (clips.has(key)) return;
  let spoken = normalizeForSpeech(text, lang);
  if (!/[.!?…]$/.test(spoken)) spoken += ".";
  clips.set(key, { key, lang, spoken });
}

// Chữ cái: mọi dạng câu cố định trong bài Tiếng Việt / Tập viết.
for (const { ch, word } of LETTERS) {
  add("vi", `Chữ ${ch}`);
  add("vi", `Chữ ${ch}. ${word}.`);
  add("vi", `Chữ nào là chữ ${ch}?`);
  add("vi", `Từ ${word} có chữ nào?`);
  add("vi", `Tô chữ ${ch}`);
}
// Chữ/số trong bài tập viết (gồm chữ hoa và chữ số).
for (const ch of "abcdeghikmnoôs tuvABCD0123456789".replace(" ", "")) {
  add("vi", `Tô chữ ${ch}`);
  add("vi", `Chữ nào là chữ ${ch}?`);
}
// Tiếng ghép vần.
for (const s of SYLLABLES) {
  add("vi", `Ghép thành tiếng ${s.word}`);
  add("vi", s.word);
  add("vi", `Thiếu mảnh nào để thành tiếng ${s.word}?`);
}
// Từ tiếng Anh + số tiếng Anh.
for (const bank of Object.values(EN_BANKS)) {
  for (const it of bank) add("en", it.en);
}
for (const it of EN_NUMBERS) add("en", it.en);
add("en", "What is this in English?");
// Câu khen / phản hồi cố định.
for (const p of PRAISE) add("vi", p);
add("vi", "Giỏi quá! Đúng rồi!");
add("vi", "Chưa đúng rồi. Bé thử lại nhé!");
// Câu hỏi cố định (không chứa số/biến) của các dạng bài.
for (const q of [
  "Nối chữ cái với từ đúng nhé",
  "Số nào lớn hơn?",
  "Số nào còn thiếu trong dãy?",
  "Nhóm nào nhiều hơn?",
  "Nhóm nào ít hơn?",
  "Xếp các số từ bé đến lớn",
  "Sắp xếp các bước rửa tay",
  "Sắp xếp buổi sáng của bé",
  "Sắp xếp các bước trồng cây",
  "Sắp xếp các bước pha sữa",
  "Sắp xếp các bước đi học",
  "Tô cánh hoa màu đỏ",
  "Tô lá màu xanh lá",
  "Tô mái nhà màu cam",
  "Tô thân nhà màu vàng",
  "Tô màu tự do nhé",
  "Tô bạn bướm nhé",
  "Tô quả táo nhé",
  "Hình nào tiếp theo?",
  "Hình nào khác loại?",
  "Bé có tất cả bao nhiêu xu?",
  "Đồng hồ chỉ mấy giờ?",
  "Xếp các ngày trong tuần",
  "Xếp các ngày cuối tuần",
  "Nghe hai nốt nhạc. Nốt sau cao hơn hay thấp hơn nốt trước?",
  "Nghe nhé! Có mấy tiếng trống?",
  "Giai điệu đi lên cao dần hay xuống thấp dần?",
  "Dùng các nút mũi tên đưa robot tới ngôi sao!",
  "Đưa robot tới ngôi sao nhé!",
  "Robot cần tới ngôi sao!",
  "Có tường chắn đường, bé đi vòng nhé!",
  "Tránh các ô tường màu xám nhé!",
  "Đưa robot về đích an toàn!",
  "Áp dụng thuật toán: đưa robot tới sao!",
  "Lật thẻ tìm các cặp giống nhau nhé!",
  "Tìm 4 cặp trái cây giống nhau!",
  "Thử thách: tìm 6 cặp giống nhau!",
]) add("vi", q);

function fileName(clip: Clip): string {
  const hash = createHash("sha1").update(clip.key).digest("hex").slice(0, 12);
  return `${clip.lang}-${hash}.mp3`;
}

function run(cmd: string, args: string[], stdin?: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["pipe", "pipe", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => (err += d));
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} exit ${code}: ${err.slice(-400)}`)),
    );
    child.stdin.end(stdin ?? "");
  });
}

async function render(clip: Clip): Promise<void> {
  const out = join(OUT_DIR, fileName(clip));
  if (existsSync(out)) return;
  const raw = `${out}.raw.mp3`;
  await run(
    "/opt/hatch/bin/tts",
    [
      "speak",
      "--voice", clip.lang === "vi" ? VI_VOICE : EN_VOICE,
      "--language", clip.lang,
      "--speed", clip.lang === "vi" ? "92" : "90",
      "--output", raw,
      "--text-stdin",
    ],
    clip.spoken,
  );
  await run("ffmpeg", [
    "-y", "-v", "error", "-i", raw,
    "-codec:a", "libmp3lame", "-b:a", "40k", "-ac", "1", "-ar", "24000",
    out,
  ]);
  await run("rm", ["-f", raw]);
}

const list = [...clips.values()].sort((a, b) => a.key.localeCompare(b.key));
console.log(`Tổng ${list.length} clip`);
let done = 0;
const queue = [...list];
async function worker() {
  for (;;) {
    const clip = queue.shift();
    if (!clip) return;
    await render(clip);
    done += 1;
    if (done % 25 === 0) console.log(`${done}/${list.length}`);
  }
}
await Promise.all(Array.from({ length: 8 }, worker));

const lines = list.map((clip, i) => {
  return { clip, varName: `clip${i}` };
});
const imports = lines
  .map(({ clip, varName }) => `import ${varName} from "./assets/audio/${fileName(clip)}";`)
  .join("\n");
const entries = lines
  .map(({ clip, varName }) => `  ${JSON.stringify(clip.key)}: ${varName},`)
  .join("\n");
writeFileSync(
  join(ROOT, "client/src/audioClips.ts"),
  `// Sinh tự động bởi scripts/gen-audio.ts — giọng đọc thu sẵn cho câu cố định.\n${imports}\n\nexport const AUDIO_CLIPS: Record<string, string> = {\n${entries}\n};\n`,
);
console.log("Đã ghi client/src/audioClips.ts");
