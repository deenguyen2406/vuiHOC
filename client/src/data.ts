// Nội dung học tập gốc tự biên soạn + bộ sinh câu hỏi theo mẫu.
// Bài học là dữ liệu tách khỏi engine: thêm bài mới = thêm dữ liệu ở đây.

export type Level = "mam" | "choi" | "lop1" | "lop2";

export const LEVELS: { id: Level; name: string; age: string; emoji: string }[] = [
  { id: "mam", name: "Mầm", age: "3–4 tuổi", emoji: "🌱" },
  { id: "choi", name: "Chồi", age: "5 tuổi", emoji: "🌿" },
  { id: "lop1", name: "Lớp 1", age: "6 tuổi", emoji: "🎒" },
  { id: "lop2", name: "Lớp 2", age: "7 tuổi", emoji: "🚀" },
];

export interface Opt {
  label: string;
  emoji?: string;
}

export type Question =
  | {
      kind: "learn";
      title: string;
      emoji: string;
      text: string;
      speak?: string;
      speakLang?: "vi" | "en";
    }
  | {
      kind: "choice";
      prompt: string;
      speak?: string;
      speakLang?: "vi" | "en";
      display?: string;
      clock?: { h: number; m: number };
      options: Opt[];
      answer: number;
      explain: string;
      hint: string;
    }
  | {
      kind: "order";
      prompt: string;
      speak?: string;
      items: string[];
      explain: string;
      hint: string;
    }
  | {
      kind: "match";
      prompt: string;
      speak?: string;
      pairs: { left: string; right: string }[];
      explain: string;
    }
  | { kind: "trace"; prompt: string; char: string; speak?: string }
  | {
      kind: "color";
      prompt: string;
      speak?: string;
      shape: "flower" | "house" | "fish" | "butterfly" | "apple";
      targetRegion: string;
      targetColorName: string;
      targetColor: string;
      free?: boolean;
    }
  | {
      kind: "robot";
      prompt: string;
      w: number;
      h: number;
      start: [number, number];
      goal: [number, number];
      walls: [number, number][];
    }
  | { kind: "memory"; prompt: string; emojis: string[] }
  | {
      kind: "tone";
      prompt: string;
      notes: number[]; // tần số Hz phát lần lượt
      options: Opt[];
      answer: number;
      explain: string;
      hint: string;
    };

export interface Lesson {
  id: string;
  title: string;
  emoji: string;
  desc: string;
  gen: (level: Level) => Question[];
}

export interface Subject {
  id: string;
  name: string;
  emoji: string;
  color: string; // màu chính của ô môn
  soft: string; // nền nhạt
  desc: string;
  lessons: Lesson[];
}

// ---------- tiện ích sinh câu hỏi ----------
export const rnd = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;
export const pick = <T,>(arr: readonly T[]): T =>
  arr[Math.floor(Math.random() * arr.length)] as T;
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i] as T;
    a[i] = a[j] as T;
    a[j] = t;
  }
  return a;
}
export const sample = <T,>(arr: readonly T[], n: number): T[] =>
  shuffle(arr).slice(0, Math.min(n, arr.length));

export const optCount = (level: Level) => (level === "mam" ? 3 : 4);
export const maxNum = (level: Level) =>
  level === "mam" ? 5 : level === "choi" ? 10 : level === "lop1" ? 20 : 100;

function numOptions(answer: number, level: Level, spread = 4): Opt[] {
  const set = new Set<number>([answer]);
  while (set.size < optCount(level)) {
    const v = answer + rnd(-spread, spread);
    if (v >= 0 && v !== answer) set.add(v);
  }
  return shuffle([...set]).map((n) => ({ label: String(n) }));
}

type ChoiceQ = Extract<Question, { kind: "choice" }>;

function choice(
  prompt: string,
  correct: Opt,
  wrongs: Opt[],
  level: Level,
  extra: Partial<ChoiceQ> = {},
): ChoiceQ {
  const options = shuffle([correct, ...sample(wrongs, optCount(level) - 1)]);
  return {
    kind: "choice",
    prompt,
    options,
    answer: options.indexOf(correct),
    explain: extra.explain ?? `Đáp án đúng là ${correct.emoji ?? ""} ${correct.label}.`,
    hint: extra.hint ?? "Bé nhìn kỹ lại một chút nhé!",
    ...extra,
  };
}

/** Câu hỏi nhận diện từ ngân hàng {name, emoji}: nhìn hình chọn tên hoặc ngược lại. */
function emojiQuiz(
  bank: readonly { name: string; emoji: string }[],
  level: Level,
  n: number,
  promptFor: (item: { name: string; emoji: string }) => string,
  reverse = false,
): Question[] {
  return sample(bank, n).map((item) => {
    const others = bank.filter((b) => b.name !== item.name);
    if (reverse) {
      return choice(
        promptFor(item),
        { label: item.name, emoji: item.emoji },
        others.map((o) => ({ label: o.name, emoji: o.emoji })),
        level,
        { speak: promptFor(item) },
      );
    }
    return choice(
      promptFor(item),
      { label: item.name },
      others.map((o) => ({ label: o.name })),
      level,
      { display: item.emoji, speak: promptFor(item) },
    );
  });
}

interface BankQ {
  q: string;
  options: string[];
  answer: number;
  explain: string;
  display?: string;
}
function bankQuiz(bank: readonly BankQ[], level: Level, n: number): Question[] {
  return sample(bank, n).map((b) => {
    const correct = { label: b.options[b.answer] as string };
    const wrongs = b.options
      .filter((_, i) => i !== b.answer)
      .map((label) => ({ label }));
    return choice(b.q, correct, wrongs, level, {
      explain: b.explain,
      display: b.display,
      speak: b.q,
    });
  });
}

// ---------- ngân hàng nội dung ----------
export const ANIMALS = [
  { name: "con mèo", emoji: "🐱", sound: "meo meo" },
  { name: "con chó", emoji: "🐶", sound: "gâu gâu" },
  { name: "con gà", emoji: "🐔", sound: "cục ta cục tác" },
  { name: "con vịt", emoji: "🦆", sound: "cạp cạp" },
  { name: "con bò", emoji: "🐮", sound: "ụm bò" },
  { name: "con heo", emoji: "🐷", sound: "ủn ỉn" },
  { name: "con thỏ", emoji: "🐰", sound: "nhảy lò cò" },
  { name: "con voi", emoji: "🐘", sound: "vòi dài" },
  { name: "con khỉ", emoji: "🐵", sound: "khẹc khẹc" },
  { name: "con cá", emoji: "🐠", sound: "bơi dưới nước" },
  { name: "con chim", emoji: "🐦", sound: "hót líu lo" },
  { name: "con ong", emoji: "🐝", sound: "vo ve" },
  { name: "con bướm", emoji: "🦋", sound: "bay dập dờn" },
  { name: "con rùa", emoji: "🐢", sound: "đi chậm rãi" },
  { name: "con ếch", emoji: "🐸", sound: "ộp ộp" },
  { name: "con gấu", emoji: "🐻", sound: "gầm gừ" },
  { name: "con sư tử", emoji: "🦁", sound: "gầm vang" },
  { name: "con ngựa", emoji: "🐴", sound: "hí hí" },
] as const;

export const FRUITS = [
  { name: "quả táo", emoji: "🍎" },
  { name: "quả chuối", emoji: "🍌" },
  { name: "quả cam", emoji: "🍊" },
  { name: "quả dâu", emoji: "🍓" },
  { name: "quả nho", emoji: "🍇" },
  { name: "quả dưa hấu", emoji: "🍉" },
  { name: "quả xoài", emoji: "🥭" },
  { name: "quả dứa", emoji: "🍍" },
  { name: "quả lê", emoji: "🍐" },
  { name: "quả đào", emoji: "🍑" },
  { name: "quả chanh", emoji: "🍋" },
  { name: "quả kiwi", emoji: "🥝" },
] as const;

const VEHICLES = [
  { name: "xe đạp", emoji: "🚲" },
  { name: "ô tô", emoji: "🚗" },
  { name: "xe buýt", emoji: "🚌" },
  { name: "tàu hỏa", emoji: "🚂" },
  { name: "máy bay", emoji: "✈️" },
  { name: "thuyền", emoji: "⛵" },
  { name: "xe máy", emoji: "🏍️" },
  { name: "xe cứu hỏa", emoji: "🚒" },
  { name: "xe cứu thương", emoji: "🚑" },
  { name: "trực thăng", emoji: "🚁" },
] as const;

export const LETTERS: { ch: string; word: string; emoji: string }[] = [
  { ch: "a", word: "cá", emoji: "🐠" },
  { ch: "ă", word: "măng", emoji: "🎋" },
  { ch: "â", word: "mây", emoji: "☁️" },
  { ch: "b", word: "bò", emoji: "🐮" },
  { ch: "c", word: "cua", emoji: "🦀" },
  { ch: "d", word: "dê", emoji: "🐐" },
  { ch: "đ", word: "đèn", emoji: "💡" },
  { ch: "e", word: "me", emoji: "🌿" },
  { ch: "ê", word: "lê", emoji: "🍐" },
  { ch: "g", word: "gà", emoji: "🐔" },
  { ch: "h", word: "hoa", emoji: "🌸" },
  { ch: "i", word: "bi", emoji: "🔮" },
  { ch: "k", word: "kem", emoji: "🍦" },
  { ch: "l", word: "lá", emoji: "🍃" },
  { ch: "m", word: "mèo", emoji: "🐱" },
  { ch: "n", word: "nắng", emoji: "☀️" },
  { ch: "o", word: "bò", emoji: "🐮" },
  { ch: "ô", word: "cô", emoji: "👩‍🏫" },
  { ch: "ơ", word: "mơ", emoji: "🍑" },
  { ch: "p", word: "pin", emoji: "🔋" },
  { ch: "q", word: "quà", emoji: "🎁" },
  { ch: "r", word: "rùa", emoji: "🐢" },
  { ch: "s", word: "sao", emoji: "⭐" },
  { ch: "t", word: "táo", emoji: "🍎" },
  { ch: "u", word: "đu đủ", emoji: "🍈" },
  { ch: "ư", word: "sư tử", emoji: "🦁" },
  { ch: "v", word: "vịt", emoji: "🦆" },
  { ch: "x", word: "xe", emoji: "🚗" },
  { ch: "y", word: "y tá", emoji: "👩‍⚕️" },
];

export const SYLLABLES: { word: string; parts: string[]; emoji: string }[] = [
  { word: "bà", parts: ["b", "à"], emoji: "👵" },
  { word: "cá", parts: ["c", "á"], emoji: "🐠" },
  { word: "gà", parts: ["g", "à"], emoji: "🐔" },
  { word: "mẹ", parts: ["m", "ẹ"], emoji: "👩" },
  { word: "bé", parts: ["b", "é"], emoji: "🧒" },
  { word: "cô", parts: ["c", "ô"], emoji: "👩‍🏫" },
  { word: "chó", parts: ["ch", "ó"], emoji: "🐶" },
  { word: "mèo", parts: ["m", "èo"], emoji: "🐱" },
  { word: "hoa", parts: ["h", "oa"], emoji: "🌸" },
  { word: "quả", parts: ["qu", "ả"], emoji: "🍎" },
  { word: "sữa", parts: ["s", "ữa"], emoji: "🥛" },
  { word: "bánh", parts: ["b", "ánh"], emoji: "🍰" },
  { word: "sách", parts: ["s", "ách"], emoji: "📚" },
  { word: "trường", parts: ["tr", "ường"], emoji: "🏫" },
  { word: "nắng", parts: ["n", "ắng"], emoji: "☀️" },
  { word: "mưa", parts: ["m", "ưa"], emoji: "🌧️" },
  { word: "bướm", parts: ["b", "ướm"], emoji: "🦋" },
  { word: "thỏ", parts: ["th", "ỏ"], emoji: "🐰" },
  { word: "voi", parts: ["v", "oi"], emoji: "🐘" },
  { word: "kẹo", parts: ["k", "ẹo"], emoji: "🍬" },
];

export const EN_BANKS: Record<string, { en: string; vi: string; emoji: string }[]> = {
  animals: [
    { en: "cat", vi: "con mèo", emoji: "🐱" },
    { en: "dog", vi: "con chó", emoji: "🐶" },
    { en: "bird", vi: "con chim", emoji: "🐦" },
    { en: "fish", vi: "con cá", emoji: "🐠" },
    { en: "rabbit", vi: "con thỏ", emoji: "🐰" },
    { en: "elephant", vi: "con voi", emoji: "🐘" },
    { en: "monkey", vi: "con khỉ", emoji: "🐵" },
    { en: "duck", vi: "con vịt", emoji: "🦆" },
  ],
  colors: [
    { en: "red", vi: "màu đỏ", emoji: "🔴" },
    { en: "blue", vi: "màu xanh dương", emoji: "🔵" },
    { en: "yellow", vi: "màu vàng", emoji: "🟡" },
    { en: "green", vi: "màu xanh lá", emoji: "🟢" },
    { en: "orange", vi: "màu cam", emoji: "🟠" },
    { en: "purple", vi: "màu tím", emoji: "🟣" },
    { en: "pink", vi: "màu hồng", emoji: "🌸" },
    { en: "black", vi: "màu đen", emoji: "⚫" },
  ],
  fruits: [
    { en: "apple", vi: "quả táo", emoji: "🍎" },
    { en: "banana", vi: "quả chuối", emoji: "🍌" },
    { en: "orange", vi: "quả cam", emoji: "🍊" },
    { en: "grape", vi: "quả nho", emoji: "🍇" },
    { en: "strawberry", vi: "quả dâu", emoji: "🍓" },
    { en: "watermelon", vi: "quả dưa hấu", emoji: "🍉" },
    { en: "mango", vi: "quả xoài", emoji: "🥭" },
    { en: "lemon", vi: "quả chanh", emoji: "🍋" },
  ],
  family: [
    { en: "mother", vi: "mẹ", emoji: "👩" },
    { en: "father", vi: "bố", emoji: "👨" },
    { en: "sister", vi: "chị/em gái", emoji: "👧" },
    { en: "brother", vi: "anh/em trai", emoji: "👦" },
    { en: "grandmother", vi: "bà", emoji: "👵" },
    { en: "grandfather", vi: "ông", emoji: "👴" },
    { en: "baby", vi: "em bé", emoji: "👶" },
  ],
  body: [
    { en: "eye", vi: "mắt", emoji: "👁️" },
    { en: "nose", vi: "mũi", emoji: "👃" },
    { en: "mouth", vi: "miệng", emoji: "👄" },
    { en: "ear", vi: "tai", emoji: "👂" },
    { en: "hand", vi: "bàn tay", emoji: "✋" },
    { en: "foot", vi: "bàn chân", emoji: "🦶" },
    { en: "hair", vi: "tóc", emoji: "💇" },
    { en: "tooth", vi: "răng", emoji: "🦷" },
  ],
  school: [
    { en: "book", vi: "quyển sách", emoji: "📚" },
    { en: "pen", vi: "cái bút", emoji: "🖊️" },
    { en: "pencil", vi: "bút chì", emoji: "✏️" },
    { en: "bag", vi: "cái cặp", emoji: "🎒" },
    { en: "ruler", vi: "cái thước", emoji: "📏" },
    { en: "desk", vi: "bàn học", emoji: "🪑" },
    { en: "teacher", vi: "cô giáo", emoji: "👩‍🏫" },
    { en: "school", vi: "trường học", emoji: "🏫" },
  ],
};

