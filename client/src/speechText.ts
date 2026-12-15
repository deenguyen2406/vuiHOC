// Chuẩn hoá văn bản trước khi đưa cho giọng đọc: viết số thành chữ,
// gọi tên chữ cái đúng cách lớp 1, bỏ emoji/ký hiệu mà máy hay đọc sai.

// Tên gọi chữ cái tiếng Việt (cách đọc ở lớp 1).
export const LETTER_NAMES: Record<string, string> = {
  a: "a",
  ă: "a dấu trăng",
  â: "a dấu mũ",
  b: "bê",
  c: "xê",
  d: "dê",
  đ: "đê",
  e: "e",
  ê: "e dấu mũ",
  g: "gờ",
  h: "hát",
  i: "i",
  k: "ca",
  l: "e lờ",
  m: "em mờ",
  n: "en nờ",
  o: "o",
  ô: "o dấu mũ",
  ơ: "o dấu móc",
  p: "pê",
  q: "quy",
  r: "e rờ",
  s: "ét sì",
  t: "tê",
  u: "u",
  ư: "u dấu móc",
  v: "vê",
  x: "ích xì",
  y: "y dài",
};

const UNITS = [
  "không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín",
];

/** Đọc số nguyên 0–9999 thành chữ tiếng Việt (mười lăm, hai mươi mốt, linh…). */
export function numberToVietnamese(n: number): string {
  if (!Number.isFinite(n) || n < 0 || n > 9999) return String(n);
  if (n < 10) return UNITS[n] as string;
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const unit = n % 10;
    const tensWord = tens === 1 ? "mười" : `${UNITS[tens]} mươi`;
    if (unit === 0) return tensWord;
    if (unit === 1) return tens === 1 ? "mười một" : `${tensWord} mốt`;
    if (unit === 4 && tens > 1) return `${tensWord} tư`;
    if (unit === 5) return `${tensWord} lăm`;
    return `${tensWord} ${UNITS[unit]}`;
  }
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rest = n % 100;
    if (rest === 0) return `${UNITS[hundreds]} trăm`;
    if (rest < 10) return `${UNITS[hundreds]} trăm linh ${UNITS[rest]}`;
    return `${UNITS[hundreds]} trăm ${numberToVietnamese(rest)}`;
  }
  const thousands = Math.floor(n / 1000);
  const rest = n % 1000;
  if (rest === 0) return `${UNITS[thousands]} nghìn`;
  if (rest < 100) return `${UNITS[thousands]} nghìn không trăm ${numberToVietnamese(rest)}`;
  return `${UNITS[thousands]} nghìn ${numberToVietnamese(rest)}`;
}

const EMOJI_RE =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{20E3}]/gu;

/** Biến câu hiển thị thành câu để đọc: số → chữ, chữ cái → tên gọi, bỏ emoji. */
export function normalizeForSpeech(text: string, lang: "vi" | "en"): string {
  let s = text.replace(EMOJI_RE, " ").replace(/\s+/g, " ").trim();
  if (lang === "en") return s;
  s = s
    .replace(/[“”«»]/g, "")
    .replace(/→/g, ", rồi ")
    .replace(/×/g, " nhân ")
    .replace(/÷/g, " chia ")
    .replace(/(\d)\s*\+\s*(\d)/g, "$1 cộng $2")
    .replace(/\+/g, " ghép với ")
    .replace(/=/g, " bằng ")
    .replace(/(\d)\s*-\s*(\d)/g, "$1 trừ $2")
    .replace(/\//g, " hoặc ")
    .replace(/%/g, " phần trăm")
    .replace(/[:;]/g, ",")
    .replace(/\.\.\./g, ".")
    .replace(/\s+/g, " ")
    .trim();
  // "chữ b" / "Chữ nào là chữ ă?" → gọi tên chữ cái.
  s = s.replace(
    /(chữ\s+)([a-zăâđêôơưA-Z])(?=$|[\s.,!?])/giu,
    (_m, prefix: string, ch: string) =>
      `${prefix}${LETTER_NAMES[ch.toLowerCase()] ?? ch}`,
  );
  // Chữ cái đứng một mình (mảnh ghép vần, đáp án…) cũng gọi tên.
  s = s.replace(
    /(^|[\s(])([bcdđghklmnpqrstvxăâêôơư])(?=$|[\s.,!?])/giu,
    (_m, prefix: string, ch: string) =>
      `${prefix}${LETTER_NAMES[ch.toLowerCase()] ?? ch}`,
  );
  // Số viết thành chữ để máy không đọc kiểu tiếng Anh.
  s = s.replace(/\d+/g, (digits) => numberToVietnamese(Number(digits)));
  return s.replace(/\s+/g, " ").trim();
}
