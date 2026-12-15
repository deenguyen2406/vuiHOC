// Giọng đọc cho bé.
// - Câu cố định (chữ cái, tiếng ghép, từ tiếng Anh, câu khen…): phát clip thu
//   sẵn chuẩn giọng, không phụ thuộc máy của bé có giọng tiếng Việt hay không.
// - Câu sinh ngẫu nhiên (toán, đếm số…): đọc bằng giọng thiết bị sau khi
//   chuẩn hoá (số thành chữ, tên chữ cái), chọn giọng tiếng Việt tốt nhất
//   máy có; bố mẹ đổi được giọng/tốc độ trong Góc bố mẹ.
import { AUDIO_CLIPS } from "./audioClips";
import { normalizeForSpeech } from "./speechText";

export type SpeechLang = "vi" | "en";

const RATE_KEY = "kids.speechRate";
const voiceKey = (lang: SpeechLang) => `kids.voice.${lang}`;

export function getSpeechRate(): number {
  try {
    const v = Number(localStorage.getItem(RATE_KEY));
    return v >= 0.7 && v <= 1.1 ? v : 0.92;
  } catch {
    return 0.92;
  }
}
export function setSpeechRate(rate: number) {
  try {
    localStorage.setItem(RATE_KEY, String(rate));
  } catch {
    /* bỏ qua */
  }
}
export function getPreferredVoiceURI(lang: SpeechLang): string {
  try {
    return localStorage.getItem(voiceKey(lang)) ?? "";
  } catch {
    return "";
  }
}
export function setPreferredVoiceURI(lang: SpeechLang, uri: string) {
  try {
    if (uri) localStorage.setItem(voiceKey(lang), uri);
    else localStorage.removeItem(voiceKey(lang));
  } catch {
    /* bỏ qua */
  }
}

// ---------- danh sách giọng của thiết bị ----------
let voicesCache: SpeechSynthesisVoice[] = [];
let voicesHooked = false;

export function refreshVoices(): SpeechSynthesisVoice[] {
  if (!("speechSynthesis" in window)) return [];
  voicesCache = window.speechSynthesis.getVoices();
  if (!voicesHooked) {
    voicesHooked = true;
    window.speechSynthesis.addEventListener?.("voiceschanged", () => {
      voicesCache = window.speechSynthesis.getVoices();
    });
  }
  return voicesCache;
}

export function listVoices(lang: SpeechLang): SpeechSynthesisVoice[] {
  return refreshVoices()
    .filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith(lang))
    .sort((a, b) => rankVoice(b, lang) - rankVoice(a, lang));
}

/** Ưu tiên giọng tự nhiên/chất lượng cao, tránh giọng "compact" đọc như robot. */
function rankVoice(v: SpeechSynthesisVoice, lang: SpeechLang): number {
  const name = v.name.toLowerCase();
  const vlang = v.lang.toLowerCase().replace("_", "-");
  let score = 0;
  if (vlang === (lang === "vi" ? "vi-vn" : "en-us")) score += 40;
  else if (vlang.startsWith(lang)) score += 20;
  if (name.includes("google")) score += 30;
  if (name.includes("hoaimy") || name.includes("namminh")) score += 30;
  if (name.includes("natural") || name.includes("neural")) score += 25;
  if (name.includes("siri")) score += 25;
  if (name.includes("linh")) score += 20;
  if (name.includes("premium") || name.includes("enhanced")) score += 20;
  if (name.includes("microsoft")) score += 10;
  if (v.localService) score += 2;
  if (name.includes("compact")) score -= 30;
  if (name.includes("eloquence")) score -= 20;
  return score;
}

function pickVoice(lang: SpeechLang): SpeechSynthesisVoice | undefined {
  const voices = listVoices(lang);
  const preferred = getPreferredVoiceURI(lang);
  if (preferred) {
    const found = voices.find((v) => v.voiceURI === preferred);
    if (found) return found;
  }
  return voices[0];
}

// ---------- phát clip thu sẵn ----------
let currentAudio: HTMLAudioElement | null = null;
// Giữ tham chiếu utterance để Chrome không thu hồi giữa chừng.
let liveUtterances: SpeechSynthesisUtterance[] = [];

export function stopSpeech() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  liveUtterances = [];
}

/** Mở khoá âm thanh sau lần chạm đầu tiên (iOS chặn phát tự động). */
export function primeAudio() {
  refreshVoices();
  try {
    const a = new Audio();
    a.muted = true;
    void a.play().catch(() => undefined);
  } catch {
    /* bỏ qua */
  }
}

function playClip(url: string, onFail: () => void) {
  const audio = new Audio(url);
  audio.playbackRate = getSpeechRate() / 0.92;
  currentAudio = audio;
  audio.onended = () => {
    if (currentAudio === audio) currentAudio = null;
  };
  audio.onerror = () => {
    if (currentAudio === audio) currentAudio = null;
    onFail();
  };
  void audio.play().catch(() => {
    if (currentAudio === audio) currentAudio = null;
    onFail();
  });
}

function speakWithDevice(text: string, lang: SpeechLang) {
  if (!("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  const spoken = normalizeForSpeech(text, lang);
  if (!spoken) return;
  // Chia câu dài thành từng câu ngắn: Chrome cắt giọng sau ~15 giây.
  const chunks = spoken.match(/[^.!?…]+[.!?…]*/g)?.map((c) => c.trim()).filter(Boolean) ?? [spoken];
  const voice = pickVoice(lang);
  const utterances = chunks.map((chunk) => {
    const u = new SpeechSynthesisUtterance(chunk);
    u.lang = lang === "en" ? "en-US" : "vi-VN";
    if (voice) u.voice = voice;
    u.rate = getSpeechRate();
    u.pitch = 1;
    return u;
  });
  liveUtterances = utterances;
  const start = () => {
    try {
      synth.resume();
    } catch {
      /* bỏ qua */
    }
    for (const u of utterances) synth.speak(u);
  };
  if (synth.speaking || synth.pending) {
    // iOS hay nuốt câu nếu speak ngay sau cancel trong cùng một nhịp.
    synth.cancel();
    window.setTimeout(start, 80);
  } else {
    start();
  }
}

/** Đọc một câu: ưu tiên clip thu sẵn, không có thì giọng thiết bị. */
export function speak(text: string, lang: SpeechLang, enabled: boolean) {
  if (!enabled || !text.trim()) return;
  stopSpeech();
  const clip = AUDIO_CLIPS[`${lang}:${text.trim()}`];
  if (clip) {
    playClip(clip, () => speakWithDevice(text, lang));
    return;
  }
  speakWithDevice(text, lang);
}