export const EN_NUMBERS = [
  { en: "one", n: 1 }, { en: "two", n: 2 }, { en: "three", n: 3 },
  { en: "four", n: 4 }, { en: "five", n: 5 }, { en: "six", n: 6 },
  { en: "seven", n: 7 }, { en: "eight", n: 8 }, { en: "nine", n: 9 },
  { en: "ten", n: 10 },
];

function enLesson(bankKey: string, listenOnly = false): (level: Level) => Question[] {
  return (level) => {
    const bank = EN_BANKS[bankKey] ?? [];
    const items = sample(bank, 6);
    const learn: Question[] = items.slice(0, 2).map((it) => ({
      kind: "learn",
      title: it.en,
      emoji: it.emoji,
      text: `${it.en} nghĩa là ${it.vi}. Bé đọc theo nhé!`,
      speak: it.en,
      speakLang: "en",
    }));
    const qs = items.map((it, i) => {
      const others = bank.filter((b) => b.en !== it.en);
      if (listenOnly || i % 2 === 0) {
        // Nghe tiếng Anh, chọn hình
        return choice(
          "Nghe và chọn hình đúng nhé!",
          { label: it.vi, emoji: it.emoji },
          others.map((o) => ({ label: o.vi, emoji: o.emoji })),
          level,
          {
            speak: it.en,
            speakLang: "en",
            explain: `"${it.en}" nghĩa là ${it.vi}.`,
            hint: "Bấm nút loa nghe lại nhé!",
          },
        );
      }
      return choice(
        `${it.emoji} ${it.vi} tiếng Anh là gì?`,
        { label: it.en },
        others.map((o) => ({ label: o.en })),
        level,
        { speak: `What is this in English?`, speakLang: "en", explain: `${it.vi} là "${it.en}".` },
      );
    });
    return [...learn, ...qs];
  };
}

// ---------- các ngân hàng câu hỏi kiến thức (gốc) ----------
const SCIENCE_Q: BankQ[] = [
  { q: "Con vật nào đẻ trứng?", options: ["Con gà", "Con mèo", "Con chó", "Con bò"], answer: 0, explain: "Gà đẻ trứng, còn mèo, chó, bò sinh con." },
  { q: "Cây cần gì để lớn lên?", options: ["Nước và ánh nắng", "Kẹo ngọt", "Đồ chơi", "Tivi"], answer: 0, explain: "Cây cần nước, ánh nắng và không khí." },
  { q: "Mặt trời mọc ở hướng nào?", options: ["Hướng đông", "Hướng tây", "Hướng bắc", "Hướng nam"], answer: 0, explain: "Mặt trời mọc ở hướng đông, lặn ở hướng tây." },
  { q: "Khi trời mưa, bé nên mang theo gì?", options: ["Ô (dù)", "Kính bơi", "Ván trượt", "Diều"], answer: 0, explain: "Ô giúp bé không bị ướt khi trời mưa." },
  { q: "Con vật nào sống dưới nước?", options: ["Con cá", "Con gà", "Con thỏ", "Con mèo"], answer: 0, explain: "Cá sống và bơi dưới nước." },
  { q: "Bộ phận nào giúp bé nhìn thấy?", options: ["Mắt", "Tai", "Mũi", "Tay"], answer: 0, explain: "Mắt giúp bé nhìn mọi vật." },
  { q: "Nước đá để ngoài nắng sẽ thành gì?", options: ["Nước lỏng", "Lửa", "Cát", "Khói"], answer: 0, explain: "Đá gặp nóng sẽ tan thành nước." },
  { q: "Ban đêm trên trời bé thấy gì?", options: ["Mặt trăng và sao", "Mặt trời", "Cầu vồng", "Mây mưa"], answer: 0, explain: "Ban đêm có mặt trăng và các ngôi sao." },
  { q: "Con ong làm ra gì ngọt?", options: ["Mật ong", "Sữa", "Đường cát", "Nước cam"], answer: 0, explain: "Ong hút mật hoa làm thành mật ong." },
  { q: "Hạt giống gieo xuống đất sẽ mọc thành gì?", options: ["Cây non", "Con gà", "Ngôi nhà", "Cục đá"], answer: 0, explain: "Hạt nảy mầm thành cây non." },
  { q: "Cái gì giúp bé nghe được tiếng chim hót?", options: ["Tai", "Mắt", "Miệng", "Chân"], answer: 0, explain: "Tai giúp bé nghe mọi âm thanh." },
  { q: "Trời lạnh, bé nên mặc gì?", options: ["Áo ấm", "Áo bơi", "Quần đùi", "Mũ tắm"], answer: 0, explain: "Áo ấm giữ cơ thể không bị lạnh." },
];

const LIFE_Q: BankQ[] = [
  { q: "Trước khi ăn, bé cần làm gì?", options: ["Rửa tay sạch", "Chơi đất", "Ngủ một giấc", "Xem tivi"], answer: 0, explain: "Rửa tay sạch giúp bé không bị đau bụng." },
  { q: "Bé đánh răng khi nào?", options: ["Sáng và tối trước khi ngủ", "Chỉ khi đau răng", "Một tuần một lần", "Không cần đánh"], answer: 0, explain: "Đánh răng sáng và tối để răng chắc khỏe." },
  { q: "Khi bạn ngã đau, bé nên làm gì?", options: ["Đỡ bạn dậy và gọi người lớn", "Cười bạn", "Chạy đi chơi", "Giành đồ chơi"], answer: 0, explain: "Giúp đỡ bạn là việc làm tốt." },
  { q: "Gặp người lạ cho kẹo, bé nên làm gì?", options: ["Không nhận và báo người lớn", "Nhận và đi theo", "Ăn ngay", "Giấu bố mẹ"], answer: 0, explain: "Không nhận đồ và không đi theo người lạ." },
  { q: "Đồ chơi chơi xong, bé làm gì?", options: ["Cất gọn vào chỗ cũ", "Vứt lung tung", "Giấu dưới gầm giường", "Đập vỡ"], answer: 0, explain: "Cất đồ gọn gàng là thói quen tốt." },
  { q: "Khi muốn nói chuyện trong lớp, bé làm gì?", options: ["Giơ tay xin phép", "Hét thật to", "Đứng lên bàn", "Chạy lên bảng"], answer: 0, explain: "Giơ tay là cách lịch sự trong lớp." },
  { q: "Bé nên nói gì khi nhận quà?", options: ["Con cảm ơn ạ", "Không nói gì", "Chê quà xấu", "Đòi thêm nữa"], answer: 0, explain: "Nói cảm ơn là bé ngoan, lễ phép." },
  { q: "Khi ho hoặc hắt hơi, bé làm gì?", options: ["Che miệng bằng khuỷu tay", "Ho vào mặt bạn", "Không che gì cả", "La thật to"], answer: 0, explain: "Che miệng giúp không lây bệnh cho bạn." },
  { q: "Ổ điện có nguy hiểm không?", options: ["Có, bé không được chạm vào", "Không, sờ thoải mái", "Chọc que vào được", "Đổ nước vào được"], answer: 0, explain: "Điện rất nguy hiểm, bé tránh xa ổ điện." },
  { q: "Trước khi đi ngủ, bé nên làm gì?", options: ["Đánh răng, đi vệ sinh", "Uống nước ngọt", "Chạy nhảy thật nhiều", "Xem điện thoại"], answer: 0, explain: "Chuẩn bị sạch sẽ giúp bé ngủ ngon." },
];

const GEO_Q: BankQ[] = [
  { q: "Thủ đô của Việt Nam là thành phố nào?", options: ["Hà Nội", "Huế", "Đà Nẵng", "Cần Thơ"], answer: 0, explain: "Hà Nội là thủ đô của Việt Nam." },
  { q: "Lá cờ Việt Nam có màu gì?", options: ["Đỏ với ngôi sao vàng", "Xanh với mặt trăng", "Trắng với sọc đen", "Vàng với chấm đỏ"], answer: 0, explain: "Cờ đỏ sao vàng là cờ của Việt Nam." },
  { q: "Thành phố nào được gọi là thành phố mang tên Bác?", options: ["Thành phố Hồ Chí Minh", "Hà Nội", "Hải Phòng", "Nha Trang"], answer: 0, explain: "Đó là Thành phố Hồ Chí Minh." },
  { q: "Biển giúp ngư dân làm nghề gì?", options: ["Đánh bắt cá", "Trồng lúa", "Leo núi", "Đào vàng"], answer: 0, explain: "Ngư dân ra biển đánh bắt cá." },
  { q: "Nơi nào có nhiều núi cao và ruộng bậc thang?", options: ["Vùng núi phía Bắc", "Đồng bằng sông Cửu Long", "Bãi biển", "Thành phố"], answer: 0, explain: "Vùng núi phía Bắc có ruộng bậc thang rất đẹp." },
  { q: "Sông nào dài nhất Việt Nam?", options: ["Sông Mê Kông", "Sông Hồng", "Sông Hương", "Sông Sài Gòn"], answer: 0, explain: "Sông Mê Kông là sông dài nhất chảy qua Việt Nam." },
  { q: "Vịnh nào của Việt Nam nổi tiếng thế giới?", options: ["Vịnh Hạ Long", "Vịnh Tokyo", "Vịnh Mexico", "Vịnh Bengal"], answer: 0, explain: "Vịnh Hạ Long có nhiều đảo đá rất đẹp." },
  { q: "Việt Nam nằm ở châu lục nào?", options: ["Châu Á", "Châu Âu", "Châu Phi", "Châu Mỹ"], answer: 0, explain: "Việt Nam thuộc châu Á." },
];

const TRAFFIC_Q: BankQ[] = [
  { q: "Đèn đỏ bật sáng, bé phải làm gì?", options: ["Dừng lại", "Chạy qua nhanh", "Nhảy múa", "Bấm còi"], answer: 0, explain: "Đèn đỏ là dừng lại.", display: "🔴" },
  { q: "Đèn xanh bật sáng nghĩa là gì?", options: ["Được đi", "Dừng lại", "Quay đầu", "Ngủ một chút"], answer: 0, explain: "Đèn xanh là được đi.", display: "🟢" },
  { q: "Khi đi xe máy cùng bố mẹ, bé đội gì?", options: ["Mũ bảo hiểm", "Mũ len", "Mũ tắm", "Không đội gì"], answer: 0, explain: "Mũ bảo hiểm bảo vệ đầu của bé.", display: "⛑️" },
  { q: "Bé qua đường ở đâu an toàn nhất?", options: ["Vạch kẻ đường cho người đi bộ", "Giữa ngã tư", "Chỗ xe chạy nhanh", "Sau xe tải"], answer: 0, explain: "Qua đường ở vạch kẻ và nhìn hai phía." },
  { q: "Trước khi qua đường, bé làm gì?", options: ["Nhìn trái, nhìn phải", "Nhắm mắt chạy", "Chơi điện thoại", "Đeo tai nghe"], answer: 0, explain: "Nhìn hai phía để chắc chắn không có xe." },
  { q: "Xe cứu hỏa có màu gì và kêu thế nào?", options: ["Màu đỏ, còi hú to", "Màu xanh, im lặng", "Màu vàng, hát nhạc", "Màu tím, kêu meo"], answer: 0, explain: "Xe cứu hỏa màu đỏ, hú còi để xin đường.", display: "🚒" },
  { q: "Bé đi bộ nên đi ở đâu?", options: ["Trên vỉa hè", "Giữa lòng đường", "Trên nóc xe", "Dưới cống"], answer: 0, explain: "Vỉa hè là chỗ an toàn cho người đi bộ." },
  { q: "Đèn vàng bật sáng nghĩa là gì?", options: ["Đi chậm, chuẩn bị dừng", "Chạy thật nhanh", "Được ngủ", "Quay vòng tròn"], answer: 0, explain: "Đèn vàng nhắc bé đi chậm lại.", display: "🟡" },
];

const NATURE_Q: BankQ[] = [
  { q: "Mùa nào trời lạnh nhất?", options: ["Mùa đông", "Mùa hè", "Mùa thu", "Mùa xuân"], answer: 0, explain: "Mùa đông trời lạnh, bé mặc áo ấm." },
  { q: "Mùa hè bé thường thích làm gì?", options: ["Đi bơi, ăn kem", "Mặc áo bông", "Đắp chăn dày", "Sưởi lửa"], answer: 0, explain: "Mùa hè nóng, đi bơi rất mát." },
  { q: "Tết Nguyên đán vào mùa nào?", options: ["Mùa xuân", "Mùa hè", "Mùa thu", "Mùa đông"], answer: 0, explain: "Tết đến vào mùa xuân, hoa đào hoa mai nở." },
  { q: "Bé bỏ rác vào đâu?", options: ["Thùng rác", "Sông hồ", "Sân trường", "Gầm bàn"], answer: 0, explain: "Bỏ rác đúng chỗ giữ môi trường sạch." },
  { q: "Trồng thêm cây xanh giúp gì?", options: ["Không khí trong lành", "Trời mưa to hơn", "Đường đông hơn", "Nắng gắt hơn"], answer: 0, explain: "Cây xanh lọc không khí và cho bóng mát." },
  { q: "Con vật nào ngủ đông?", options: ["Con gấu", "Con gà", "Con cá", "Con ong"], answer: 0, explain: "Gấu ngủ suốt mùa đông lạnh." },
  { q: "Sau cơn mưa, trên trời thường có gì đẹp?", options: ["Cầu vồng", "Tuyết", "Sấm sét", "Bão cát"], answer: 0, explain: "Cầu vồng bảy màu hiện sau mưa nắng.", display: "🌈" },
  { q: "Lá cây mùa thu thường chuyển màu gì?", options: ["Vàng và đỏ", "Xanh dương", "Tím đen", "Trắng tinh"], answer: 0, explain: "Lá thu vàng rụng đầy sân." },
];

const SPORTS = [
  { name: "bóng đá", emoji: "⚽" },
  { name: "bơi lội", emoji: "🏊" },
  { name: "chạy bộ", emoji: "🏃" },
  { name: "đạp xe", emoji: "🚴" },
  { name: "cầu lông", emoji: "🏸" },
  { name: "bóng rổ", emoji: "🏀" },
  { name: "nhảy dây", emoji: "🪢" },
  { name: "võ thuật", emoji: "🥋" },
  { name: "trượt patin", emoji: "🛼" },
  { name: "leo núi", emoji: "🧗" },
] as const;

const INSTRUMENTS = [
  { name: "đàn piano", emoji: "🎹" },
  { name: "ghi-ta", emoji: "🎸" },
  { name: "trống", emoji: "🥁" },
  { name: "kèn trumpet", emoji: "🎺" },
  { name: "đàn violin", emoji: "🎻" },
  { name: "sáo", emoji: "🪈" },
  { name: "micro hát", emoji: "🎤" },
  { name: "đàn organ", emoji: "🎹" },
] as const;

const COLORS = [
  { name: "màu đỏ", emoji: "🔴", hex: "#ef4444" },
  { name: "màu xanh dương", emoji: "🔵", hex: "#3b82f6" },
  { name: "màu vàng", emoji: "🟡", hex: "#facc15" },
  { name: "màu xanh lá", emoji: "🟢", hex: "#22c55e" },
  { name: "màu cam", emoji: "🟠", hex: "#f97316" },
  { name: "màu tím", emoji: "🟣", hex: "#a855f7" },
  { name: "màu hồng", emoji: "🩷", hex: "#ec4899" },
  { name: "màu nâu", emoji: "🟤", hex: "#92400e" },
] as const;

const SHAPES = [
  { name: "hình tròn", emoji: "⭕" },
  { name: "hình vuông", emoji: "🟦" },
  { name: "hình tam giác", emoji: "🔺" },
  { name: "hình chữ nhật", emoji: "▭" },
  { name: "hình ngôi sao", emoji: "⭐" },
  { name: "hình trái tim", emoji: "❤️" },
  { name: "hình thoi", emoji: "🔷" },
  { name: "hình oval", emoji: "🥚" },
] as const;

// ---------- truyện ngắn gốc ----------
interface Story {
  id: string;
  title: string;
  emoji: string;
  pages: string[];
  questions: BankQ[];
  words: { word: string; emoji: string }[];
}
const STORIES: Story[] = [
  {
    id: "tho-rua",
    title: "Thỏ và Rùa chạy thi",
    emoji: "🐰",
    pages: [
      "Một hôm, Thỏ khoe mình chạy nhanh nhất rừng. Rùa chậm rãi nói: “Mình thi chạy với bạn nhé!”",
      "Thỏ chạy vút đi, thấy Rùa còn xa nên nằm ngủ dưới gốc cây. Rùa cứ bước từng bước, không dừng lại.",
      "Khi Thỏ tỉnh dậy, Rùa đã về đích rồi! Thỏ học được bài học: chăm chỉ và kiên trì sẽ thắng.",
    ],
    questions: [
      { q: "Ai thắng cuộc thi chạy?", options: ["Rùa", "Thỏ", "Cả hai hòa", "Không ai"], answer: 0, explain: "Rùa kiên trì nên về đích trước." },
      { q: "Thỏ làm gì giữa đường?", options: ["Nằm ngủ", "Ăn cà rốt", "Bơi qua sông", "Leo cây"], answer: 0, explain: "Thỏ chủ quan nên nằm ngủ." },
      { q: "Bài học của truyện là gì?", options: ["Kiên trì sẽ thành công", "Ngủ nhiều là tốt", "Chạy nhanh nhất thắng", "Không nên thi"], answer: 0, explain: "Chăm chỉ, kiên trì thì sẽ thành công." },
      { q: "Rùa đi như thế nào?", options: ["Chậm mà không dừng", "Nhanh như gió", "Bay trên trời", "Nhảy lò cò"], answer: 0, explain: "Rùa bước từng bước, không bỏ cuộc." },
    ],
    words: [
      { word: "thỏ", emoji: "🐰" },
      { word: "rùa", emoji: "🐢" },
      { word: "cây", emoji: "🌳" },
    ],
  },
  {
    id: "kien-ve",
    title: "Kiến chăm chỉ và Ve sầu",
    emoji: "🐜",
    pages: [
      "Mùa hè nắng đẹp, Kiến tha từng hạt gạo về tổ. Ve sầu ngồi trên cây hát cả ngày.",
      "Mùa đông lạnh đến, Ve sầu đói và rét. Kiến chia sẻ thức ăn và nói: “Mùa hè mình cùng chuẩn bị nhé!”",
      "Từ đó, Ve sầu vừa hát vừa giúp Kiến làm việc. Cả hai trở thành đôi bạn tốt.",
    ],
    questions: [
      { q: "Mùa hè Kiến làm gì?", options: ["Tha gạo về tổ", "Hát cả ngày", "Đi ngủ", "Đi bơi"], answer: 0, explain: "Kiến chăm chỉ dự trữ thức ăn." },
      { q: "Mùa đông ai bị đói?", options: ["Ve sầu", "Kiến", "Cả hai", "Không ai"], answer: 0, explain: "Ve sầu không chuẩn bị nên bị đói." },
      { q: "Kiến đối xử với Ve sầu thế nào?", options: ["Chia sẻ thức ăn", "Đuổi đi", "Cười chê", "Giấu thức ăn"], answer: 0, explain: "Kiến tốt bụng chia sẻ với bạn." },
      { q: "Bài học của truyện là gì?", options: ["Chăm chỉ và biết chia sẻ", "Chỉ nên hát", "Ngủ đông là tốt", "Không cần bạn"], answer: 0, explain: "Chăm chỉ làm việc và chia sẻ với bạn." },
    ],
    words: [
      { word: "kiến", emoji: "🐜" },
      { word: "gạo", emoji: "🍚" },
      { word: "cây", emoji: "🌳" },
    ],
  },
  {
    id: "ca-vang",
    title: "Cá vàng nhỏ dũng cảm",
    emoji: "🐠",
    pages: [
      "Cá Vàng Nhỏ sống trong hồ nước trong xanh cùng mẹ. Một hôm, dòng nước cuốn bạn ấy ra xa.",
      "Cá Vàng Nhỏ sợ lắm nhưng nhớ lời mẹ: “Cứ bơi theo ánh nắng, con sẽ về nhà.”",
      "Bạn ấy bơi mãi, bơi mãi và cuối cùng về tới hồ. Mẹ ôm Cá Vàng Nhỏ vào lòng.",
    ],
    questions: [
      { q: "Cá Vàng Nhỏ sống ở đâu?", options: ["Hồ nước", "Trên cây", "Trong hang", "Trên núi"], answer: 0, explain: "Cá sống trong hồ nước trong xanh." },
      { q: "Mẹ dặn Cá Vàng Nhỏ điều gì?", options: ["Bơi theo ánh nắng", "Ngủ yên một chỗ", "Kêu thật to", "Trốn dưới đá"], answer: 0, explain: "Bơi theo ánh nắng sẽ về nhà." },
      { q: "Cá Vàng Nhỏ có dũng cảm không?", options: ["Có, bạn ấy tự bơi về", "Không, bạn ấy khóc mãi", "Bạn ấy bỏ cuộc", "Bạn ấy đi lạc"], answer: 0, explain: "Bạn ấy dũng cảm tự tìm đường về." },
      { q: "Cuối truyện, Cá Vàng Nhỏ ở đâu?", options: ["Về nhà với mẹ", "Ở biển xa", "Trên bờ cát", "Trong bể cá"], answer: 0, explain: "Bạn ấy về tới hồ với mẹ." },
    ],
    words: [
      { word: "cá", emoji: "🐠" },
      { word: "nắng", emoji: "☀️" },
      { word: "mẹ", emoji: "👩" },
    ],
  },
  {
    id: "ga-con",
    title: "Gà con tìm mẹ",
    emoji: "🐣",
    pages: [
      "Gà Con mới nở, lon ton đi tìm mẹ. Bạn ấy gặp Vịt: “Cô có phải mẹ cháu không?” Vịt lắc đầu.",
      "Gà Con gặp Mèo, Mèo cũng lắc đầu. Rồi Gà Con nghe tiếng “cục ta cục tác” quen thuộc.",
      "Đó là mẹ Gà! Mẹ dang cánh ôm Gà Con. Gà Con vui quá kêu “chiếp chiếp!”",
    ],
    questions: [
      { q: "Gà Con đi tìm ai?", options: ["Mẹ", "Bố", "Bạn vịt", "Quả trứng"], answer: 0, explain: "Gà Con tìm mẹ của mình." },
      { q: "Gà Con gặp những ai trước?", options: ["Vịt và Mèo", "Chó và Bò", "Thỏ và Rùa", "Ong và Bướm"], answer: 0, explain: "Gà Con gặp Vịt rồi gặp Mèo." },
      { q: "Mẹ Gà kêu thế nào?", options: ["Cục ta cục tác", "Meo meo", "Gâu gâu", "Cạp cạp"], answer: 0, explain: "Gà mẹ kêu cục ta cục tác." },
      { q: "Gà Con kêu thế nào?", options: ["Chiếp chiếp", "Ụm bò", "ợp ộp", "Vo ve"], answer: 0, explain: "Gà con kêu chiếp chiếp." },
    ],
    words: [
      { word: "gà", emoji: "🐔" },
      { word: "vịt", emoji: "🦆" },
      { word: "mèo", emoji: "🐱" },
    ],
  },
  {
    id: "cay-tao",
    title: "Cây táo của bé Na",
    emoji: "🍎",
    pages: [
      "Bé Na gieo một hạt táo nhỏ xuống đất và tưới nước mỗi ngày.",
      "Hạt nảy mầm thành cây non. Na bắt sâu, nhổ cỏ và nói chuyện với cây mỗi sáng.",
      "Một năm sau, cây ra quả táo đỏ mọng. Na hái táo chia cho cả nhà và các bạn.",
    ],
    questions: [
      { q: "Bé Na gieo hạt gì?", options: ["Hạt táo", "Hạt cam", "Hạt đậu", "Hạt hoa"], answer: 0, explain: "Na gieo hạt táo nhỏ." },
      { q: "Na chăm cây bằng cách nào?", options: ["Tưới nước, bắt sâu", "Để mặc cây", "Nhổ cây lên", "Che nắng cây"], answer: 0, explain: "Na tưới nước và chăm cây mỗi ngày." },
      { q: "Cây cho quả màu gì?", options: ["Đỏ mọng", "Xanh dương", "Tím đen", "Trắng"], answer: 0, explain: "Quả táo chín đỏ mọng." },
      { q: "Na làm gì với táo?", options: ["Chia cho mọi người", "Ăn một mình", "Vứt đi", "Giấu kín"], answer: 0, explain: "Na biết chia sẻ với cả nhà và bạn bè." },
    ],
    words: [
      { word: "táo", emoji: "🍎" },
      { word: "cây", emoji: "🌳" },
      { word: "nước", emoji: "💧" },
    ],
  },
  {
    id: "den-do",
    title: "Bạn đèn giao thông",
    emoji: "🚦",
    pages: [
      "Ở ngã tư có bạn Đèn Giao Thông với ba màu mắt: đỏ, vàng, xanh.",
      "Mắt đỏ sáng: mọi xe dừng lại. Mắt xanh sáng: xe được đi. Mắt vàng nhắc: đi chậm thôi!",
      "Nhờ bạn Đèn, ngã tư luôn an toàn. Các bạn nhỏ qua đường nhớ nhìn đèn nhé!",
    ],
    questions: [
      { q: "Đèn đỏ sáng thì xe làm gì?", options: ["Dừng lại", "Đi nhanh", "Quay đầu", "Bấm còi"], answer: 0, explain: "Đèn đỏ là dừng lại." },
      { q: "Đèn xanh sáng thì sao?", options: ["Được đi", "Dừng lại", "Ngủ một chút", "Đi lùi"], answer: 0, explain: "Đèn xanh là được đi." },
      { q: "Đèn vàng nhắc điều gì?", options: ["Đi chậm lại", "Chạy thật nhanh", "Nhắm mắt đi", "Đứng im mãi"], answer: 0, explain: "Đèn vàng nhắc đi chậm, chuẩn bị dừng." },
      { q: "Bạn Đèn có mấy màu mắt?", options: ["Ba màu", "Một màu", "Năm màu", "Mười màu"], answer: 0, explain: "Đèn có đỏ, vàng, xanh — ba màu." },
    ],
    words: [
      { word: "đèn", emoji: "🚦" },
      { word: "xe", emoji: "🚗" },
      { word: "đường", emoji: "🛣️" },
    ],
  },
];

// ---------- bộ sinh bài theo môn ----------
const L = (
  id: string,
  title: string,
  emoji: string,
  desc: string,
  gen: (level: Level) => Question[],
): Lesson => ({ id, title, emoji, desc, gen });

function countQ(level: Level, n: number): Question[] {
  const max = maxNum(level);
  return Array.from({ length: n }, () => {
    const item = pick([...ANIMALS, ...FRUITS]);
    const count = rnd(1, Math.min(max, 12));
    const options = numOptions(count, level, 3);
    return {
      kind: "choice" as const,
      prompt: `Có bao nhiêu ${item.name}? Bé đếm nhé!`,
      speak: `Có bao nhiêu ${item.name}?`,
      display: item.emoji.repeat(count),
      options,
      answer: options.findIndex((o) => o.label === String(count)),
      explain: `Có ${count} ${item.name}. Bé đếm giỏi lắm!`,
      hint: "Bé chạm vào từng hình và đếm chậm rãi nhé.",
    };
  });
}

function mathOp(level: Level, n: number, op: "+" | "-"): Question[] {
  const max = maxNum(level);
  return Array.from({ length: n }, () => {
    let a = rnd(1, max);
    let b = rnd(1, max);
    if (op === "-" && b > a) [a, b] = [b, a];
    if (op === "+" && level !== "lop2" && a + b > max + 5) b = rnd(1, Math.max(1, max - a));
    const ans = op === "+" ? a + b : a - b;
    const options = numOptions(ans, level, level === "lop2" ? 10 : 3);
    const item = pick(FRUITS);
    return {
      kind: "choice" as const,
      prompt: `${a} ${op} ${b} bằng mấy?`,
      speak: `${a} ${op === "+" ? "cộng" : "trừ"} ${b} bằng mấy?`,
      display:
        level === "mam" || level === "choi"
          ? `${item.emoji.repeat(a)} ${op} ${item.emoji.repeat(b)}`
          : undefined,
      options,
      answer: options.findIndex((o) => o.label === String(ans)),
      explain: `${a} ${op} ${b} = ${ans}.`,
      hint:
        op === "+"
          ? `Bé đếm tiếp từ ${a} thêm ${b} nữa nhé.`
          : `Bé có ${a}, bớt đi ${b} thì còn mấy?`,
    };
  });
}

export const SUBJECTS: Subject[] = [
  {
    id: "tieng-viet",
    name: "Tiếng Việt",
    emoji: "📚",
    color: "#ff7a45",
    soft: "#ffe9df",
    desc: "Chữ cái, ghép vần, đọc từ",
    lessons: [
      L("tv-chu-cai-1", "Chữ cái vui 1", "🅰️", "Làm quen chữ a, b, c, d…", (level) => {
        const items = sample(LETTERS.slice(0, 15), 6);
        return [
          ...items.slice(0, 2).map((it): Question => ({
            kind: "learn",
            title: `Chữ ${it.ch}`,
            emoji: it.emoji,
            text: `Chữ “${it.ch}” trong từ “${it.word}”. Bé đọc to nhé!`,
            speak: `Chữ ${it.ch}. ${it.word}.`,
          })),
          ...items.map((it) =>
            choice(
              `Chữ nào là chữ “${it.ch}”?`,
              { label: it.ch },
              LETTERS.filter((x) => x.ch !== it.ch).map((x) => ({ label: x.ch })),
              level,
              { speak: `Chữ nào là chữ ${it.ch}?`, explain: `Đó là chữ “${it.ch}” trong từ “${it.word}”.` },
            ),
          ),
        ];
      }),
      L("tv-chu-cai-2", "Chữ cái vui 2", "🔤", "Chữ m, n, o, ô, ơ…", (level) => {
        const items = sample(LETTERS.slice(14), 6);
        return items.map((it) =>
          choice(
            `${it.emoji} Từ “${it.word}” có chữ nào bé vừa học?`,
            { label: it.ch },
            LETTERS.filter((x) => x.ch !== it.ch).map((x) => ({ label: x.ch })),
            level,
            { speak: `Từ ${it.word} có chữ nào?`, explain: `“${it.word}” có chữ “${it.ch}”.` },
          ),
        );
      }),
      L("tv-nghe-chu", "Nghe tìm chữ", "👂", "Nghe đọc, chọn chữ đúng", (level) =>
        sample(LETTERS, 7).map((it) =>
          choice(
            "Nghe và chọn chữ đúng nhé!",
            { label: it.ch },
            LETTERS.filter((x) => x.ch !== it.ch).map((x) => ({ label: x.ch })),
            level,
            { speak: `Chữ ${it.ch}`, explain: `Đó là chữ “${it.ch}”.`, hint: "Bấm nút loa nghe lại nhé!" },
          ),
        ),
      ),
      L("tv-ghep-van-1", "Ghép vần 1", "🧩", "Ghép chữ thành tiếng", () =>
        sample(SYLLABLES.slice(0, 10), 6).map((s): Question => ({
          kind: "order",
          prompt: `${s.emoji} Ghép các mảnh để được tiếng “${s.word}”`,
          speak: `Ghép thành tiếng ${s.word}`,
          items: s.parts,
          explain: `${s.parts.join(" + ")} = ${s.word}. Bé ghép giỏi quá!`,
          hint: `Tiếng “${s.word}” bắt đầu bằng “${s.parts[0]}”.`,
        })),
      ),
      L("tv-ghep-van-2", "Ghép vần 2", "🎲", "Tiếng khó hơn một chút", () =>
        sample(SYLLABLES.slice(10), 6).map((s): Question => ({
          kind: "order",
          prompt: `${s.emoji} Ghép các mảnh để được tiếng “${s.word}”`,
          speak: `Ghép thành tiếng ${s.word}`,
          items: s.parts,
          explain: `${s.parts.join(" + ")} = ${s.word}.`,
          hint: `Tiếng “${s.word}” bắt đầu bằng “${s.parts[0]}”.`,
        })),
      ),
      L("tv-doc-tu", "Đọc từ chọn hình", "🖼️", "Đọc từ, tìm hình đúng", (level) =>
        sample(SYLLABLES, 7).map((s) =>
          choice(
            `Từ “${s.word}” là hình nào?`,
            { label: s.word, emoji: s.emoji },
            SYLLABLES.filter((x) => x.word !== s.word).map((x) => ({
              label: x.word,
              emoji: x.emoji,
            })),
            level,
            { speak: s.word, explain: `“${s.word}” là ${s.emoji}.` },
          ),
        ),
      ),
      L("tv-thieu-chu", "Chữ còn thiếu", "❓", "Điền chữ vào chỗ trống", (level) =>
        sample(SYLLABLES, 7).map((s) => {
          const missing = s.parts[s.parts.length - 1] as string;
          const shown = s.parts.slice(0, -1).join("") + "…";
          return choice(
            `${s.emoji} ${shown} — thiếu mảnh nào để thành “${s.word}”?`,
            { label: missing },
            SYLLABLES.flatMap((x) => x.parts)
              .filter((p) => p !== missing)
              .map((label) => ({ label })),
            level,
            { speak: `Thiếu mảnh nào để thành tiếng ${s.word}?`, explain: `${s.parts.join(" + ")} = ${s.word}.` },
          );
        }),
      ),
      L("tv-noi-tu", "Nối chữ với hình", "🔗", "Ghép cặp chữ cái và từ", () => {
        const items = sample(LETTERS, 4);
        return [
          {
            kind: "match",
            prompt: "Nối chữ cái với từ có chữ đó nhé!",
            speak: "Nối chữ cái với từ đúng nhé",
            pairs: items.map((it) => ({ left: it.ch, right: `${it.emoji} ${it.word}` })),
            explain: "Bé nối đúng hết rồi!",
          },
          ...emojiQuiz(ANIMALS, "lop1", 3, () => "Đây là con gì?"),
        ];
      }),
    ],
  },
  {
    id: "toan",
    name: "Toán",
    emoji: "🔢",
    color: "#2ec4a6",
    soft: "#dcf5ef",
    desc: "Đếm số, cộng trừ, hình học",
    lessons: [
      L("toan-dem", "Đếm số vui", "🍎", "Đếm xem có bao nhiêu", (level) => countQ(level, 7)),
      L("toan-lon-hon", "Số nào lớn hơn?", "🐘", "So sánh hai số", (level) =>
        Array.from({ length: 7 }, () => {
          const max = maxNum(level);
          let a = rnd(1, max);
          let b = rnd(1, max);
          if (a === b) b = b === max ? b - 1 : b + 1;
          const big = Math.max(a, b);
          const options = shuffle([{ label: String(a) }, { label: String(b) }]);
          return {
            kind: "choice" as const,
            prompt: "Số nào lớn hơn?",
            speak: "Số nào lớn hơn?",
            display: `${"⭐".repeat(Math.min(a, 10))}   ${"⭐".repeat(Math.min(b, 10))}`,
            options,
            answer: options.findIndex((o) => o.label === String(big)),
            explain: `${big} lớn hơn ${Math.min(a, b)}.`,
            hint: "Số đếm sau thì lớn hơn nhé.",
          };
        }),
      ),
      L("toan-cong", "Phép cộng", "➕", "Cộng các số lại với nhau", (level) => mathOp(level, 7, "+")),
      L("toan-tru", "Phép trừ", "➖", "Bớt đi thì còn mấy?", (level) => mathOp(level, 7, "-")),
      L("toan-day-so", "Dãy số còn thiếu", "🚂", "Tìm số bị mất trong dãy", (level) =>
        Array.from({ length: 7 }, () => {
          const step = level === "lop2" ? pick([1, 2, 5, 10]) : 1;
          const start = rnd(0, maxNum(level));
          const seq = [0, 1, 2, 3, 4].map((i) => start + i * step);
          const missIdx = rnd(1, 3);
          const ans = seq[missIdx] as number;
          const options = numOptions(ans, level, step * 2);
          return {
            kind: "choice" as const,
            prompt: "Số nào còn thiếu trong dãy?",
            speak: "Số nào còn thiếu trong dãy?",
            display: seq.map((v, i) => (i === missIdx ? "❓" : String(v))).join("  "),
            options,
            answer: options.findIndex((o) => o.label === String(ans)),
            explain: `Dãy số là ${seq.join(", ")}.`,
            hint: "Bé đếm tiếp theo thứ tự nhé.",
          };
        }),
      ),
      L("toan-hinh", "Hình học quanh em", "🔺", "Tròn, vuông, tam giác…", (level) => [
        ...emojiQuiz(SHAPES, level, 5, () => "Đây là hình gì?"),
        ...sample(SHAPES, 2).map((s) =>
          choice(
            `Hình nào là ${s.name}?`,
            { label: s.name, emoji: s.emoji },
            SHAPES.filter((x) => x.name !== s.name).map((x) => ({ label: x.name, emoji: x.emoji })),
            level,
            { speak: `Hình nào là ${s.name}?` },
          ),
        ),
      ]),
      L("toan-nhieu-it", "Nhiều hơn hay ít hơn?", "🍓", "So sánh số lượng", () =>
        Array.from({ length: 6 }, () => {
          const item = pick(FRUITS);
          let a = rnd(1, 9);
          let b = rnd(1, 9);
          if (a === b) b += 1;
          const askMore = Math.random() > 0.5;
          const ans = askMore ? Math.max(a, b) : Math.min(a, b);
          const options = shuffle([
            { label: `Nhóm trên (${a})` },
            { label: `Nhóm dưới (${b})` },
          ]);
          return {
            kind: "choice" as const,
            prompt: askMore ? "Nhóm nào nhiều hơn?" : "Nhóm nào ít hơn?",
            speak: askMore ? "Nhóm nào nhiều hơn?" : "Nhóm nào ít hơn?",
            display: `${item.emoji.repeat(a)}\n${item.emoji.repeat(b)}`,
            options,
            answer: options.findIndex((o) => o.label.includes(`(${ans})`)),
            explain: `Nhóm trên có ${a}, nhóm dưới có ${b}.`,
            hint: "Bé đếm từng nhóm rồi so sánh nhé.",
          };
        }),
      ),
      L("toan-loi-van", "Toán có lời văn", "🐰", "Nghe chuyện, tính số", (level) => {
        const max = Math.min(maxNum(level), 20);
        return Array.from({ length: 6 }, () => {
          const item = pick([...FRUITS, ...ANIMALS]);
          const a = rnd(2, max);
          const plus = Math.random() > 0.5;
          const b = plus ? rnd(1, Math.max(1, max - a)) : rnd(1, a - 1);
          const ans = plus ? a + b : a - b;
          const options = numOptions(ans, level, 3);
          const prompt = plus
            ? `Bé có ${a} ${item.name}, mẹ cho thêm ${b} nữa. Bé có tất cả bao nhiêu?`
            : `Bé có ${a} ${item.name}, bé cho bạn ${b}. Bé còn lại bao nhiêu?`;
          return {
            kind: "choice" as const,
            prompt,
            speak: prompt,
            display: item.emoji,
            options,
            answer: options.findIndex((o) => o.label === String(ans)),
            explain: `${a} ${plus ? "+" : "−"} ${b} = ${ans}.`,
            hint: plus ? "Thêm vào thì cộng nhé." : "Cho đi thì trừ nhé.",
          };
        });
      }),
      L("toan-thu-tu", "Xếp số theo thứ tự", "🪜", "Từ bé đến lớn", (level) =>
        Array.from({ length: 5 }, () => {
          const nums = sample(
            Array.from({ length: maxNum(level) }, (_, i) => i + 1),
            level === "mam" ? 3 : 4,
          ).sort((x, y) => x - y);
          return {
            kind: "order" as const,
            prompt: "Chạm các số từ bé đến lớn nhé!",
            speak: "Xếp các số từ bé đến lớn",
            items: nums.map(String),
            explain: `Thứ tự đúng: ${nums.join(" → ")}.`,
            hint: "Số bé nhất chạm trước nhé.",
          };
        }),
      ),
      L("toan-chan-le", "Số chẵn, số lẻ", "👟", "Chia đều được không?", (level) =>
        Array.from({ length: 7 }, () => {
          const n = rnd(1, maxNum(level) + 10);
          const even = n % 2 === 0;
          const options = shuffle([{ label: "Số chẵn" }, { label: "Số lẻ" }]);
          return {
            kind: "choice" as const,
            prompt: `Số ${n} là số chẵn hay số lẻ?`,
            speak: `Số ${n} là số chẵn hay số lẻ?`,
            display: "🧦".repeat(Math.min(n, 12)),
            options,
            answer: options.findIndex((o) => o.label === (even ? "Số chẵn" : "Số lẻ")),
            explain: even
              ? `${n} chia đều thành hai nhóm bằng nhau nên là số chẵn.`
              : `${n} chia hai nhóm thì thừa một nên là số lẻ.`,
            hint: "Số chẵn kết thúc bằng 0, 2, 4, 6, 8.",
          };
        }),
      ),
    ],
  },
  {
    id: "tieng-anh",
    name: "Tiếng Anh",
    emoji: "🇬🇧",
    color: "#3b82f6",
    soft: "#e0ecff",
    desc: "Từ vựng và nghe chọn hình",
    lessons: [
      L("en-animals", "Animals — Con vật", "🐶", "Cat, dog, bird…", enLesson("animals")),
      L("en-colors", "Colors — Màu sắc", "🎨", "Red, blue, yellow…", enLesson("colors")),
      L("en-fruits", "Fruits — Trái cây", "🍎", "Apple, banana…", enLesson("fruits")),
      L("en-numbers", "Numbers — Số đếm", "🔢", "One, two, three…", (level) =>
        sample(EN_NUMBERS, 7).map((it) => {
          const options = shuffle([
            { label: String(it.n) },
            ...sample(EN_NUMBERS.filter((x) => x.n !== it.n), optCount(level) - 1).map((x) => ({
              label: String(x.n),
            })),
          ]);
          return {
            kind: "choice" as const,
            prompt: `Nghe và chọn số đúng: “${it.en}”`,
            speak: it.en,
            speakLang: "en" as const,
            display: "⭐".repeat(it.n),
            options,
            answer: options.findIndex((o) => o.label === String(it.n)),
            explain: `"${it.en}" là số ${it.n}.`,
            hint: "Đếm số ngôi sao nhé!",
          };
        }),
      ),
      L("en-family", "Family — Gia đình", "👨‍👩‍👧", "Mother, father…", enLesson("family")),
      L("en-body", "Body — Cơ thể", "👀", "Eye, nose, hand…", enLesson("body")),
      L("en-school", "School — Trường học", "🎒", "Book, pen, bag…", enLesson("school")),
      L("en-listen", "Listen — Nghe chọn hình", "🎧", "Chỉ nghe, không nhìn chữ", (level) =>
        enLesson(pick(["animals", "fruits", "school"]), true)(level),
      ),
    ],
  },
  {
    id: "tap-viet",
    name: "Tập viết",
    emoji: "✏️",
    color: "#ec4899",
    soft: "#ffe4f1",
    desc: "Tô theo nét chữ và số",
    lessons: [
      ...(
        [
          ["viet-a", "Tô chữ a ă â b", "a", ["a", "ă", "â", "b"]],
          ["viet-c", "Tô chữ c d đ e", "c", ["c", "d", "đ", "e"]],
          ["viet-g", "Tô chữ g h i k", "g", ["g", "h", "i", "k"]],
          ["viet-m", "Tô chữ m n o ô", "m", ["m", "n", "o", "ô"]],
          ["viet-s", "Tô chữ s t u v", "s", ["s", "t", "u", "v"]],
          ["viet-so1", "Tô số 1 2 3 4 5", "1", ["1", "2", "3", "4", "5"]],
          ["viet-so2", "Tô số 6 7 8 9 0", "6", ["6", "7", "8", "9", "0"]],
          ["viet-hoa", "Tô chữ hoa A B C D", "A", ["A", "B", "C", "D"]],
        ] as [string, string, string, string[]][]
      ).map(([id, title, emoji, chars]) =>
        L(id, title, emoji, "Dùng ngón tay tô theo nét mờ", (level) => [
          ...chars.map(
            (ch): Question => ({
              kind: "trace",
              prompt: `Tô theo nét chữ “${ch}” nhé!`,
              char: ch,
              speak: `Tô chữ ${ch}`,
            }),
          ),
          ...sample(chars, 2).map((ch) =>
            choice(
              `Chữ nào là chữ “${ch}”?`,
              { label: ch },
              LETTERS.map((x) => ({ label: x.ch })).filter((o) => o.label !== ch),
              level,
              { speak: `Chữ nào là chữ ${ch}?` },
            ),
          ),
        ]),
      ),
    ],
  },
  {
    id: "doc-truyen",
    name: "Đọc truyện",
    emoji: "📖",
    color: "#f59e0b",
    soft: "#fef0d3",
    desc: "Truyện ngắn và câu hỏi",
    lessons: STORIES.map((s) =>
      L(`truyen-${s.id}`, s.title, s.emoji, "Nghe truyện, trả lời câu hỏi", (level) => [
        ...s.pages.map(
          (p, i): Question => ({
            kind: "learn",
            title: `${s.title} — trang ${i + 1}`,
            emoji: s.emoji,
            text: p,
            speak: p,
          }),
        ),
        ...bankQuiz(s.questions, level, 4),
        ...s.words.slice(0, 2).map((w) =>
          choice(
            `Từ “${w.word}” là hình nào?`,
            { label: w.word, emoji: w.emoji },
            SYLLABLES.filter((x) => x.word !== w.word).map((x) => ({
              label: x.word,
              emoji: x.emoji,
            })),
            level,
            { speak: w.word },
          ),
        ),
      ]),
    ),
  },
  {
    id: "kham-pha",
    name: "Khám phá",
    emoji: "🔬",
    color: "#06b6d4",
    soft: "#d9f4fb",
    desc: "Khoa học quanh em",
    lessons: [
      L("kp-con-vat", "Thế giới con vật", "🦁", "Nhận biết và tiếng kêu", (level) => [
        ...emojiQuiz(ANIMALS, level, 4, () => "Đây là con gì?"),
        ...sample(ANIMALS, 3).map((a) =>
          choice(
            `Con vật nào kêu “${a.sound}”?`,
            { label: a.name, emoji: a.emoji },
            ANIMALS.filter((x) => x.name !== a.name).map((x) => ({ label: x.name, emoji: x.emoji })),
            level,
            { speak: `Con vật nào kêu ${a.sound}?` },
          ),
        ),
      ]),
      L("kp-khoa-hoc", "Nhà khoa học nhí", "🧪", "Vì sao thế nhỉ?", (level) => bankQuiz(SCIENCE_Q, level, 7)),
      L("kp-phuong-tien", "Phương tiện giao thông", "🚗", "Xe, tàu, máy bay", (level) =>
        emojiQuiz(VEHICLES, level, 7, () => "Đây là phương tiện gì?"),
      ),
      L("kp-trai-cay", "Trái cây ngon", "🍓", "Nhận biết trái cây", (level) =>
        emojiQuiz(FRUITS, level, 7, () => "Đây là quả gì?"),
      ),
      L("kp-co-the", "Cơ thể của bé", "🧍", "Mắt, tai, mũi, miệng", (level) => [
        ...bankQuiz(
          SCIENCE_Q.filter((q) => q.q.includes("Bộ phận") || q.q.includes("nghe")),
          level,
          2,
        ),
        ...emojiQuiz(
          [
            { name: "mắt", emoji: "👁️" },
            { name: "tai", emoji: "👂" },
            { name: "mũi", emoji: "👃" },
            { name: "miệng", emoji: "👄" },
            { name: "bàn tay", emoji: "✋" },
            { name: "bàn chân", emoji: "🦶" },
          ],
          level,
          5,
          () => "Đây là bộ phận nào?",
        ),
      ]),
      L("kp-vu-tru", "Bầu trời và vũ trụ", "🌌", "Mặt trời, trăng, sao", (level) =>
        bankQuiz(
          [
            { q: "Ban ngày cái gì chiếu sáng và sưởi ấm?", options: ["Mặt trời", "Mặt trăng", "Ngôi sao", "Đèn pin"], answer: 0, explain: "Mặt trời chiếu sáng ban ngày.", display: "☀️" },
            { q: "Ban đêm bé thấy gì tròn và sáng?", options: ["Mặt trăng", "Mặt trời", "Cầu vồng", "Mây đen"], answer: 0, explain: "Mặt trăng sáng vào ban đêm.", display: "🌙" },
            { q: "Trái Đất của chúng ta có hình gì?", options: ["Hình cầu tròn", "Hình vuông", "Hình tam giác", "Hình chữ nhật"], answer: 0, explain: "Trái Đất tròn như quả bóng.", display: "🌍" },
            { q: "Ai bay lên vũ trụ bằng tên lửa?", options: ["Phi hành gia", "Ngư dân", "Bác sĩ", "Nông dân"], answer: 0, explain: "Phi hành gia bay vào vũ trụ.", display: "🚀" },
            { q: "Mưa rơi từ đâu xuống?", options: ["Đám mây", "Mặt trăng", "Ngôi sao", "Cây cao"], answer: 0, explain: "Mưa rơi từ những đám mây.", display: "🌧️" },
            { q: "Cầu vồng có mấy màu?", options: ["Bảy màu", "Hai màu", "Một màu", "Mười màu"], answer: 0, explain: "Cầu vồng có bảy màu.", display: "🌈" },
          ],
          level,
          6,
        ),
      ),
    ],
  },
  {
    id: "ky-nang-song",
    name: "Kỹ năng sống",
    emoji: "🌱",
    color: "#22c55e",
    soft: "#ddf6e3",
    desc: "Thói quen tốt mỗi ngày",
    lessons: [
      L("kn-thoi-quen", "Thói quen tốt", "🪥", "Rửa tay, đánh răng…", (level) => bankQuiz(LIFE_Q, level, 7)),
      L("kn-cac-buoc", "Làm theo thứ tự", "🪜", "Sắp xếp các bước đúng", () => [
        {
          kind: "order",
          prompt: "Sắp xếp các bước rửa tay đúng thứ tự",
          speak: "Sắp xếp các bước rửa tay",
          items: ["Làm ướt tay", "Xoa xà phòng", "Rửa sạch bọt", "Lau khô tay"],
          explain: "Ướt tay → xoa xà phòng → rửa sạch → lau khô.",
          hint: "Đầu tiên phải làm ướt tay đã.",
        },
        {
          kind: "order",
          prompt: "Sắp xếp buổi sáng của bé",
          speak: "Sắp xếp buổi sáng của bé",
          items: ["Thức dậy", "Đánh răng rửa mặt", "Ăn sáng", "Đi học"],
          explain: "Thức dậy → vệ sinh → ăn sáng → đi học.",
          hint: "Bé thức dậy trước tiên.",
        },
        {
          kind: "order",
          prompt: "Sắp xếp các bước trồng cây",
          speak: "Sắp xếp các bước trồng cây",
          items: ["Đào hố", "Gieo hạt", "Tưới nước", "Cây lớn lên"],
          explain: "Đào hố → gieo hạt → tưới nước → cây lớn.",
          hint: "Phải đào hố trước khi gieo hạt.",
        },
        ...bankQuiz(LIFE_Q, "lop1", 3),
      ]),
      L("kn-an-toan", "An toàn cho bé", "🛡️", "Tránh xa nguy hiểm", (level) =>
        bankQuiz(
          LIFE_Q.filter((q) => q.q.includes("người lạ") || q.q.includes("Ổ điện")),
          level,
          2,
        ).concat(
          bankQuiz(
            [
              { q: "Bé thấy lửa cháy, bé làm gì?", options: ["Gọi người lớn và chạy ra ngoài", "Đứng xem", "Chơi với lửa", "Trốn trong tủ"], answer: 0, explain: "Gọi người lớn và ra chỗ an toàn ngay." },
              { q: "Dao kéo sắc bé có được tự cầm không?", options: ["Không, nhờ người lớn", "Cầm chạy nhảy", "Giấu trong cặp", "Đưa cho em bé"], answer: 0, explain: "Vật sắc nhọn rất nguy hiểm." },
              { q: "Bé bị lạc ở siêu thị thì làm gì?", options: ["Đứng yên và nhờ cô chú bảo vệ", "Chạy khắp nơi", "Đi theo người lạ", "Khóc thật to rồi chạy"], answer: 0, explain: "Đứng yên một chỗ và nhờ người lớn giúp." },
              { q: "Nước nóng có nguy hiểm không?", options: ["Có, có thể làm bỏng", "Không sao cả", "Chạm vào được", "Đổ lên người được"], answer: 0, explain: "Nước nóng làm bỏng da bé." },
            ],
            level,
            4,
          ),
        ),
      ),
      L("kn-le-phep", "Bé lễ phép", "🙏", "Nói lời hay, làm việc tốt", (level) =>
        bankQuiz(
          [
            { q: "Buổi sáng gặp cô giáo, bé nói gì?", options: ["Con chào cô ạ", "Không nói gì", "Chạy đi chỗ khác", "Hét thật to"], answer: 0, explain: "Chào hỏi lễ phép là bé ngoan." },
            { q: "Làm sai với bạn, bé nói gì?", options: ["Mình xin lỗi bạn", "Mặc kệ bạn", "Đổ lỗi cho bạn", "Giận bạn luôn"], answer: 0, explain: "Xin lỗi khi làm sai là dũng cảm." },
            { q: "Bạn không có bút, bé làm gì?", options: ["Cho bạn mượn bút", "Giấu bút đi", "Cười bạn", "Mách cô phạt bạn"], answer: 0, explain: "Chia sẻ với bạn là việc tốt." },
            { q: "Người lớn đang nói chuyện, bé muốn nói thì sao?", options: ["Chờ đến lượt rồi nói", "Nói chen thật to", "Kéo áo liên tục", "Khóc ăn vạ"], answer: 0, explain: "Chờ đến lượt là lịch sự." },
            { q: "Ăn cơm cùng gia đình, bé nên làm gì?", options: ["Mời mọi người ăn cơm", "Ăn trước một mình", "Chơi điện thoại", "Đứng lên chạy"], answer: 0, explain: "Mời cơm là lễ phép với ông bà bố mẹ." },
            { q: "Thấy rác trên sân trường, bé làm gì?", options: ["Nhặt bỏ vào thùng rác", "Đá đi chỗ khác", "Mặc kệ", "Xé thêm rác"], answer: 0, explain: "Giữ trường sạch đẹp là việc tốt." },
          ],
          level,
          6,
        ),
      ),
    ],
  },
  {
    id: "am-nhac",
    name: "Âm nhạc",
    emoji: "🎵",
    color: "#a855f7",
    soft: "#f0e2ff",
    desc: "Nhạc cụ và nghe nốt nhạc",
    lessons: [
      L("nhac-cu", "Nhạc cụ vui", "🎸", "Đàn, trống, kèn…", (level) =>
        emojiQuiz(INSTRUMENTS, level, 7, () => "Đây là nhạc cụ gì?"),
      ),
      L("nhac-cao-thap", "Nốt cao, nốt thấp", "🎼", "Nghe và so sánh âm thanh", () =>
        Array.from({ length: 6 }, () => {
          const base = pick([262, 294, 330, 392]);
          const higher = Math.random() > 0.5;
          const second = higher ? base * 1.5 : base / 1.5;
          const options = shuffle([{ label: "Nốt sau cao hơn" }, { label: "Nốt sau thấp hơn" }]);
          return {
            kind: "tone" as const,
            prompt: "Nghe hai nốt nhạc. Nốt sau cao hơn hay thấp hơn nốt trước?",
            notes: [base, second],
            options,
            answer: options.findIndex(
              (o) => o.label === (higher ? "Nốt sau cao hơn" : "Nốt sau thấp hơn"),
            ),
            explain: higher ? "Nốt sau nghe cao và thanh hơn." : "Nốt sau nghe thấp và trầm hơn.",
            hint: "Bấm nút loa nghe lại, chú ý nốt thứ hai nhé.",
          };
        }),
      ),
      L("nhac-dem-tieng", "Đếm tiếng trống", "🥁", "Nghe mấy tiếng vỗ?", () =>
        Array.from({ length: 6 }, () => {
          const count = rnd(2, 5);
          const options = numOptions(count, "lop1", 2);
          return {
            kind: "tone" as const,
            prompt: "Nghe nhé! Có mấy tiếng trống?",
            notes: Array.from({ length: count }, () => 160),
            options,
            answer: options.findIndex((o) => o.label === String(count)),
            explain: `Có ${count} tiếng trống.`,
            hint: "Nghe lại và đếm theo từng tiếng nhé.",
          };
        }),
      ),
      L("nhac-giai-dieu", "Giai điệu lên xuống", "🎶", "Nốt nhạc đi lên hay xuống?", () =>
        Array.from({ length: 6 }, () => {
          const up = Math.random() > 0.5;
          const notes = up ? [262, 330, 392, 523] : [523, 392, 330, 262];
          const options = shuffle([
            { label: "Đi lên cao dần" },
            { label: "Đi xuống thấp dần" },
          ]);
          return {
            kind: "tone" as const,
            prompt: "Giai điệu đi lên cao dần hay xuống thấp dần?",
            notes,
            options,
            answer: options.findIndex(
              (o) => o.label === (up ? "Đi lên cao dần" : "Đi xuống thấp dần"),
            ),
            explain: up ? "Các nốt cao dần lên." : "Các nốt thấp dần xuống.",
            hint: "Nghe nốt đầu và nốt cuối để so sánh.",
          };
        }),
      ),
    ],
  },
  {
    id: "my-thuat",
    name: "Mỹ thuật",
    emoji: "🎨",
    color: "#f43f5e",
    soft: "#ffe1e8",
    desc: "Màu sắc và tô màu",
    lessons: [
      L("mt-mau-sac", "Màu sắc quanh em", "🌈", "Đỏ, vàng, xanh…", (level) =>
        emojiQuiz(COLORS, level, 7, () => "Đây là màu gì?"),
      ),
      L("mt-pha-mau", "Pha màu kỳ diệu", "🧑‍🎨", "Trộn hai màu được màu gì?", (level) =>
        bankQuiz(
          [
            { q: "Đỏ + vàng = màu gì?", options: ["Màu cam", "Màu tím", "Màu xanh lá", "Màu nâu"], answer: 0, explain: "Đỏ trộn vàng thành cam.", display: "🔴 + 🟡" },
            { q: "Xanh dương + vàng = màu gì?", options: ["Màu xanh lá", "Màu hồng", "Màu cam", "Màu đen"], answer: 0, explain: "Xanh dương trộn vàng thành xanh lá.", display: "🔵 + 🟡" },
            { q: "Đỏ + xanh dương = màu gì?", options: ["Màu tím", "Màu cam", "Màu vàng", "Màu trắng"], answer: 0, explain: "Đỏ trộn xanh dương thành tím.", display: "🔴 + 🔵" },
            { q: "Đỏ + trắng = màu gì?", options: ["Màu hồng", "Màu xám", "Màu nâu", "Màu xanh"], answer: 0, explain: "Đỏ pha trắng thành hồng.", display: "🔴 + ⚪" },
            { q: "Đen + trắng = màu gì?", options: ["Màu xám", "Màu vàng", "Màu hồng", "Màu tím"], answer: 0, explain: "Đen pha trắng thành xám.", display: "⚫ + ⚪" },
            { q: "Màu của lá cây là màu gì?", options: ["Xanh lá", "Đỏ", "Vàng", "Tím"], answer: 0, explain: "Lá cây màu xanh lá.", display: "🍃" },
          ],
          level,
          6,
        ),
      ),
      L("mt-to-hoa", "Tô màu bông hoa", "🌸", "Tô theo yêu cầu", () => [
        {
          kind: "color",
          prompt: "Tô cánh hoa màu đỏ nhé!",
          speak: "Tô cánh hoa màu đỏ",
          shape: "flower",
          targetRegion: "petals",
          targetColorName: "đỏ",
          targetColor: "#ef4444",
        },
        {
          kind: "color",
          prompt: "Tô lá cây màu xanh lá nhé!",
          speak: "Tô lá màu xanh lá",
          shape: "flower",
          targetRegion: "leaves",
          targetColorName: "xanh lá",
          targetColor: "#22c55e",
        },
        ...emojiQuiz(COLORS, "lop1", 3, () => "Đây là màu gì?"),
      ]),
      L("mt-to-nha", "Tô màu ngôi nhà", "🏠", "Mái nhà, cửa sổ…", () => [
        {
          kind: "color",
          prompt: "Tô mái nhà màu cam nhé!",
          speak: "Tô mái nhà màu cam",
          shape: "house",
          targetRegion: "roof",
          targetColorName: "cam",
          targetColor: "#f97316",
        },
        {
          kind: "color",
          prompt: "Tô thân nhà màu vàng nhé!",
          speak: "Tô thân nhà màu vàng",
          shape: "house",
          targetRegion: "body",
          targetColorName: "vàng",
          targetColor: "#facc15",
        },
        ...emojiQuiz(SHAPES, "lop1", 3, () => "Đây là hình gì?"),
      ]),
      L("mt-to-tu-do", "Tô màu tự do", "🖍️", "Sáng tạo theo ý bé", () => [
        {
          kind: "color",
          prompt: "Tô chú cá theo màu bé thích!",
          speak: "Tô màu tự do nhé",
          shape: "fish",
          targetRegion: "body",
          targetColorName: "",
          targetColor: "",
          free: true,
        },
        {
          kind: "color",
          prompt: "Tô bạn bướm thật rực rỡ nhé!",
          speak: "Tô bạn bướm nhé",
          shape: "butterfly",
          targetRegion: "wings",
          targetColorName: "",
          targetColor: "",
          free: true,
        },
        {
          kind: "color",
          prompt: "Tô quả táo theo ý bé!",
          speak: "Tô quả táo nhé",
          shape: "apple",
          targetRegion: "body",
          targetColorName: "",
          targetColor: "",
          free: true,
        },
      ]),
    ],
  },
  {
    id: "lap-trinh",
    name: "Lập trình",
    emoji: "🤖",
    color: "#6366f1",
    soft: "#e3e4ff",
    desc: "Điều khiển robot bằng lệnh",
    lessons: [
      L("lt-robot-1", "Robot tìm sao 1", "⭐", "Đi thẳng tới ngôi sao", () => [
        { kind: "robot", prompt: "Dùng các nút mũi tên đưa robot tới ngôi sao!", w: 4, h: 3, start: [0, 1], goal: [3, 1], walls: [] },
        { kind: "robot", prompt: "Đưa robot tới ngôi sao nhé!", w: 4, h: 4, start: [0, 3], goal: [3, 0], walls: [] },
        { kind: "robot", prompt: "Robot cần tới ngôi sao!", w: 5, h: 4, start: [0, 0], goal: [4, 3], walls: [] },
      ]),
      L("lt-robot-2", "Robot tránh tường", "🧱", "Đi vòng qua chướng ngại", () => [
        { kind: "robot", prompt: "Có tường chắn đường, bé đi vòng nhé!", w: 5, h: 4, start: [0, 1], goal: [4, 1], walls: [[2, 0], [2, 1], [2, 2]] },
        { kind: "robot", prompt: "Tránh các ô tường màu xám nhé!", w: 5, h: 5, start: [0, 4], goal: [4, 0], walls: [[1, 2], [2, 2], [3, 2], [3, 3]] },
        { kind: "robot", prompt: "Đưa robot về đích an toàn!", w: 6, h: 5, start: [0, 2], goal: [5, 2], walls: [[2, 0], [2, 1], [2, 2], [4, 2], [4, 3], [4, 4]] },
      ]),
      L("lt-huong", "Trái, phải, trên, dưới", "🧭", "Học các hướng di chuyển", (level) =>
        bankQuiz(
          [
            { q: "Mũi tên ⬆️ chỉ hướng nào?", options: ["Lên trên", "Xuống dưới", "Sang trái", "Sang phải"], answer: 0, explain: "Mũi tên chỉ lên trên." },
            { q: "Mũi tên ⬇️ chỉ hướng nào?", options: ["Xuống dưới", "Lên trên", "Sang trái", "Sang phải"], answer: 0, explain: "Mũi tên chỉ xuống dưới." },
            { q: "Mũi tên ⬅️ chỉ hướng nào?", options: ["Sang trái", "Sang phải", "Lên trên", "Xuống dưới"], answer: 0, explain: "Mũi tên chỉ sang trái." },
            { q: "Mũi tên ➡️ chỉ hướng nào?", options: ["Sang phải", "Sang trái", "Lên trên", "Xuống dưới"], answer: 0, explain: "Mũi tên chỉ sang phải." },
            { q: "Robot ở ô đầu, ngôi sao ở bên phải. Bé bấm nút nào?", options: ["➡️ Sang phải", "⬅️ Sang trái", "⬆️ Lên trên", "⬇️ Xuống dưới"], answer: 0, explain: "Sao ở bên phải nên đi sang phải." },
            { q: "Muốn robot đi xuống, bé bấm nút nào?", options: ["⬇️ Xuống dưới", "⬆️ Lên trên", "➡️ Sang phải", "⬅️ Sang trái"], answer: 0, explain: "Nút mũi tên xuống đưa robot đi xuống." },
          ],
          level,
          6,
        ),
      ),
      L("lt-thuat-toan", "Thuật toán là gì?", "📋", "Các bước làm theo thứ tự", () => [
        {
          kind: "order",
          prompt: "Sắp xếp các bước pha sữa đúng thứ tự",
          speak: "Sắp xếp các bước pha sữa",
          items: ["Lấy cốc", "Đổ sữa vào cốc", "Khuấy đều", "Uống sữa"],
          explain: "Lấy cốc → đổ sữa → khuấy → uống.",
          hint: "Cần có cốc trước đã.",
        },
        {
          kind: "order",
          prompt: "Sắp xếp các bước đi học",
          speak: "Sắp xếp các bước đi học",
          items: ["Mặc đồng phục", "Ăn sáng", "Đeo cặp", "Đến trường"],
          explain: "Mặc đồ → ăn sáng → đeo cặp → đến trường.",
          hint: "Bé mặc đồng phục trước.",
        },
        { kind: "robot", prompt: "Áp dụng thuật toán: đưa robot tới sao!", w: 5, h: 4, start: [0, 3], goal: [4, 0], walls: [[2, 1], [2, 2]] },
      ]),
    ],
  },
  {
    id: "tu-duy",
    name: "Tư duy logic",
    emoji: "🧩",
    color: "#0ea5e9",
    soft: "#dcf2fd",
    desc: "Dãy hình, phân loại, suy luận",
    lessons: [
      L("td-day-hinh", "Dãy hình tiếp theo", "🔴", "Hình nào nối tiếp dãy?", (level) =>
        Array.from({ length: 6 }, () => {
          const [a, b] = sample(["🔴", "🔵", "🟡", "🟢", "⭐", "❤️", "🍎", "🍌"], 2) as [string, string];
          const pattern = pick([
            [a, b, a, b, a],
            [a, a, b, a, a],
            [a, b, b, a, b],
          ]);
          const ans = pattern[1] === pattern[4] ? b : a;
          const correctAns =
            pattern.join() === [a, b, a, b, a].join()
              ? b
              : pattern.join() === [a, a, b, a, a].join()
                ? b
                : b;
          void ans;
          const options = shuffle([
            { label: correctAns, emoji: correctAns },
            ...sample(["🟣", "🟠", "🔷", "🌸"].filter((x) => x !== correctAns), optCount(level) - 1).map(
              (e) => ({ label: e, emoji: e }),
            ),
          ]);
          return {
            kind: "choice" as const,
            prompt: "Hình nào tiếp theo trong dãy?",
            speak: "Hình nào tiếp theo?",
            display: `${pattern.join(" ")} ❓`,
            options,
            answer: options.findIndex((o) => o.label === correctAns),
            explain: `Dãy lặp lại theo quy luật, tiếp theo là ${correctAns}.`,
            hint: "Nhìn xem các hình lặp lại thế nào nhé.",
          };
        }),
      ),
      L("td-khac-loai", "Tìm hình khác loại", "🔍", "Cái nào không cùng nhóm?", (level) => {
        const groups: { items: string[]; odd: string; why: string }[] = [
          { items: ["🍎", "🍌", "🍊"], odd: "🚗", why: "Ô tô không phải trái cây." },
          { items: ["🐶", "🐱", "🐰"], odd: "🌸", why: "Bông hoa không phải con vật." },
          { items: ["🚗", "🚌", "🚲"], odd: "🐠", why: "Con cá không phải phương tiện." },
          { items: ["🔴", "🔵", "🟡"], odd: "⭐", why: "Ngôi sao không phải hình tròn màu." },
          { items: ["👕", "👖", "👗"], odd: "🍰", why: "Bánh kem không phải quần áo." },
          { items: ["📚", "✏️", "🎒"], odd: "⚽", why: "Quả bóng không phải đồ dùng học tập." },
        ];
        return sample(groups, 6).map((g) => {
          const options = shuffle([...g.items, g.odd].map((e) => ({ label: e, emoji: e })));
          void level;
          return {
            kind: "choice" as const,
            prompt: "Hình nào khác loại với các hình còn lại?",
            speak: "Hình nào khác loại?",
            options,
            answer: options.findIndex((o) => o.label === g.odd),
            explain: g.why,
            hint: "Ba hình thuộc một nhóm, một hình thì không.",
          };
        });
      }),
      L("td-phan-loai", "Phân loại đồ vật", "🗂️", "Đồ vật thuộc nhóm nào?", (level) =>
        bankQuiz(
          [
            { q: "🍎 Quả táo thuộc nhóm nào?", options: ["Trái cây", "Con vật", "Phương tiện", "Quần áo"], answer: 0, explain: "Táo là trái cây." },
            { q: "🐶 Con chó thuộc nhóm nào?", options: ["Con vật", "Trái cây", "Đồ chơi", "Nhạc cụ"], answer: 0, explain: "Chó là con vật." },
            { q: "✈️ Máy bay thuộc nhóm nào?", options: ["Phương tiện", "Con vật", "Món ăn", "Hình học"], answer: 0, explain: "Máy bay là phương tiện giao thông." },
            { q: "👕 Áo thuộc nhóm nào?", options: ["Quần áo", "Trái cây", "Phương tiện", "Con vật"], answer: 0, explain: "Áo là quần áo." },
            { q: "🎸 Ghi-ta thuộc nhóm nào?", options: ["Nhạc cụ", "Đồ ăn", "Con vật", "Phương tiện"], answer: 0, explain: "Ghi-ta là nhạc cụ." },
            { q: "🍰 Bánh kem thuộc nhóm nào?", options: ["Món ăn", "Quần áo", "Nhạc cụ", "Hình học"], answer: 0, explain: "Bánh kem là món ăn." },
          ],
          level,
          6,
        ),
      ),
      L("td-suy-luan", "Suy luận nhí", "🤔", "Nghĩ một chút nhé", (level) =>
        bankQuiz(
          [
            { q: "Mẹ có 3 quả cam, cho bé 1 quả. Mẹ còn mấy quả?", options: ["2 quả", "3 quả", "4 quả", "1 quả"], answer: 0, explain: "3 − 1 = 2 quả." },
            { q: "Hôm nay là thứ hai, ngày mai là thứ mấy?", options: ["Thứ ba", "Thứ tư", "Chủ nhật", "Thứ sáu"], answer: 0, explain: "Sau thứ hai là thứ ba." },
            { q: "Con vật nào to nhất: voi, mèo, chuột?", options: ["Voi", "Mèo", "Chuột", "Bằng nhau"], answer: 0, explain: "Voi to nhất trong ba con." },
            { q: "Bé cao hơn em, em cao hơn bạn gấu bông. Ai thấp nhất?", options: ["Gấu bông", "Bé", "Em", "Không biết"], answer: 0, explain: "Gấu bông thấp nhất." },
            { q: "Một tuần có mấy ngày?", options: ["7 ngày", "5 ngày", "10 ngày", "3 ngày"], answer: 0, explain: "Một tuần có 7 ngày." },
            { q: "Xe đạp có mấy bánh?", options: ["2 bánh", "3 bánh", "4 bánh", "1 bánh"], answer: 0, explain: "Xe đạp có 2 bánh." },
          ],
          level,
          6,
        ),
      ),
    ],
  },
  {
    id: "tri-nho",
    name: "Trí nhớ",
    emoji: "🃏",
    color: "#d946ef",
    soft: "#fae2fe",
    desc: "Lật thẻ và ghi nhớ",
    lessons: [
      L("tn-lat-the-1", "Lật thẻ nhớ 1", "🐶", "Tìm 3 cặp giống nhau", () => [
        { kind: "memory", prompt: "Lật thẻ tìm các cặp giống nhau nhé!", emojis: sample(ANIMALS.map((a) => a.emoji), 3) },
        ...emojiQuiz(ANIMALS, "lop1", 2, () => "Đây là con gì?"),
      ]),
      L("tn-lat-the-2", "Lật thẻ nhớ 2", "🍎", "Tìm 4 cặp trái cây", () => [
        { kind: "memory", prompt: "Tìm 4 cặp trái cây giống nhau!", emojis: sample(FRUITS.map((f) => f.emoji), 4) },
      ]),
      L("tn-lat-the-3", "Lật thẻ nhớ 3", "⭐", "Tìm 6 cặp — thử thách!", () => [
        {
          kind: "memory",
          prompt: "Thử thách: tìm 6 cặp giống nhau!",
          emojis: sample([...ANIMALS.map((a) => a.emoji), ...FRUITS.map((f) => f.emoji)], 6),
        },
      ]),
      L("tn-nghe-nho", "Nghe và nhớ", "👂", "Nghe danh sách, chọn đúng", (level) =>
        Array.from({ length: 5 }, () => {
          const items = sample(ANIMALS, 3);
          const target = pick(items);
          const others = ANIMALS.filter((a) => !items.includes(a));
          return choice(
            `Bé vừa nghe: ${items.map((i) => i.name).join(", ")}. Con nào có trong danh sách?`,
            { label: target.name, emoji: target.emoji },
            others.map((o) => ({ label: o.name, emoji: o.emoji })),
            level,
            {
              speak: `Nghe nhé: ${items.map((i) => i.name).join(", ")}. Con nào có trong danh sách?`,
              explain: `${target.name} có trong danh sách bé vừa nghe.`,
              hint: "Bấm loa nghe lại danh sách nhé.",
            },
          );
        }),
      ),
    ],
  },
  {
    id: "dia-ly",
    name: "Địa lý",
    emoji: "🗺️",
    color: "#14b8a6",
    soft: "#d7f5f0",
    desc: "Việt Nam và thế giới",
    lessons: [
      L("dl-viet-nam", "Việt Nam của em", "🇻🇳", "Thủ đô, lá cờ, sông núi", (level) => bankQuiz(GEO_Q, level, 7)),
      L("dl-phuong-huong", "Phương hướng", "🧭", "Đông, tây, nam, bắc", (level) =>
        bankQuiz(
          [
            { q: "Mặt trời mọc ở hướng nào?", options: ["Hướng đông", "Hướng tây", "Hướng nam", "Hướng bắc"], answer: 0, explain: "Mặt trời mọc ở hướng đông.", display: "🌅" },
            { q: "Mặt trời lặn ở hướng nào?", options: ["Hướng tây", "Hướng đông", "Hướng nam", "Hướng bắc"], answer: 0, explain: "Mặt trời lặn ở hướng tây.", display: "🌇" },
            { q: "Trên bản đồ, phía trên thường là hướng nào?", options: ["Hướng bắc", "Hướng nam", "Hướng đông", "Hướng tây"], answer: 0, explain: "Trên bản đồ phía trên là hướng bắc.", display: "🗺️" },
            { q: "La bàn giúp bé làm gì?", options: ["Tìm phương hướng", "Đo nhiệt độ", "Xem giờ", "Nghe nhạc"], answer: 0, explain: "La bàn chỉ hướng bắc.", display: "🧭" },
            { q: "Biển Đông nằm ở phía nào của Việt Nam?", options: ["Phía đông", "Phía tây", "Phía bắc", "Ở giữa"], answer: 0, explain: "Biển Đông ở phía đông Việt Nam.", display: "🌊" },
          ],
          level,
          5,
        ),
      ),
      L("dl-vi-tri", "Vị trí quanh em", "📍", "Trên, dưới, trái, phải", (level) =>
        bankQuiz(
          [
            { q: "Quả táo 🍎 ở trên hay dưới cái bàn? 🍎\n🪑", options: ["Ở trên bàn", "Ở dưới bàn", "Bên trái bàn", "Trong bàn"], answer: 0, explain: "Táo nằm trên mặt bàn." },
            { q: "Con mèo ở đâu? 🪑\n🐱", options: ["Dưới ghế", "Trên ghế", "Sau ghế", "Trước ghế"], answer: 0, explain: "Mèo ở dưới ghế." },
            { q: "Ngôi sao ở phía nào của mặt trăng? ⭐ 🌙", options: ["Bên trái", "Bên phải", "Ở trên", "Ở dưới"], answer: 0, explain: "Sao ở bên trái mặt trăng." },
            { q: "Quả bóng ở phía nào của cái hộp? 📦 ⚽", options: ["Bên phải", "Bên trái", "Ở trên", "Ở trong"], answer: 0, explain: "Bóng ở bên phải hộp." },
            { q: "Chim bay ở đâu so với cây? 🐦\n🌳", options: ["Trên cây", "Dưới đất", "Trong hồ", "Sau núi"], answer: 0, explain: "Chim bay trên ngọn cây." },
          ],
          level,
          5,
        ),
      ),
    ],
  },
  {
    id: "thien-nhien",
    name: "Thiên nhiên",
    emoji: "🌳",
    color: "#65a30d",
    soft: "#ecf6d8",
    desc: "Mùa, cây cối, môi trường",
    lessons: [
      L("tnn-mua", "Bốn mùa", "🍂", "Xuân, hạ, thu, đông", (level) => bankQuiz(NATURE_Q, level, 7)),
      L("tnn-moi-truong", "Bảo vệ môi trường", "♻️", "Giữ trái đất xanh", (level) =>
        bankQuiz(
          [
            { q: "Bé tiết kiệm nước bằng cách nào?", options: ["Khóa vòi khi đánh răng", "Để vòi chảy mãi", "Đổ nước ra sân", "Tắm thật lâu"], answer: 0, explain: "Khóa vòi giúp tiết kiệm nước." },
            { q: "Túi ni-lông bỏ đi gây hại gì?", options: ["Khó phân hủy, hại môi trường", "Làm cây lớn nhanh", "Làm nước sạch", "Không hại gì"], answer: 0, explain: "Ni-lông rất lâu mới phân hủy." },
            { q: "Bé nên dùng gì thay túi ni-lông?", options: ["Túi vải dùng nhiều lần", "Nhiều túi ni-lông hơn", "Giấy ướt", "Không đựng gì"], answer: 0, explain: "Túi vải dùng lại được nhiều lần." },
            { q: "Ra khỏi phòng, bé làm gì với đèn?", options: ["Tắt đèn tiết kiệm điện", "Bật thêm đèn", "Để đèn sáng cả ngày", "Đập đèn"], answer: 0, explain: "Tắt đèn khi không dùng để tiết kiệm điện." },
            { q: "Chai nhựa cũ có thể làm gì?", options: ["Tái chế thành đồ mới", "Vứt xuống sông", "Đốt khói đen", "Chôn dưới sân"], answer: 0, explain: "Tái chế giúp giảm rác thải." },
          ],
          level,
          5,
        ),
      ),
      L("tnn-dong-vat", "Động vật hoang dã", "🦁", "Sư tử, voi, hươu cao cổ", (level) =>
        emojiQuiz(
          [
            { name: "sư tử", emoji: "🦁" },
            { name: "voi", emoji: "🐘" },
            { name: "hươu cao cổ", emoji: "🦒" },
            { name: "ngựa vằn", emoji: "🦓" },
            { name: "hổ", emoji: "🐯" },
            { name: "gấu trúc", emoji: "🐼" },
            { name: "cá sấu", emoji: "🐊" },
            { name: "chim cánh cụt", emoji: "🐧" },
          ],
          level,
          7,
          () => "Đây là con gì?",
        ),
      ),
    ],
  },
  {
    id: "van-dong",
    name: "Vận động",
    emoji: "🏃",
    color: "#f97316",
    soft: "#ffe9d6",
    desc: "Thể thao và sức khỏe",
    lessons: [
      L("vd-the-thao", "Môn thể thao", "⚽", "Bóng đá, bơi lội…", (level) =>
        emojiQuiz(SPORTS, level, 7, () => "Đây là môn thể thao nào?"),
      ),
      L("vd-suc-khoe", "Ăn uống khỏe mạnh", "🥗", "Chọn món tốt cho bé", (level) =>
        bankQuiz(
          [
            { q: "Món nào tốt cho sức khỏe của bé?", options: ["Rau xanh và trái cây", "Kẹo ngọt cả ngày", "Nước ngọt thay nước lọc", "Mì tôm mỗi bữa"], answer: 0, explain: "Rau và trái cây nhiều vitamin." },
            { q: "Bé nên uống gì nhiều nhất mỗi ngày?", options: ["Nước lọc", "Nước ngọt", "Cà phê", "Trà đặc"], answer: 0, explain: "Nước lọc tốt nhất cho cơ thể." },
            { q: "Bé nên ngủ mấy tiếng mỗi đêm?", options: ["Khoảng 10 tiếng", "2 tiếng", "Không cần ngủ", "20 tiếng"], answer: 0, explain: "Ngủ đủ giúp bé cao lớn, khỏe mạnh." },
            { q: "Vận động mỗi ngày giúp bé thế nào?", options: ["Khỏe mạnh, nhanh nhẹn", "Mệt và yếu", "Thấp đi", "Hay ốm"], answer: 0, explain: "Vận động giúp cơ thể khỏe mạnh." },
            { q: "Trước khi bơi, bé cần làm gì?", options: ["Khởi động và có người lớn trông", "Nhảy xuống ngay chỗ sâu", "Ăn thật no rồi bơi", "Bơi một mình"], answer: 0, explain: "Khởi động và luôn có người lớn trông." },
          ],
          level,
          5,
        ),
      ),
      L("vd-dem-buoc", "Đếm bước nhảy", "🤸", "Vừa nhảy vừa đếm số", (level) => countQ(level, 6)),
    ],
  },
  {
    id: "giao-thong",
    name: "Giao thông",
    emoji: "🚦",
    color: "#dc2626",
    soft: "#ffe0e0",
    desc: "An toàn trên đường",
    lessons: [
      L("gt-den", "Đèn giao thông", "🚥", "Đỏ dừng, xanh đi", (level) => bankQuiz(TRAFFIC_Q, level, 7)),
      L("gt-phuong-tien", "Xe cộ quanh em", "🚌", "Nhận biết phương tiện", (level) =>
        emojiQuiz(VEHICLES, level, 7, () => "Đây là phương tiện gì?"),
      ),
      L("gt-bien-bao", "Biển báo cơ bản", "⛔", "Hiểu biển báo đường bộ", (level) =>
        bankQuiz(
          [
            { q: "Biển tròn đỏ có gạch ngang ⛔ nghĩa là gì?", options: ["Cấm đi vào", "Được đi nhanh", "Chỗ đỗ xe", "Trạm xăng"], answer: 0, explain: "Biển cấm đi vào." },
            { q: "Biển tam giác vàng ⚠️ nghĩa là gì?", options: ["Cảnh báo nguy hiểm", "Được phép chạy nhanh", "Chỗ ăn uống", "Bãi biển"], answer: 0, explain: "Biển tam giác là biển cảnh báo." },
            { q: "Biển chữ P màu xanh 🅿️ nghĩa là gì?", options: ["Chỗ đỗ xe", "Cấm đỗ xe", "Bệnh viện", "Trường học"], answer: 0, explain: "Chữ P là nơi đỗ xe." },
            { q: "Vạch trắng kẻ ngang đường dành cho ai?", options: ["Người đi bộ qua đường", "Xe đua", "Máy bay", "Tàu hỏa"], answer: 0, explain: "Vạch kẻ cho người đi bộ." },
            { q: "Thấy biển trường học, xe phải làm gì?", options: ["Đi chậm, chú ý học sinh", "Bấm còi thật to", "Chạy nhanh qua", "Dừng giữa đường"], answer: 0, explain: "Gần trường học xe đi chậm để an toàn." },
          ],
          level,
          5,
        ),
      ),
    ],
  },
  {
    id: "tien-bac",
    name: "Tiền & mua sắm",
    emoji: "🪙",
    color: "#ca8a04",
    soft: "#fdf3cf",
    desc: "Đếm xu, mua đồ, tiết kiệm",
    lessons: [
      L("tb-dem-xu", "Đếm tiền xu", "🪙", "Cộng các đồng xu lại", (level) =>
        Array.from({ length: 6 }, () => {
          const coins = Array.from({ length: rnd(2, 4) }, () => pick([1, 2, 5]));
          const sum = coins.reduce((a, b) => a + b, 0);
          const options = numOptions(sum, level, 3);
          return {
            kind: "choice" as const,
            prompt: "Bé có tất cả bao nhiêu xu?",
            speak: "Bé có tất cả bao nhiêu xu?",
            display: coins.map((c) => `🪙${c}`).join("  +  "),
            options,
            answer: options.findIndex((o) => o.label === String(sum)),
            explain: `${coins.join(" + ")} = ${sum} xu.`,
            hint: "Cộng từng đồng xu một nhé.",
          };
        }),
      ),
      L("tb-mua-do", "Đi mua đồ", "🛒", "Trả tiền, nhận tiền thừa", (level) =>
        Array.from({ length: 6 }, () => {
          const item = pick([...FRUITS, { name: "bút chì", emoji: "✏️" }, { name: "quyển vở", emoji: "📓" }]);
          const price = rnd(2, 9);
          const paid = price + rnd(1, 5);
          const change = paid - price;
          const options = numOptions(change, level, 3);
          return {
            kind: "choice" as const,
            prompt: `${item.emoji} ${item.name} giá ${price} xu. Bé trả ${paid} xu. Cô bán hàng trả lại bé mấy xu?`,
            speak: `${item.name} giá ${price} xu. Bé trả ${paid} xu. Trả lại mấy xu?`,
            display: item.emoji,
            options,
            answer: options.findIndex((o) => o.label === String(change)),
            explain: `${paid} − ${price} = ${change} xu tiền thừa.`,
            hint: "Tiền thừa = tiền trả − giá món đồ.",
          };
        }),
      ),
      L("tb-tiet-kiem", "Bé tiết kiệm", "🐷", "Để dành tiền khôn ngoan", (level) =>
        bankQuiz(
          [
            { q: "Bé được lì xì, bé nên làm gì?", options: ["Bỏ heo đất tiết kiệm một phần", "Tiêu hết ngay", "Vứt đi", "Cho hết bạn"], answer: 0, explain: "Tiết kiệm giúp bé mua được món mình thích sau này.", display: "🐷" },
            { q: "Món đồ 10 xu và món đồ 7 xu, món nào rẻ hơn?", options: ["Món 7 xu", "Món 10 xu", "Bằng nhau", "Không biết"], answer: 0, explain: "7 nhỏ hơn 10 nên rẻ hơn." },
            { q: "Bé muốn mua đồ chơi 20 xu, bé có 15 xu. Bé cần thêm mấy xu?", options: ["5 xu", "3 xu", "10 xu", "1 xu"], answer: 0, explain: "20 − 15 = 5 xu nữa." },
            { q: "Tiết kiệm tiền giúp bé điều gì?", options: ["Mua được món mình mơ ước", "Không có ích gì", "Làm heo đất nặng", "Mất tiền"], answer: 0, explain: "Để dành dần dần sẽ đủ mua món bé thích." },
          ],
          level,
          4,
        ),
      ),
    ],
  },
  {
    id: "thoi-gian",
    name: "Thời gian",
    emoji: "🕐",
    color: "#7c5cfc",
    soft: "#e9e2ff",
    desc: "Đồng hồ, ngày, tháng",
    lessons: [
      L("tg-dong-ho", "Xem đồng hồ", "⏰", "Kim ngắn chỉ giờ", (level) =>
        Array.from({ length: 6 }, () => {
          const h = rnd(1, 12);
          const m = level === "lop2" ? pick([0, 15, 30, 45]) : pick([0, 30]);
          const label = m === 0 ? `${h} giờ` : `${h} giờ ${m} phút`;
          const wrongs = [1, 2, 3].map((d) => {
            const wh = ((h + d - 1) % 12) + 1;
            return { label: m === 0 ? `${wh} giờ` : `${wh} giờ ${m} phút` };
          });
          return choice("Đồng hồ chỉ mấy giờ?", { label }, wrongs, level, {
            clock: { h, m },
            speak: "Đồng hồ chỉ mấy giờ?",
            explain: `Kim ngắn chỉ ${h}, kim dài chỉ ${m === 0 ? "số 12" : `${m} phút`} — đó là ${label}.`,
            hint: "Kim ngắn chỉ giờ, kim dài chỉ phút.",
          });
        }),
      ),
      L("tg-thu", "Ngày trong tuần", "📅", "Thứ hai đến chủ nhật", () => [
        {
          kind: "order",
          prompt: "Xếp các ngày trong tuần đúng thứ tự",
          speak: "Xếp các ngày trong tuần",
          items: ["Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm"],
          explain: "Thứ hai → thứ ba → thứ tư → thứ năm.",
          hint: "Tuần học bắt đầu từ thứ hai.",
        },
        {
          kind: "order",
          prompt: "Xếp tiếp các ngày cuối tuần",
          speak: "Xếp các ngày cuối tuần",
          items: ["Thứ sáu", "Thứ bảy", "Chủ nhật"],
          explain: "Thứ sáu → thứ bảy → chủ nhật.",
          hint: "Chủ nhật là ngày cuối tuần.",
        },
        ...bankQuiz(
          [
            { q: "Một tuần có mấy ngày?", options: ["7 ngày", "5 ngày", "6 ngày", "10 ngày"], answer: 0, explain: "Một tuần có 7 ngày." },
            { q: "Ngày nào bé thường được nghỉ học?", options: ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư"], answer: 0, explain: "Chủ nhật là ngày nghỉ." },
            { q: "Sau thứ sáu là thứ mấy?", options: ["Thứ bảy", "Thứ hai", "Chủ nhật", "Thứ năm"], answer: 0, explain: "Sau thứ sáu là thứ bảy." },
          ],
          "lop1",
          3,
        ),
      ]),
      L("tg-buoi", "Sáng, trưa, chiều, tối", "🌅", "Các buổi trong ngày", (level) =>
        bankQuiz(
          [
            { q: "Mặt trời mọc, bé thức dậy đi học là buổi nào?", options: ["Buổi sáng", "Buổi tối", "Buổi trưa", "Nửa đêm"], answer: 0, explain: "Buổi sáng bé thức dậy đi học.", display: "🌅" },
            { q: "Mặt trời lên cao nhất, bé ăn cơm là buổi nào?", options: ["Buổi trưa", "Buổi sáng", "Buổi tối", "Buổi chiều"], answer: 0, explain: "Buổi trưa bé ăn cơm và nghỉ ngơi.", display: "☀️" },
            { q: "Trời tối, bé ăn tối và chuẩn bị ngủ là buổi nào?", options: ["Buổi tối", "Buổi sáng", "Buổi trưa", "Buổi chiều"], answer: 0, explain: "Buổi tối cả nhà quây quần.", display: "🌙" },
            { q: "Tan học, trời còn sáng, bé chơi với bạn là buổi nào?", options: ["Buổi chiều", "Buổi tối", "Buổi sáng", "Nửa đêm"], answer: 0, explain: "Buổi chiều bé tan học về nhà.", display: "🌇" },
            { q: "Một ngày có bao nhiêu giờ?", options: ["24 giờ", "12 giờ", "10 giờ", "60 giờ"], answer: 0, explain: "Một ngày đêm có 24 giờ.", display: "🕐" },
            { q: "Một năm có bao nhiêu tháng?", options: ["12 tháng", "10 tháng", "7 tháng", "24 tháng"], answer: 0, explain: "Một năm có 12 tháng.", display: "📅" },
          ],
          level,
          6,
        ),
      ),
    ],
  },
  {
    id: "tro-choi",
    name: "Trò chơi",
    emoji: "🎮",
    color: "#ff5d8f",
    soft: "#ffe0ec",
    desc: "Dùng vé để chơi game",
    lessons: [],
  },
];

export const subjectById = (id: string) => SUBJECTS.find((s) => s.id === id);

export const AVATARS = ["🦊", "🐰", "🐱", "🐶", "🦁", "🐼", "🦄", "🐸", "🦉", "🐯", "🐷", "🤖"];

export const PETS: { id: string; name: string; emoji: string }[] = [
  { id: "cat", name: "Mèo", emoji: "🐱" },
  { id: "dog", name: "Chó", emoji: "🐶" },
  { id: "rabbit", name: "Thỏ", emoji: "🐰" },
  { id: "panda", name: "Gấu trúc", emoji: "🐼" },
  { id: "fox", name: "Cáo", emoji: "🦊" },
  { id: "owl", name: "Cú mèo", emoji: "🦉" },
  { id: "penguin", name: "Chim cánh cụt", emoji: "🐧" },
  { id: "unicorn", name: "Kỳ lân", emoji: "🦄" },
];

export const PRAISE = [
  "Giỏi quá! 🎉",
  "Đúng rồi, bé siêu lắm! ⭐",
  "Hoan hô bé! 👏",
  "Chính xác! Bé thật thông minh! 🌟",
  "Tuyệt vời! Tiếp tục nhé! 🚀",
];
