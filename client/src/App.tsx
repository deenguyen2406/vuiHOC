import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
ArrowLeft,
ArrowDown,
ArrowRight,
ArrowUp,
CalendarCheck,
Coins,
Download,
Eraser,
Gamepad2,
Home,
Lock,
PawPrint,
Play,
RotateCcw,
ShoppingBag,
Star,
Ticket,
Trash2,
Trophy,
Volume2,
VolumeX,
} from "lucide-react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import {
AVATARS,
LEVELS,
PETS,
PRAISE,
SUBJECTS,
pick,
shuffle,
subjectById,
type Level,
type Question,
type Subject,
} from "./data";
import { GAMES, GamePlayer, MemoryBoard, beep } from "./games";
import {
getPreferredVoiceURI,
getSpeechRate,
listVoices,
primeAudio,
setPreferredVoiceURI,
setSpeechRate,
speak,
stopSpeech,
type SpeechLang,
} from "./speech";
import heroImg from "./assets/hero.webp";
import sourceZipUrl from "./assets/source-code.zip";

const FIELDS = actionFields<typeof Actions>();

type State = ApiResponse<typeof api, "getState">;
type Profile = State["profile"];
type ShopItem = State["shop"][number];

type View =
  | { name: "home" }
  | { name: "subject"; id: string }
  | { name: "lesson"; subjectId: string; lessonId: string }
  | { name: "pet" }
  | { name: "shop" }
  | { name: "games" }
  | { name: "game"; id: string }
  | { name: "parent" }
  | { name: "setup" };

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function Stars({ n, size = 18 }: { n: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${n} trên 3 sao`}>
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          size={size}
          className={i <= n ? "fill-amber-400 text-amber-400" : "text-slate-300"}
        />
      ))}
    </span>
  );
}

export function App() {
  const queryClient = useQueryClient();
  const state = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const [view, setView] = useState<View>({ name: "home" });
  useEffect(() => {
    const prime = () => primeAudio();
    window.addEventListener("pointerdown", prime, { once: true });
    return () => window.removeEventListener("pointerdown", prime);
  }, []);
  const [toast, setToast] = useState("");

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ["state"] }),
    [queryClient],
  );
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3500);
  }, []);

  const updateProfile = useMutation({
    mutationFn: (args: Parameters<typeof api.updateProfile>[0]) => api.updateProfile(args),
    onSettled: invalidate,
    onError: () => showToast("Chưa lưu được, bé thử lại nhé."),
  });

  if (state.isPending) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3">
        <div className="animate-bounce text-6xl">🦊</div>
        <p className="font-display text-xl font-bold text-sky-800">Đang mở lớp học…</p>
      </div>
    );
  }
  if (state.error || !state.data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="text-6xl">🌧️</div>
        <p className="font-display text-xl font-bold">Chưa tải được lớp học</p>
        <button
          type="button"
          className="btn-chunky bg-[#ff7a45] text-white"
          onClick={() => state.refetch()}
        >
          Thử lại
        </button>
      </div>
    );
  }

  const data = state.data;
  const profile = data.profile;
  const inLesson = view.name === "lesson";

  return (
    <div className="mx-auto min-h-screen w-full max-w-5xl">
      {/* Thanh trạng thái */}
      <header className="sticky top-0 z-30 bg-[#bde7ff]/85 pt-safe backdrop-blur">
        <div className="flex items-center gap-2 px-3 py-2 sm:px-5">
          <button
            type="button"
            onClick={() => setView({ name: "setup" })}
            aria-label="Hồ sơ của bé"
            className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 shadow-[0_3px_0_rgba(0,0,0,0.1)]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-2xl">
              {profile.avatar}
            </span>
            <span className="text-left leading-tight">
              <span className="block font-display text-sm font-bold">{profile.name}</span>
              <span className="block text-[11px] font-semibold text-sky-700">
                {LEVELS.find((l) => l.id === profile.level)?.name}
                {profile.streak > 0 ? ` · 🔥 ${profile.streak} ngày` : ""}
              </span>
            </span>
          </button>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <span className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1.5 font-display text-sm font-bold shadow-[0_3px_0_rgba(0,0,0,0.1)]">
              <Coins size={16} className="text-amber-500" /> {profile.coins}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1.5 font-display text-sm font-bold shadow-[0_3px_0_rgba(0,0,0,0.1)]">
              <Star size={16} className="fill-amber-400 text-amber-400" /> {data.totalStars}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1.5 font-display text-sm font-bold shadow-[0_3px_0_rgba(0,0,0,0.1)]">
              <Ticket size={16} className="text-pink-500" /> {profile.tickets}
            </span>
            <button
              type="button"
              aria-label={profile.soundOn ? "Tắt tiếng" : "Bật tiếng"}
              onClick={() => {
                if (profile.soundOn) stopSpeech();
                updateProfile.mutate({ soundOn: !profile.soundOn });
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-[0_3px_0_rgba(0,0,0,0.1)]"
            >
              {profile.soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
            <button
              type="button"
              aria-label="Góc bố mẹ"
              onClick={() => setView({ name: "parent" })}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-[0_3px_0_rgba(0,0,0,0.1)]"
            >
              <Lock size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className={`px-3 sm:px-5 ${inLesson ? "pb-8" : "pb-28"}`}>
        {view.name === "home" && (
          <HomeView
            data={data}
            go={setView}
            showToast={showToast}
            invalidate={invalidate}
          />
        )}
        {view.name === "subject" && (
          <SubjectView
            subject={subjectById(view.id) as Subject}
            data={data}
            go={setView}
          />
        )}
        {view.name === "lesson" && (
          <LessonPlayer
            key={`${view.subjectId}-${view.lessonId}`}
            subjectId={view.subjectId}
            lessonId={view.lessonId}
            profile={profile}
            go={setView}
            invalidate={invalidate}
          />
        )}
        {view.name === "pet" && (
          <PetView data={data} go={setView} showToast={showToast} invalidate={invalidate} />
        )}
        {view.name === "shop" && (
          <ShopView data={data} showToast={showToast} invalidate={invalidate} />
        )}
        {view.name === "games" && (
          <GamesView data={data} go={setView} showToast={showToast} invalidate={invalidate} />
        )}
        {view.name === "game" && (
          <GameView gameId={view.id} go={setView} invalidate={invalidate} showToast={showToast} />
        )}
        {view.name === "parent" && (
          <ParentView data={data} go={setView} showToast={showToast} invalidate={invalidate} />
        )}
        {view.name === "setup" && (
          <SetupView profile={profile} go={setView} invalidate={invalidate} showToast={showToast} />
        )}
      </main>

      {toast && (
        <div
          role="status"
          className="animate-pop fixed bottom-24 left-1/2 z-50 w-[92%] max-w-md -translate-x-1/2 rounded-3xl bg-slate-800 px-5 py-3 text-center font-display font-bold text-white shadow-xl"
        >
          {toast}
        </div>
      )}

      {!inLesson && (
        <nav className="fixed inset-x-0 bottom-0 z-30 bg-white/95 shadow-[0_-4px_20px_rgba(90,140,190,0.18)] backdrop-blur">
          <div className="mx-auto grid max-w-lg grid-cols-5 pb-safe">
            {(
              [
                { label: "Trang chủ", icon: Home, target: { name: "home" } as View },
                { label: "Thú cưng", icon: PawPrint, target: { name: "pet" } as View },
                { label: "Trò chơi", icon: Gamepad2, target: { name: "games" } as View },
                { label: "Cửa hàng", icon: ShoppingBag, target: { name: "shop" } as View },
                { label: "Bố mẹ", icon: Lock, target: { name: "parent" } as View },
              ] as const
            ).map((tab) => {
              const active =
                view.name === tab.target.name ||
                (tab.target.name === "home" && view.name === "subject");
              const Icon = tab.icon;
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => setView(tab.target)}
                  aria-label={tab.label}
                  className={`flex flex-col items-center gap-0.5 py-2 font-display text-xs font-bold ${
                    active ? "text-[#ff7a45]" : "text-slate-500"
                  }`}
                >
                  <Icon size={24} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}

// ================= Trang chủ =================
function HomeView({
  data,
  go,
  showToast,
  invalidate,
}: {
  data: State;
  go: (v: View) => void;
  showToast: (m: string) => void;
  invalidate: () => void;
}) {
  const { profile } = data;
  const checkedToday = profile.lastCheckinDate === todayStr();
  const checkIn = useMutation({
    mutationFn: () => api.checkIn({ today: todayStr() }),
    onSuccess: (r) => {
      if (r.already) showToast("Hôm nay bé đã điểm danh rồi!");
      else
        showToast(
          `Điểm danh ngày ${r.dayIndex + 1}: +${r.coinsEarned} xu${r.ticketsEarned ? ` +${r.ticketsEarned} vé` : ""} 🎉`,
        );
      invalidate();
    },
    onError: () => showToast("Chưa điểm danh được, thử lại nhé."),
  });

  const progressMap = new Map(data.progress.map((p) => [`${p.subjectId}/${p.lessonId}`, p]));
  const subjectStars = (s: Subject) =>
    s.lessons.reduce((sum, l) => sum + (progressMap.get(`${s.id}/${l.id}`)?.stars ?? 0), 0);
  const subjectDone = (s: Subject) =>
    s.lessons.filter((l) => (progressMap.get(`${s.id}/${l.id}`)?.stars ?? 0) > 0).length;

  // Bài học tiếp theo: môn học gần nhất còn bài chưa xong, hoặc bài đầu tiên chưa học
  const nextLesson = useMemo(() => {
    const lastSubject = data.sessions[0]?.subjectId;
    const ordered = [...SUBJECTS].sort((a, b) =>
      a.id === lastSubject ? -1 : b.id === lastSubject ? 1 : 0,
    );
    for (const s of ordered) {
      for (const l of s.lessons) {
        if ((progressMap.get(`${s.id}/${l.id}`)?.stars ?? 0) === 0) {
          return { subject: s, lesson: l };
        }
      }
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const pet = PETS.find((p) => p.id === profile.petSpecies) ?? PETS[0];

  return (
    <div>
      {/* Hero */}
      <section className="card-toy mt-3 overflow-hidden">
        <img
          src={heroImg}
          alt="Bé và các bạn thú học tập trên đảo mây với cầu vồng"
          className="h-44 w-full object-cover object-center sm:h-60"
        />
        <div className="flex flex-wrap items-center gap-3 px-5 py-4">
          <div className="min-w-52 flex-1">
            <h1 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
              Chào {profile.name}! 👋
            </h1>
            <p className="text-sm font-medium text-[var(--dim)]">
              Hôm nay bé muốn học môn gì nào? Học bài để nhận sao, xu và vé chơi game nhé!
            </p>
          </div>
          {nextLesson && (
            <button
              type="button"
              className="btn-chunky bg-[#ff7a45] text-white"
              onClick={() =>
                go({
                  name: "lesson",
                  subjectId: nextLesson.subject.id,
                  lessonId: nextLesson.lesson.id,
                })
              }
            >
              <Play size={20} /> Học tiếp: {nextLesson.lesson.title}
            </button>
          )}
        </div>
      </section>

      {!profile.onboarded && (
        <button
          type="button"
          onClick={() => go({ name: "setup" })}
          className="mt-4 flex w-full items-center gap-3 rounded-3xl bg-violet-500 px-5 py-4 text-left text-white shadow-[0_5px_0_rgba(0,0,0,0.18)]"
        >
          <span className="text-4xl">🎒</span>
          <span>
            <span className="block font-display text-lg font-bold">
              Đặt tên và chọn cấp độ cho bé
            </span>
            <span className="block text-sm opacity-90">
              Chọn hình đại diện, cấp Mầm / Chồi / Lớp 1 / Lớp 2 và bạn thú cưng
            </span>
          </span>
        </button>
      )}

      {/* Điểm danh 7 ngày */}
      <section className="card-toy mt-4 px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <CalendarCheck className="text-emerald-500" /> Điểm danh 7 ngày
            {profile.streak > 0 && (
              <span className="rounded-full bg-orange-100 px-2 py-0.5 text-sm text-orange-700">
                🔥 {profile.streak} ngày liên tục
              </span>
            )}
          </h2>
          <button
            type="button"
            disabled={checkedToday || checkIn.isPending}
            onClick={() => checkIn.mutate()}
            className="btn-chunky bg-emerald-500 px-4 text-white disabled:bg-slate-300"
          >
            {checkedToday ? "Đã điểm danh ✓" : "Điểm danh"}
          </button>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {data.checkinRewards.map((r, i) => {
            const done = checkedToday
              ? i <= (profile.checkinDay + 6) % 7 && profile.checkinDay !== 0
                ? true
                : i < profile.checkinDay
              : i < profile.checkinDay;
            const isToday = !checkedToday && i === profile.checkinDay;
            return (
              <div
                key={i}
                className={`rounded-2xl px-1 py-2 text-center ${
                  done
                    ? "bg-emerald-100 text-emerald-800"
                    : isToday
                      ? "animate-wiggle bg-amber-100 text-amber-800 ring-2 ring-amber-400"
                      : "bg-slate-50 text-slate-500"
                }`}
              >
                <div className="text-[11px] font-bold">Ngày {i + 1}</div>
                <div className="text-lg leading-tight">{r.tickets ? "🎟️" : "🪙"}</div>
                <div className="text-[11px] font-semibold">
                  {done ? "✓" : r.tickets ? `${r.tickets} vé` : `${r.coins} xu`}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bản đồ môn học */}
      <h2 className="mt-6 font-display text-2xl font-extrabold">🗺️ Bản đồ học tập</h2>
      <p className="text-sm font-medium text-[var(--dim)]">
        19 môn học và trò chơi — chạm vào một môn để bắt đầu!
      </p>
      <section className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {SUBJECTS.map((s) => {
          const done = subjectDone(s);
          const total = s.lessons.length;
          return (
            <button
              key={s.id}
              type="button"
              aria-label={`Môn ${s.name}`}
              onClick={() =>
                s.id === "tro-choi" ? go({ name: "games" }) : go({ name: "subject", id: s.id })
              }
              className="card-toy group p-4 text-left transition hover:-translate-y-0.5"
              style={{ background: `linear-gradient(160deg, ${s.soft}, #ffffff 75%)` }}
            >
              <span
                className="flex h-14 w-14 items-center justify-center rounded-2xl text-3xl shadow-[0_4px_0_rgba(0,0,0,0.12)]"
                style={{ background: s.color }}
              >
                {s.emoji}
              </span>
              <span className="mt-2 block font-display text-lg font-bold leading-tight">
                {s.name}
              </span>
              <span className="block text-xs font-medium text-[var(--dim)]">{s.desc}</span>
              {total > 0 ? (
                <>
                  <span className="mt-2 block h-2.5 overflow-hidden rounded-full bg-slate-200">
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${total ? (done / total) * 100 : 0}%`,
                        background: s.color,
                      }}
                    />
                  </span>
                  <span className="mt-1 flex items-center justify-between text-xs font-bold text-slate-600">
                    <span>
                      {done}/{total} bài
                    </span>
                    <span className="flex items-center gap-0.5">
                      <Star size={13} className="fill-amber-400 text-amber-400" />
                      {subjectStars(s)}
                    </span>
                  </span>
                </>
              ) : (
                <span className="mt-2 block text-xs font-bold text-pink-600">
                  🎟️ Dùng vé để chơi · bé có {profile.tickets} vé
                </span>
              )}
            </button>
          );
        })}
      </section>

      {/* Thú cưng + trò chơi */}
      <section className="mt-5 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => go({ name: "pet" })}
          className="card-toy flex items-center gap-4 bg-gradient-to-br from-pink-50 to-white p-5 text-left"
        >
          <span className="animate-float text-6xl">{pet?.emoji}</span>
          <span>
            <span className="block font-display text-xl font-bold">
              {profile.petName} đang chờ bé!
            </span>
            <span className="block text-sm font-medium text-[var(--dim)]">
              Cho ăn, chơi cùng và trang trí phòng cho bạn ấy
            </span>
            <span className="mt-1 block text-sm">
              🍗 {profile.petHunger} · 💖 {profile.petHappy} · ⚡ {profile.petEnergy}
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => go({ name: "games" })}
          className="card-toy flex items-center gap-4 bg-gradient-to-br from-violet-50 to-white p-5 text-left"
        >
          <span className="animate-float text-6xl">🎮</span>
          <span>
            <span className="block font-display text-xl font-bold">Khu trò chơi</span>
            <span className="block text-sm font-medium text-[var(--dim)]">
              Mê cung, Sudoku, bắt trái cây, đập chuột chũi…
            </span>
            <span className="mt-1 block text-sm font-bold text-pink-600">
              🎟️ Bé có {profile.tickets} vé chơi
            </span>
          </span>
        </button>
      </section>
    </div>
  );
}

// ================= Môn học: đường bài học =================
function SubjectView({
  subject,
  data,
  go,
}: {
  subject: Subject;
  data: State;
  go: (v: View) => void;
}) {
  const progressMap = new Map(data.progress.map((p) => [`${p.subjectId}/${p.lessonId}`, p]));
  return (
    <div>
      <div
        className="mt-3 rounded-[2rem] px-5 py-5 text-white shadow-[0_6px_0_rgba(0,0,0,0.15)]"
        style={{ background: subject.color }}
      >
        <button
          type="button"
          onClick={() => go({ name: "home" })}
          className="mb-2 flex items-center gap-1 rounded-full bg-white/25 px-3 py-1 font-display text-sm font-bold"
        >
          <ArrowLeft size={16} /> Bản đồ
        </button>
        <h1 className="font-display text-3xl font-extrabold">
          {subject.emoji} {subject.name}
        </h1>
        <p className="font-medium opacity-95">
          {subject.desc} · Cấp {LEVELS.find((l) => l.id === data.profile.level)?.name} ·{" "}
          {subject.lessons.length} bài học
        </p>
      </div>

      <div className="relative mx-auto mt-6 max-w-md">
        <div className="absolute bottom-6 left-1/2 top-6 w-2 -translate-x-1/2 rounded-full bg-[repeating-linear-gradient(180deg,#fbbf24_0_10px,transparent_10px_20px)] opacity-60" />
        <div className="relative flex flex-col gap-5">
          {subject.lessons.map((lesson, i) => {
            const prog = progressMap.get(`${subject.id}/${lesson.id}`);
            const stars = prog?.stars ?? 0;
            const prevStars =
              i === 0
                ? 1
                : (progressMap.get(`${subject.id}/${subject.lessons[i - 1]?.id}`)?.stars ?? 0);
            const locked = prevStars === 0;
            const offset = i % 2 === 0 ? "-translate-x-6 sm:-translate-x-14" : "translate-x-6 sm:translate-x-14";
            return (
              <div key={lesson.id} className={`flex justify-center ${offset}`}>
                <button
                  type="button"
                  disabled={locked}
                  aria-label={`Bài ${lesson.title}${locked ? " (chưa mở khóa)" : ""}`}
                  onClick={() =>
                    go({ name: "lesson", subjectId: subject.id, lessonId: lesson.id })
                  }
                  className={`card-toy flex w-72 items-center gap-3 p-4 text-left transition ${
                    locked ? "opacity-60" : "hover:-translate-y-0.5"
                  }`}
                >
                  <span
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-3xl shadow-[0_4px_0_rgba(0,0,0,0.15)]"
                    style={{ background: locked ? "#cbd5e1" : subject.soft }}
                  >
                    {locked ? "🔒" : lesson.emoji}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-base font-bold leading-tight">
                      {i + 1}. {lesson.title}
                    </span>
                    <span className="block truncate text-xs font-medium text-[var(--dim)]">
                      {locked ? "Học bài trước để mở khóa" : lesson.desc}
                    </span>
                    <Stars n={stars} size={16} />
                  </span>
                  {!locked && (
                    <span
                      className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
                      style={{ background: subject.color }}
                    >
                      <Play size={18} />
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ================= Engine bài học =================
interface MistakeRec {
  question: string;
  correctAnswer: string;
  chosenAnswer: string;
}

function LessonPlayer({
  subjectId,
  lessonId,
  profile,
  go,
  invalidate,
}: {
  subjectId: string;
  lessonId: string;
  profile: Profile;
  go: (v: View) => void;
  invalidate: () => void;
}) {
  const subject = subjectById(subjectId) as Subject;
  const lesson = subject.lessons.find((l) => l.id === lessonId);
  const [attempt, setAttempt] = useState(0);
  const questions = useMemo(
    () => (lesson ? lesson.gen(profile.level as Level) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lessonId, attempt],
  );
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [mistakes, setMistakes] = useState<MistakeRec[]>([]);
  const [feedback, setFeedback] = useState<null | { ok: boolean; text: string }>(null);
  const [finished, setFinished] = useState<null | {
    stars: number;
    coins: number;
    tickets: number;
  }>(null);
  const submittedRef = useRef(false);

  const complete = useMutation({
    mutationFn: (args: Parameters<typeof api.completeLesson>[0]) =>
      api.completeLesson(args),
    onSuccess: (r) => {
      setFinished({ stars: r.stars, coins: r.coinsEarned, tickets: r.ticketsEarned });
      invalidate();
    },
    onError: () => {
      setFinished({ stars: 1, coins: 0, tickets: 0 });
    },
  });

  if (!lesson) return <p className="py-10 text-center">Không tìm thấy bài học.</p>;

  const scored = questions.filter((q) => q.kind !== "learn");
  const current = questions[idx];

  const advance = (ok: boolean | null, mistake?: MistakeRec) => {
    const nextResults = ok === null ? results : [...results, ok];
    const nextMistakes = mistake ? [...mistakes, mistake] : mistakes;
    setResults(nextResults);
    setMistakes(nextMistakes);
    setFeedback(null);
    if (idx + 1 >= questions.length) {
      if (!submittedRef.current) {
        submittedRef.current = true;
        complete.mutate({
          subjectId,
          lessonId,
          lessonTitle: lesson.title,
          correct: nextResults.filter(Boolean).length,
          total: Math.max(1, scored.length),
          mistakes: nextMistakes,
        });
      }
    } else {
      setIdx(idx + 1);
    }
  };

  const restart = () => {
    submittedRef.current = false;
    setAttempt((a) => a + 1);
    setIdx(0);
    setResults([]);
    setMistakes([]);
    setFeedback(null);
    setFinished(null);
  };

  const lessonIndex = subject.lessons.findIndex((l) => l.id === lessonId);
  const nextLesson = subject.lessons[lessonIndex + 1];

  if (finished) {
    const correct = results.filter(Boolean).length;
    return (
      <div className="mx-auto max-w-md pt-8 text-center">
        <div className="card-toy px-6 py-8">
          <div className="animate-pop text-7xl">{finished.stars === 3 ? "🏆" : "🎉"}</div>
          <h1 className="mt-2 font-display text-3xl font-extrabold">Hoàn thành bài học!</h1>
          <div className="mt-3 flex justify-center gap-2">
            {[1, 2, 3].map((i) => (
              <Star
                key={i}
                size={52}
                className={
                  i <= finished.stars
                    ? "animate-pop fill-amber-400 text-amber-400"
                    : "text-slate-300"
                }
                style={{ animationDelay: `${i * 0.18}s` }}
              />
            ))}
          </div>
          <p className="mt-3 font-display text-lg font-bold">
            Bé đúng {correct}/{scored.length} câu
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <span className="rounded-full bg-amber-100 px-4 py-2 font-display font-bold text-amber-800">
              🪙 +{finished.coins} xu
            </span>
            {finished.tickets > 0 && (
              <span className="rounded-full bg-pink-100 px-4 py-2 font-display font-bold text-pink-700">
                🎟️ +{finished.tickets} vé chơi
              </span>
            )}
          </div>
          <div className="mt-6 flex flex-col gap-2">
            {nextLesson && (
              <button
                type="button"
                className="btn-chunky bg-[#ff7a45] text-white"
                onClick={() =>
                  go({ name: "lesson", subjectId, lessonId: nextLesson.id })
                }
              >
                Bài tiếp theo: {nextLesson.title} <ArrowRight size={18} />
              </button>
            )}
            <button type="button" className="btn-chunky bg-sky-500 text-white" onClick={restart}>
              <RotateCcw size={18} /> Học lại bài này
            </button>
            <button
              type="button"
              className="btn-chunky bg-white text-slate-700 ring-2 ring-slate-200"
              onClick={() => go({ name: "subject", id: subjectId })}
            >
              Về danh sách bài
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!current) {
    return <p className="py-10 text-center font-display text-lg font-bold">Đang chấm bài…</p>;
  }

  const scoredDone = questions.slice(0, idx).filter((q) => q.kind !== "learn").length;

  return (
    <div className="mx-auto max-w-2xl pt-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Thoát bài học"
          onClick={() => go({ name: "subject", id: subjectId })}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_3px_0_rgba(0,0,0,0.1)]"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-white shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-500 transition-all duration-500"
            style={{ width: `${(idx / questions.length) * 100}%` }}
          />
        </div>
        <span className="font-display text-sm font-bold text-slate-600">
          {Math.min(scoredDone + (current.kind === "learn" ? 0 : 1), scored.length)}/{scored.length}
        </span>
      </div>
      <p className="mt-2 text-center text-sm font-bold" style={{ color: subject.color }}>
        {subject.emoji} {subject.name} · {lesson.title}
      </p>

      <div key={`${attempt}-${idx}`} className="card-toy mt-3 px-5 py-6 sm:px-8">
        <QuestionView
          q={current}
          soundOn={profile.soundOn}
          feedback={feedback}
          onFeedback={setFeedback}
          onDone={advance}
        />
      </div>

      {feedback && (
        <div
          className={`animate-pop mt-4 rounded-3xl px-5 py-4 ${
            feedback.ok ? "bg-green-100" : "bg-orange-100"
          }`}
          role="status"
        >
          <p className="font-display text-lg font-bold">{feedback.text}</p>
          <button
            type="button"
            className="btn-chunky mt-3 bg-emerald-500 text-white"
            onClick={() => {
              const pending = pendingRef.current;
              pendingRef.current = null;
              if (pending) advance(pending.ok, pending.mistake);
            }}
          >
            Tiếp tục <ArrowRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

// Kết quả chờ xác nhận ở banner phản hồi
const pendingRef: { current: { ok: boolean; mistake?: MistakeRec } | null } = {
  current: null,
};

function SpeakerBtn({
  text,
  lang = "vi",
  soundOn,
  label = "Nghe đọc",
}: {
  text: string;
  lang?: "vi" | "en";
  soundOn: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => speak(text, lang, soundOn)}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-500 text-white shadow-[0_4px_0_rgba(0,0,0,0.18)] active:translate-y-0.5"
    >
      <Volume2 size={22} />
    </button>
  );
}

function ClockFace({ h, m }: { h: number; m: number }) {
  const hourAngle = ((h % 12) + m / 60) * 30;
  const minAngle = m * 6;
  return (
    <svg viewBox="0 0 200 200" className="mx-auto h-44 w-44" role="img" aria-label="Đồng hồ">
      <circle cx="100" cy="100" r="94" fill="#fff7ec" stroke="#f59e0b" strokeWidth="8" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const x = 100 + 74 * Math.sin(a);
        const y = 100 - 74 * Math.cos(a);
        return (
          <text
            key={i}
            x={x}
            y={y + 6}
            textAnchor="middle"
            fontSize="17"
            fontWeight="bold"
            fill="#92400e"
          >
            {i === 0 ? 12 : i}
          </text>
        );
      })}
      <line
        x1="100"
        y1="100"
        x2={100 + 46 * Math.sin((hourAngle * Math.PI) / 180)}
        y2={100 - 46 * Math.cos((hourAngle * Math.PI) / 180)}
        stroke="#1e293b"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <line
        x1="100"
        y1="100"
        x2={100 + 66 * Math.sin((minAngle * Math.PI) / 180)}
        y2={100 - 66 * Math.cos((minAngle * Math.PI) / 180)}
        stroke="#ef4444"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle cx="100" cy="100" r="8" fill="#1e293b" />
    </svg>
  );
}

function QuestionView({
  q,
  soundOn,
  feedback,
  onFeedback,
  onDone,
}: {
  q: Question;
  soundOn: boolean;
  feedback: { ok: boolean; text: string } | null;
  onFeedback: (f: { ok: boolean; text: string } | null) => void;
  onDone: (ok: boolean | null, mistake?: MistakeRec) => void;
}) {
  const finish = (ok: boolean, text: string, mistake?: MistakeRec) => {
    pendingRef.current = { ok, mistake };
    onFeedback({ ok, text });
    speak(ok ? "Giỏi quá! Đúng rồi!" : text, "vi", soundOn);
  };

  if (q.kind === "learn") {
    return (
      <div className="text-center">
        <div className="animate-float text-8xl">{q.emoji}</div>
        <h2 className="mt-3 font-display text-3xl font-extrabold">{q.title}</h2>
        <p className="mx-auto mt-2 max-w-md text-lg font-medium leading-relaxed">{q.text}</p>
        <div className="mt-5 flex items-center justify-center gap-3">
          {q.speak && <SpeakerBtn text={q.speak} lang={q.speakLang ?? "vi"} soundOn={soundOn} />}
          <button
            type="button"
            className="btn-chunky bg-[#ff7a45] text-white"
            onClick={() => onDone(null)}
          >
            Bé hiểu rồi, tiếp tục! <ArrowRight size={18} />
          </button>
        </div>
      </div>
    );
  }

  if (q.kind === "choice" || q.kind === "tone") {
    return (
      <ChoiceView q={q} soundOn={soundOn} locked={!!feedback} finish={finish} />
    );
  }
  if (q.kind === "order") return <OrderView q={q} soundOn={soundOn} finish={finish} />;
  if (q.kind === "match") return <MatchView q={q} soundOn={soundOn} finish={finish} />;
  if (q.kind === "trace") return <TraceView q={q} soundOn={soundOn} finish={finish} />;
  if (q.kind === "color") return <ColorView q={q} soundOn={soundOn} finish={finish} />;
  if (q.kind === "robot") return <RobotView q={q} finish={finish} />;
  if (q.kind === "memory")
    return (
      <div>
        <PromptRow prompt={q.prompt} soundOn={soundOn} />
        <MemoryBoard
          emojis={q.emojis}
          onDone={(mistakes) =>
            finish(
              mistakes <= q.emojis.length + 2,
              mistakes <= q.emojis.length + 2
                ? `${pick(PRAISE)} Bé tìm đủ ${q.emojis.length} cặp!`
                : `Bé tìm đủ cặp rồi! Lần sau nhớ vị trí thẻ tốt hơn nhé.`,
            )
          }
        />
      </div>
    );
  return null;
}

function PromptRow({
  prompt,
  speakText,
  speakLang = "vi",
  soundOn,
}: {
  prompt: string;
  speakText?: string;
  speakLang?: "vi" | "en";
  soundOn: boolean;
}) {
  return (
    <div className="mb-4 flex items-start justify-center gap-3">
      <h2 className="whitespace-pre-line text-center font-display text-2xl font-bold leading-snug">
        {prompt}
      </h2>
      <SpeakerBtn text={speakText ?? prompt} lang={speakLang} soundOn={soundOn} />
    </div>
  );
}

type Finish = (ok: boolean, text: string, mistake?: MistakeRec) => void;

function ChoiceView({
  q,
  soundOn,
  locked,
  finish,
}: {
  q: Extract<Question, { kind: "choice" }> | Extract<Question, { kind: "tone" }>;
  soundOn: boolean;
  locked: boolean;
  finish: Finish;
}) {
  const [wrong, setWrong] = useState<number[]>([]);
  const [shake, setShake] = useState(-1);
  const [hint, setHint] = useState("");

  useEffect(() => {
    if (q.kind === "choice" && q.speak) speak(q.speak, q.speakLang ?? "vi", soundOn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playNotes = () => {
    if (q.kind !== "tone") return;
    q.notes.forEach((freq, i) => window.setTimeout(() => beep(freq), i * 550));
  };

  const choose = (i: number) => {
    if (locked || wrong.includes(i)) return;
    if (i === q.answer) {
      finish(wrong.length === 0, `${pick(PRAISE)} ${q.explain}`);
    } else if (wrong.length === 0) {
      setWrong([i]);
      setShake(i);
      setHint(`💡 ${q.hint} Bé thử lại nhé!`);
      speak("Chưa đúng rồi. Bé thử lại nhé!", "vi", soundOn);
      window.setTimeout(() => setShake(-1), 700);
    } else {
      const correctOpt = q.options[q.answer];
      const chosenOpt = q.options[i];
      finish(false, `Không sao! ${q.explain}`, {
        question: q.prompt,
        correctAnswer: correctOpt?.label ?? "",
        chosenAnswer: chosenOpt?.label ?? "",
      });
    }
  };

  return (
    <div>
      <PromptRow
        prompt={q.prompt}
        speakText={q.kind === "choice" ? (q.speak ?? q.prompt) : q.prompt}
        speakLang={q.kind === "choice" ? (q.speakLang ?? "vi") : "vi"}
        soundOn={soundOn}
      />
      {q.kind === "tone" && (
        <div className="mb-4 text-center">
          <button type="button" onClick={playNotes} className="btn-chunky bg-violet-500 text-white">
            <Volume2 size={20} /> Nghe âm thanh
          </button>
        </div>
      )}
      {q.kind === "choice" && q.clock && <ClockFace h={q.clock.h} m={q.clock.m} />}
      {q.kind === "choice" && q.display && (
        <div className="mb-4 whitespace-pre-line break-words text-center text-5xl leading-relaxed">
          {q.display}
        </div>
      )}
      {hint && !locked && (
        <p className="mb-3 rounded-2xl bg-amber-50 px-4 py-2 text-center font-semibold text-amber-800">
          {hint}
        </p>
      )}
      <div
        className={`grid gap-3 ${q.options.length <= 2 ? "grid-cols-2" : "grid-cols-2"}`}
      >
        {q.options.map((opt, i) => {
          const isWrong = wrong.includes(i);
          const isCorrectShown = locked && i === q.answer;
          return (
            <button
              key={i}
              type="button"
              disabled={locked || isWrong}
              onClick={() => choose(i)}
              aria-label={`Đáp án ${opt.label}`}
              className={`min-h-20 rounded-3xl px-3 py-3 font-display text-xl font-bold shadow-[0_5px_0_rgba(0,0,0,0.14)] transition active:translate-y-1 ${
                shake === i ? "animate-shake" : ""
              } ${
                isCorrectShown
                  ? "bg-green-400 text-white"
                  : isWrong
                    ? "bg-red-100 text-red-400 line-through"
                    : "bg-sky-50 text-slate-800 ring-2 ring-sky-100 hover:bg-sky-100"
              }`}
            >
              {opt.emoji && <span className="mr-1 text-3xl">{opt.emoji}</span>}
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function OrderView({
  q,
  soundOn,
  finish,
}: {
  q: Extract<Question, { kind: "order" }>;
  soundOn: boolean;
  finish: Finish;
}) {
  const chips = useMemo(() => shuffle(q.items.map((label, i) => ({ label, key: i }))), [q]);
  const [pickedKeys, setPickedKeys] = useState<number[]>([]);
  const [wrongTaps, setWrongTaps] = useState(0);
  const [hint, setHint] = useState("");
  const [shakeKey, setShakeKey] = useState(-1);

  const tap = (chip: { label: string; key: number }) => {
    if (pickedKeys.includes(chip.key)) return;
    const expected = q.items[pickedKeys.length];
    if (chip.label === expected) {
      const next = [...pickedKeys, chip.key];
      setPickedKeys(next);
      setHint("");
      if (next.length === q.items.length) {
        finish(
          wrongTaps === 0,
          wrongTaps === 0 ? `${pick(PRAISE)} ${q.explain}` : `Đúng thứ tự rồi! ${q.explain}`,
          wrongTaps === 0
            ? undefined
            : {
                question: q.prompt,
                correctAnswer: q.items.join(" → "),
                chosenAnswer: "Sắp xếp chưa đúng ngay lần đầu",
              },
        );
      }
    } else {
      setWrongTaps((w) => w + 1);
      setShakeKey(chip.key);
      setHint(`💡 ${q.hint}`);
      window.setTimeout(() => setShakeKey(-1), 700);
    }
  };

  return (
    <div>
      <PromptRow prompt={q.prompt} speakText={q.speak ?? q.prompt} soundOn={soundOn} />
      <div className="mb-4 flex min-h-16 flex-wrap items-center justify-center gap-2 rounded-3xl bg-amber-50 px-3 py-3">
        {q.items.map((_, i) => {
          const key = pickedKeys[i];
          const chip = chips.find((c) => c.key === key);
          return (
            <span
              key={i}
              className={`flex min-h-12 min-w-12 items-center justify-center rounded-2xl px-3 font-display text-xl font-bold ${
                chip ? "bg-emerald-400 text-white" : "bg-white text-slate-300 ring-2 ring-dashed ring-slate-300"
              }`}
            >
              {chip ? chip.label : "?"}
            </span>
          );
        })}
      </div>
      {hint && (
        <p className="mb-3 rounded-2xl bg-amber-50 px-4 py-2 text-center font-semibold text-amber-800">
          {hint}
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            disabled={pickedKeys.includes(chip.key)}
            onClick={() => tap(chip)}
            aria-label={`Mảnh ${chip.label}`}
            className={`min-h-14 rounded-2xl px-5 font-display text-2xl font-bold shadow-[0_5px_0_rgba(0,0,0,0.14)] transition active:translate-y-1 ${
              shakeKey === chip.key ? "animate-shake" : ""
            } ${
              pickedKeys.includes(chip.key)
                ? "bg-slate-100 text-slate-300"
                : "bg-violet-100 text-violet-800 ring-2 ring-violet-200"
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function MatchView({
  q,
  soundOn,
  finish,
}: {
  q: Extract<Question, { kind: "match" }>;
  soundOn: boolean;
  finish: Finish;
}) {
  const rights = useMemo(() => shuffle(q.pairs.map((p, i) => ({ ...p, key: i }))), [q]);
  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [wrongTaps, setWrongTaps] = useState(0);
  const [shake, setShake] = useState(-1);

  const tapRight = (key: number) => {
    if (selectedLeft === null || matched.includes(key)) return;
    if (key === selectedLeft) {
      const next = [...matched, key];
      setMatched(next);
      setSelectedLeft(null);
      if (next.length === q.pairs.length) {
        finish(
          wrongTaps <= 1,
          `${pick(PRAISE)} ${q.explain}`,
          wrongTaps <= 1
            ? undefined
            : {
                question: q.prompt,
                correctAnswer: q.pairs.map((p) => `${p.left} – ${p.right}`).join("; "),
                chosenAnswer: "Nối sai vài lần",
              },
        );
      }
    } else {
      setWrongTaps((w) => w + 1);
      setShake(key);
      window.setTimeout(() => setShake(-1), 700);
    }
  };

  return (
    <div>
      <PromptRow prompt={q.prompt} speakText={q.speak ?? q.prompt} soundOn={soundOn} />
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-3">
          {q.pairs.map((p, i) => (
            <button
              key={i}
              type="button"
              disabled={matched.includes(i)}
              onClick={() => setSelectedLeft(i)}
              aria-label={`Bên trái ${p.left}`}
              className={`min-h-16 rounded-3xl px-3 font-display text-2xl font-bold shadow-[0_4px_0_rgba(0,0,0,0.12)] ${
                matched.includes(i)
                  ? "bg-green-200 text-green-800"
                  : selectedLeft === i
                    ? "bg-amber-300 text-amber-900"
                    : "bg-sky-50 ring-2 ring-sky-100"
              }`}
            >
              {p.left}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {rights.map((p) => (
            <button
              key={p.key}
              type="button"
              disabled={matched.includes(p.key)}
              onClick={() => tapRight(p.key)}
              aria-label={`Bên phải ${p.right}`}
              className={`min-h-16 rounded-3xl px-3 font-display text-xl font-bold shadow-[0_4px_0_rgba(0,0,0,0.12)] ${
                shake === p.key ? "animate-shake" : ""
              } ${
                matched.includes(p.key)
                  ? "bg-green-200 text-green-800"
                  : "bg-pink-50 ring-2 ring-pink-100"
              }`}
            >
              {p.right}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-3 text-center text-sm font-semibold text-[var(--dim)]">
        Chạm một ô bên trái, rồi chạm ô đúng bên phải
      </p>
    </div>
  );
}

function TraceView({
  q,
  soundOn,
  finish,
}: {
  q: Extract<Question, { kind: "trace" }>;
  soundOn: boolean;
  finish: Finish;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [ink, setInk] = useState(0);

  const pos = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  const start = (e: React.PointerEvent) => {
    drawing.current = true;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = pos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = pos(e);
    ctx.strokeStyle = "#ff7a45";
    ctx.lineWidth = 16;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineTo(x, y);
    ctx.stroke();
    setInk((v) => v + 1);
  };
  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    setInk(0);
  };

  return (
    <div>
      <PromptRow prompt={q.prompt} speakText={q.speak ?? q.prompt} soundOn={soundOn} />
      <div className="relative mx-auto h-72 w-72 max-w-full overflow-hidden rounded-3xl bg-amber-50 ring-2 ring-amber-100">
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-display text-[11rem] font-extrabold text-slate-300/70">
          {q.char}
        </span>
        <canvas
          ref={canvasRef}
          width={360}
          height={360}
          aria-label={`Bảng tô chữ ${q.char}`}
          className="absolute inset-0 h-full w-full touch-none"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={() => (drawing.current = false)}
          onPointerCancel={() => (drawing.current = false)}
        />
      </div>
      <div className="mt-4 flex justify-center gap-3">
        <button
          type="button"
          onClick={clear}
          className="btn-chunky bg-white text-slate-700 ring-2 ring-slate-200"
        >
          <Eraser size={18} /> Xóa, tô lại
        </button>
        <button
          type="button"
          disabled={ink < 12}
          onClick={() => finish(true, `${pick(PRAISE)} Bé tô chữ “${q.char}” đẹp lắm!`)}
          className="btn-chunky bg-emerald-500 text-white disabled:bg-slate-300"
        >
          Xong rồi! ✓
        </button>
      </div>
      {ink < 12 && (
        <p className="mt-2 text-center text-sm font-semibold text-[var(--dim)]">
          Dùng ngón tay hoặc chuột tô theo nét mờ nhé
        </p>
      )}
    </div>
  );
}

const PALETTE = [
  { name: "đỏ", hex: "#ef4444" },
  { name: "cam", hex: "#f97316" },
  { name: "vàng", hex: "#facc15" },
  { name: "xanh lá", hex: "#22c55e" },
  { name: "xanh dương", hex: "#3b82f6" },
  { name: "tím", hex: "#a855f7" },
  { name: "hồng", hex: "#ec4899" },
  { name: "nâu", hex: "#92400e" },
];

function ColorShape({
  shape,
  fills,
  onRegion,
}: {
  shape: Extract<Question, { kind: "color" }>["shape"];
  fills: Record<string, string>;
  onRegion: (region: string) => void;
}) {
  const regionProps = (region: string, label: string) => ({
    fill: fills[region] ?? "#ffffff",
    stroke: "#475569",
    strokeWidth: 3,
    onClick: () => onRegion(region),
    role: "button" as const,
    "aria-label": label,
    style: { cursor: "pointer" },
  });
  if (shape === "flower")
    return (
      <svg viewBox="0 0 200 220" className="mx-auto h-64">
        <path d="M100 120 L100 210" stroke="#22c55e" strokeWidth="8" />
        <ellipse cx="70" cy="175" rx="26" ry="13" transform="rotate(-30 70 175)" {...regionProps("leaves", "Lá cây")} />
        <ellipse cx="132" cy="160" rx="26" ry="13" transform="rotate(30 132 160)" {...regionProps("leaves", "Lá cây")} />
        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const a = (deg * Math.PI) / 180;
          return (
            <circle
              key={deg}
              cx={100 + 42 * Math.cos(a)}
              cy={72 + 42 * Math.sin(a)}
              r="30"
              {...regionProps("petals", "Cánh hoa")}
            />
          );
        })}
        <circle cx="100" cy="72" r="26" {...regionProps("center", "Nhụy hoa")} />
      </svg>
    );
  if (shape === "house")
    return (
      <svg viewBox="0 0 220 200" className="mx-auto h-64">
        <rect x="45" y="90" width="130" height="95" {...regionProps("body", "Thân nhà")} />
        <polygon points="30,95 110,25 190,95" {...regionProps("roof", "Mái nhà")} />
        <rect x="95" y="130" width="32" height="55" {...regionProps("door", "Cửa chính")} />
        <rect x="58" y="108" width="26" height="26" {...regionProps("window", "Cửa sổ")} />
        <rect x="138" y="108" width="26" height="26" {...regionProps("window", "Cửa sổ")} />
        <circle cx="185" cy="35" r="18" {...regionProps("sun", "Mặt trời")} />
      </svg>
    );
  if (shape === "fish")
    return (
      <svg viewBox="0 0 240 180" className="mx-auto h-56">
        <polygon points="170,90 225,40 225,140" {...regionProps("tail", "Đuôi cá")} />
        <ellipse cx="105" cy="90" rx="85" ry="55" {...regionProps("body", "Thân cá")} />
        <polygon points="95,45 125,15 140,48" {...regionProps("fin", "Vây cá")} />
        <circle cx="60" cy="78" r="8" fill="#1e293b" />
        <path d="M30 100 Q45 110 60 100" stroke="#1e293b" strokeWidth="4" fill="none" />
      </svg>
    );
  if (shape === "butterfly")
    return (
      <svg viewBox="0 0 240 200" className="mx-auto h-56">
        <ellipse cx="62" cy="65" rx="52" ry="38" transform="rotate(-25 62 65)" {...regionProps("wings", "Cánh bướm")} />
        <ellipse cx="178" cy="65" rx="52" ry="38" transform="rotate(25 178 65)" {...regionProps("wings", "Cánh bướm")} />
        <ellipse cx="70" cy="140" rx="42" ry="30" transform="rotate(25 70 140)" {...regionProps("wings2", "Cánh bướm dưới")} />
        <ellipse cx="170" cy="140" rx="42" ry="30" transform="rotate(-25 170 140)" {...regionProps("wings2", "Cánh bướm dưới")} />
        <ellipse cx="120" cy="105" rx="14" ry="55" {...regionProps("body", "Thân bướm")} />
        <circle cx="120" cy="42" r="15" {...regionProps("head", "Đầu bướm")} />
      </svg>
    );
  return (
    <svg viewBox="0 0 200 220" className="mx-auto h-60">
      <path d="M100 55 Q60 30 40 75 Q20 130 60 185 Q85 210 100 195 Q115 210 140 185 Q180 130 160 75 Q140 30 100 55" {...regionProps("body", "Quả táo")} />
      <path d="M100 55 Q100 30 112 18" stroke="#92400e" strokeWidth="7" fill="none" />
      <ellipse cx="132" cy="38" rx="24" ry="12" transform="rotate(-25 132 38)" {...regionProps("leaf", "Lá táo")} />
    </svg>
  );
}

function ColorView({
  q,
  soundOn,
  finish,
}: {
  q: Extract<Question, { kind: "color" }>;
  soundOn: boolean;
  finish: Finish;
}) {
  const [color, setColor] = useState(PALETTE[0] as (typeof PALETTE)[number]);
  const [fills, setFills] = useState<Record<string, string>>({});
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState("");

  const check = () => {
    if (q.free) {
      finish(true, `${pick(PRAISE)} Bức tranh của bé đẹp quá! 🎨`);
      return;
    }
    if (fills[q.targetRegion] === q.targetColor) {
      finish(tries === 0, `${pick(PRAISE)} Bé tô đúng màu ${q.targetColorName} rồi!`);
    } else if (tries === 0) {
      setTries(1);
      setHint(`💡 Bé chọn màu ${q.targetColorName} trong bảng màu rồi chạm vào phần cần tô nhé!`);
    } else {
      finish(false, `Màu ${q.targetColorName} là màu này nè. Lần sau bé sẽ nhớ!`, {
        question: q.prompt,
        correctAnswer: `Màu ${q.targetColorName}`,
        chosenAnswer: "Tô chưa đúng màu",
      });
    }
  };

  return (
    <div>
      <PromptRow prompt={q.prompt} speakText={q.speak ?? q.prompt} soundOn={soundOn} />
      <div className="rounded-3xl bg-sky-50 py-3">
        <ColorShape
          shape={q.shape}
          fills={fills}
          onRegion={(region) => setFills((f) => ({ ...f, [region]: color.hex }))}
        />
      </div>
      {hint && (
        <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-2 text-center font-semibold text-amber-800">
          {hint}
        </p>
      )}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {PALETTE.map((c) => (
          <button
            key={c.hex}
            type="button"
            aria-label={`Màu ${c.name}`}
            onClick={() => setColor(c)}
            className={`h-12 w-12 rounded-full shadow-[0_4px_0_rgba(0,0,0,0.18)] ${
              color.hex === c.hex ? "ring-4 ring-slate-700 ring-offset-2" : ""
            }`}
            style={{ background: c.hex }}
          />
        ))}
      </div>
      <p className="mt-2 text-center text-sm font-semibold text-[var(--dim)]">
        Đang chọn màu {color.name} — chạm vào hình để tô
      </p>
      <div className="mt-3 text-center">
        <button type="button" onClick={check} className="btn-chunky bg-emerald-500 text-white">
          Tô xong rồi! ✓
        </button>
      </div>
    </div>
  );
}

function RobotView({
  q,
  finish,
}: {
  q: Extract<Question, { kind: "robot" }>;
  finish: Finish;
}) {
  const [queue, setQueue] = useState<string[]>([]);
  const [pos, setPos] = useState<[number, number]>(q.start);
  const [running, setRunning] = useState(false);
  const [runs, setRuns] = useState(0);
  const [msg, setMsg] = useState("");
  const walls = new Set(q.walls.map(([x, y]) => `${x},${y}`));

  const run = () => {
    if (running || queue.length === 0) return;
    setRunning(true);
    setMsg("");
    let [x, y] = q.start;
    setPos([x, y]);
    queue.forEach((cmd, i) => {
      window.setTimeout(() => {
        let nx = x;
        let ny = y;
        if (cmd === "⬆️") ny -= 1;
        if (cmd === "⬇️") ny += 1;
        if (cmd === "⬅️") nx -= 1;
        if (cmd === "➡️") nx += 1;
        if (nx < 0 || ny < 0 || nx >= q.w || ny >= q.h || walls.has(`${nx},${ny}`)) {
          setMsg("💥 Robot đụng tường rồi! Bé sửa lại lệnh nhé.");
          setRunning(false);
          setRuns((r) => r + 1);
          window.setTimeout(() => setPos(q.start), 900);
          return;
        }
        x = nx;
        y = ny;
        setPos([x, y]);
        if (i === queue.length - 1) {
          setRunning(false);
          if (x === q.goal[0] && y === q.goal[1]) {
            finish(
              runs === 0,
              runs === 0
                ? `${pick(PRAISE)} Robot tới ngôi sao rồi! 🤖⭐`
                : "Robot tới đích rồi! Bé lập trình giỏi lắm! 🤖⭐",
              runs === 0
                ? undefined
                : {
                    question: q.prompt,
                    correctAnswer: "Đưa robot tới ngôi sao",
                    chosenAnswer: "Đụng tường vài lần",
                  },
            );
          } else {
            setMsg("Robot chưa tới ngôi sao. Bé thêm lệnh nữa nhé!");
            setRuns((r) => r + 1);
            window.setTimeout(() => setPos(q.start), 900);
          }
        }
      }, 480 * (i + 1));
    });
  };

  return (
    <div>
      <h2 className="mb-4 text-center font-display text-2xl font-bold">{q.prompt}</h2>
      <div
        className="mx-auto grid max-w-sm gap-1"
        style={{ gridTemplateColumns: `repeat(${q.w}, minmax(0,1fr))` }}
      >
        {Array.from({ length: q.w * q.h }, (_, i) => {
          const x = i % q.w;
          const y = Math.floor(i / q.w);
          const isWall = walls.has(`${x},${y}`);
          const isGoal = x === q.goal[0] && y === q.goal[1];
          const isRobot = pos[0] === x && pos[1] === y;
          return (
            <div
              key={i}
              className={`flex aspect-square items-center justify-center rounded-xl text-2xl sm:text-3xl ${
                isWall ? "bg-slate-500" : isGoal ? "bg-amber-200" : "bg-indigo-50"
              }`}
            >
              {isRobot ? "🤖" : isGoal ? "⭐" : isWall ? "🧱" : ""}
            </div>
          );
        })}
      </div>
      <div className="mx-auto mt-4 flex min-h-12 max-w-md flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-indigo-50 px-3 py-2">
        {queue.length === 0 ? (
          <span className="text-sm font-semibold text-[var(--dim)]">
            Bấm các nút mũi tên để ra lệnh cho robot
          </span>
        ) : (
          queue.map((cmd, i) => (
            <span key={i} className="rounded-lg bg-white px-2 py-1 text-xl shadow">
              {cmd}
            </span>
          ))
        )}
      </div>
      {msg && (
        <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-2 text-center font-semibold text-amber-800">
          {msg}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {(
          [
            ["⬆️", "Lên", ArrowUp],
            ["⬇️", "Xuống", ArrowDown],
            ["⬅️", "Trái", ArrowLeft],
            ["➡️", "Phải", ArrowRight],
          ] as const
        ).map(([cmd, label, Icon]) => (
          <button
            key={cmd}
            type="button"
            aria-label={`Thêm lệnh đi ${label.toLowerCase()}`}
            disabled={running}
            onClick={() => setQueue((cur) => [...cur, cmd])}
            className="btn-pad h-14 w-14 text-indigo-600"
          >
            <Icon size={26} />
          </button>
        ))}
        <button
          type="button"
          aria-label="Xóa lệnh cuối"
          disabled={running || queue.length === 0}
          onClick={() => setQueue((cur) => cur.slice(0, -1))}
          className="btn-pad h-14 px-4 font-display font-bold"
        >
          ⌫ Xóa
        </button>
        <button
          type="button"
          disabled={running || queue.length === 0}
          onClick={run}
          className="btn-chunky bg-indigo-500 text-white disabled:bg-slate-300"
        >
          <Play size={20} /> Chạy robot
        </button>
      </div>
    </div>
  );
}

// ================= Thú cưng & phòng =================
function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm font-bold">
        <span>{label}</span>
        <span>{value}/100</span>
      </div>
      <div className="h-3.5 overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${value}%`, background: color }}
        />
      </div>
    </div>
  );
}

function PetView({
  data,
  go,
  showToast,
  invalidate,
}: {
  data: State;
  go: (v: View) => void;
  showToast: (m: string) => void;
  invalidate: () => void;
}) {
  const { profile } = data;
  const pet = PETS.find((p) => p.id === profile.petSpecies) ?? PETS[0];
  const accessory = data.shop.find((i) => i.id === profile.petAccessory);
  const placedItems = data.shop.filter((i) => profile.roomItems.includes(i.id));
  const ownedAccessories = data.shop.filter(
    (i) => i.kind === "accessory" && profile.ownedItems.includes(i.id),
  );
  const ownedRoom = data.shop.filter(
    (i) => i.kind === "room" && profile.ownedItems.includes(i.id),
  );
  const foods = data.shop.filter((i) => i.kind === "food");
  const [petMsg, setPetMsg] = useState("");
  const [bouncing, setBouncing] = useState(false);

  const act = useMutation({
    mutationFn: async (args: { type: string; id?: string }) => {
      if (args.type === "feed") return api.feedPet({ foodId: args.id as string });
      if (args.type === "play" || args.type === "pet" || args.type === "sleep")
        return api.petAction({ kind: args.type });
      if (args.type === "equip") return api.equipAccessory({ itemId: args.id ?? null });
      return api.toggleRoomItem({ itemId: args.id as string });
    },
    onSuccess: (r) => {
      const message = "message" in r ? (r.message as string) : "";
      if (message) {
        setPetMsg(message);
        showToast(message);
      }
      setBouncing(true);
      window.setTimeout(() => setBouncing(false), 900);
      invalidate();
    },
    onError: () => showToast("Chưa làm được, bé thử lại nhé."),
  });

  const mood =
    profile.petHunger < 30
      ? "đang đói bụng 🍗"
      : profile.petEnergy < 25
        ? "đang buồn ngủ 😴"
        : profile.petHappy > 75
          ? "đang rất vui 😄"
          : "đang chờ bé chơi cùng";

  return (
    <div className="pt-3">
      {/* Phòng của thú cưng */}
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-sky-200 via-pink-100 to-amber-100 px-5 pb-6 pt-8 shadow-[0_6px_0_rgba(0,0,0,0.1)]">
        <div className="absolute left-4 top-4 text-4xl">☁️</div>
        <div className="absolute right-6 top-6 text-4xl">🌞</div>
        {placedItems.length > 0 && (
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-3 text-4xl">
            {placedItems.map((i) => (
              <span key={i.id} title={i.name}>
                {i.emoji}
              </span>
            ))}
          </div>
        )}
        <div className="relative text-center">
          <button
            type="button"
            aria-label={`Vuốt ve ${profile.petName}`}
            onClick={() => act.mutate({ type: "pet" })}
            className={`relative inline-block text-[7rem] leading-none ${
              bouncing ? "animate-bounce" : "animate-float"
            }`}
          >
            {pet?.emoji}
            {accessory && (
              <span className="absolute -right-4 -top-2 text-5xl">{accessory.emoji}</span>
            )}
          </button>
          <h1 className="font-display text-3xl font-extrabold">
            {profile.petName} {mood}
          </h1>
          {petMsg && <p className="mt-1 font-semibold text-slate-700">{petMsg}</p>}
          <p className="text-sm font-medium text-slate-600">Chạm vào {profile.petName} để vuốt ve</p>
        </div>
      </section>

      <section className="card-toy mt-4 grid gap-3 px-5 py-4 sm:grid-cols-3">
        <StatBar label="🍗 Độ no" value={profile.petHunger} color="#f97316" />
        <StatBar label="💖 Vui vẻ" value={profile.petHappy} color="#ec4899" />
        <StatBar label="⚡ Năng lượng" value={profile.petEnergy} color="#3b82f6" />
      </section>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          className="btn-chunky bg-pink-500 text-white"
          onClick={() => act.mutate({ type: "play" })}
        >
          🎾 Chơi cùng
        </button>
        <button
          type="button"
          className="btn-chunky bg-violet-500 text-white"
          onClick={() => act.mutate({ type: "sleep" })}
        >
          😴 Cho ngủ
        </button>
        <button
          type="button"
          className="btn-chunky bg-amber-500 text-white"
          onClick={() => go({ name: "shop" })}
        >
          <ShoppingBag size={19} /> Cửa hàng
        </button>
      </div>

      {/* Cho ăn */}
      <h2 className="mt-6 font-display text-2xl font-extrabold">🍽️ Cho {profile.petName} ăn</h2>
      <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {foods.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-label={`Cho ăn ${f.name}, giá ${f.price} xu`}
            onClick={() => act.mutate({ type: "feed", id: f.id })}
            className="card-toy p-3 text-center transition hover:-translate-y-0.5"
          >
            <span className="block text-4xl">{f.emoji}</span>
            <span className="block font-display text-sm font-bold">{f.name}</span>
            <span className="block text-xs font-bold text-amber-600">🪙 {f.price} xu</span>
          </button>
        ))}
      </div>

      {/* Phụ kiện đã có */}
      <h2 className="mt-6 font-display text-2xl font-extrabold">🎀 Phụ kiện của {profile.petName}</h2>
      {ownedAccessories.length === 0 ? (
        <p className="mt-2 rounded-3xl bg-white px-5 py-4 font-medium text-[var(--dim)]">
          Bé chưa mua phụ kiện nào. Học bài kiếm xu rồi vào{" "}
          <button type="button" className="font-bold text-[#ff7a45] underline" onClick={() => go({ name: "shop" })}>
            cửa hàng
          </button>{" "}
          mua nơ, mũ, vương miện cho {profile.petName} nhé!
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => act.mutate({ type: "equip" })}
            className={`rounded-full px-4 py-2 font-display font-bold shadow ${
              !profile.petAccessory ? "bg-slate-700 text-white" : "bg-white"
            }`}
          >
            Không đeo
          </button>
          {ownedAccessories.map((i) => (
            <button
              key={i.id}
              type="button"
              aria-label={`Đeo ${i.name}`}
              onClick={() => act.mutate({ type: "equip", id: i.id })}
              className={`rounded-full px-4 py-2 font-display font-bold shadow ${
                profile.petAccessory === i.id ? "bg-pink-500 text-white" : "bg-white"
              }`}
            >
              {i.emoji} {i.name}
            </button>
          ))}
        </div>
      )}

      {/* Trang trí phòng */}
      <h2 className="mt-6 font-display text-2xl font-extrabold">🛋️ Trang trí phòng</h2>
      {ownedRoom.length === 0 ? (
        <p className="mt-2 rounded-3xl bg-white px-5 py-4 font-medium text-[var(--dim)]">
          Phòng còn trống. Mua chậu cây, kệ sách, cầu vồng… trong cửa hàng để trang trí nhé!
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {ownedRoom.map((i) => {
            const placed = profile.roomItems.includes(i.id);
            return (
              <button
                key={i.id}
                type="button"
                aria-label={`${placed ? "Cất" : "Đặt"} ${i.name}`}
                onClick={() => act.mutate({ type: "room", id: i.id })}
                className={`rounded-full px-4 py-2 font-display font-bold shadow ${
                  placed ? "bg-emerald-500 text-white" : "bg-white"
                }`}
              >
                {i.emoji} {i.name} {placed ? "✓" : ""}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ================= Cửa hàng =================
function ShopView({
  data,
  showToast,
  invalidate,
}: {
  data: State;
  showToast: (m: string) => void;
  invalidate: () => void;
}) {
  const [tab, setTab] = useState<"food" | "accessory" | "room">("accessory");
  const { profile } = data;
  const buy = useMutation({
    mutationFn: async (item: ShopItem) =>
      item.kind === "food"
        ? api.feedPet({ foodId: item.id })
        : api.buyItem({ itemId: item.id }),
    onSuccess: (r) => {
      showToast(r.message);
      invalidate();
    },
    onError: () => showToast("Chưa mua được, bé thử lại nhé."),
  });
  const items = data.shop.filter((i) => i.kind === tab);
  return (
    <div className="pt-3">
      <h1 className="font-display text-3xl font-extrabold">🛍️ Cửa hàng của bé</h1>
      <p className="font-medium text-[var(--dim)]">
        Bé có <b className="text-amber-600">🪙 {profile.coins} xu</b> — học bài và chơi game để
        kiếm thêm xu nhé!
      </p>
      <div className="mt-4 flex gap-2">
        {(
          [
            ["food", "🍎 Thức ăn"],
            ["accessory", "🎀 Phụ kiện"],
            ["room", "🛋️ Trang trí phòng"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-label={label}
            className={`rounded-full px-4 py-2.5 font-display font-bold shadow ${
              tab === id ? "bg-[#ff7a45] text-white" : "bg-white text-slate-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => {
          const owned = profile.ownedItems.includes(item.id);
          const afford = profile.coins >= item.price;
          return (
            <div key={item.id} className="card-toy p-4 text-center">
              <div className="text-6xl">{item.emoji}</div>
              <p className="mt-1 font-display text-lg font-bold">{item.name}</p>
              {item.kind === "food" && (
                <p className="text-xs font-semibold text-[var(--dim)]">
                  No +{item.hunger} · Vui +{item.happy}
                </p>
              )}
              <button
                type="button"
                disabled={owned || buy.isPending}
                aria-label={
                  owned
                    ? `${item.name} đã mua`
                    : `${item.kind === "food" ? "Cho ăn" : "Mua"} ${item.name}, ${item.price} xu`
                }
                onClick={() => buy.mutate(item)}
                className={`btn-chunky mt-3 w-full px-3 text-base ${
                  owned
                    ? "bg-green-100 text-green-700"
                    : afford
                      ? "bg-amber-400 text-amber-900"
                      : "bg-slate-200 text-slate-500"
                }`}
              >
                {owned
                  ? "Đã có ✓"
                  : item.kind === "food"
                    ? `Cho ăn · 🪙${item.price}`
                    : `Mua · 🪙${item.price}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ================= Trò chơi =================
function GamesView({
  data,
  go,
  showToast,
  invalidate,
}: {
  data: State;
  go: (v: View) => void;
  showToast: (m: string) => void;
  invalidate: () => void;
}) {
  const spend = useMutation({
    mutationFn: (gameId: string) => api.spendTicket({ gameId }),
    onSuccess: (r, gameId) => {
      invalidate();
      if (r.ok) go({ name: "game", id: gameId });
      else showToast("Bé hết vé rồi! Học một bài đạt 2 sao trở lên để nhận vé nhé 🎟️");
    },
    onError: () => showToast("Chưa vào được trò chơi, thử lại nhé."),
  });
  return (
    <div className="pt-3">
      <h1 className="font-display text-3xl font-extrabold">🎮 Khu trò chơi</h1>
      <p className="font-medium text-[var(--dim)]">
        Mỗi lượt chơi dùng 1 vé. Bé có{" "}
        <b className="text-pink-600">🎟️ {data.profile.tickets} vé</b> — thắng game được thưởng xu!
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {GAMES.map((g) => (
          <button
            key={g.id}
            type="button"
            aria-label={`Chơi ${g.name}, dùng 1 vé`}
            disabled={spend.isPending}
            onClick={() => spend.mutate(g.id)}
            className="card-toy p-5 text-left transition hover:-translate-y-0.5"
          >
            <span
              className="flex h-16 w-16 items-center justify-center rounded-3xl text-4xl shadow-[0_4px_0_rgba(0,0,0,0.12)]"
              style={{ background: g.color }}
            >
              {g.emoji}
            </span>
            <span className="mt-2 block font-display text-xl font-bold">{g.name}</span>
            <span className="block text-sm font-medium text-[var(--dim)]">{g.desc}</span>
            <span className="mt-2 inline-block rounded-full bg-pink-100 px-3 py-1 text-sm font-bold text-pink-700">
              🎟️ 1 vé
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function GameView({
  gameId,
  go,
  invalidate,
  showToast,
}: {
  gameId: string;
  go: (v: View) => void;
  invalidate: () => void;
  showToast: (m: string) => void;
}) {
  const game = GAMES.find((g) => g.id === gameId);
  const rewarded = useRef(false);
  const reward = useMutation({
    mutationFn: (coins: number) => api.rewardGame({ coins }),
    onSettled: invalidate,
    onError: () => showToast("Chưa cộng được xu thưởng."),
  });
  const onWin = useCallback(
    (coins: number) => {
      if (rewarded.current) return;
      rewarded.current = true;
      reward.mutate(coins);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  return (
    <div className="mx-auto max-w-2xl pt-3">
      <button
        type="button"
        onClick={() => go({ name: "games" })}
        className="mb-3 flex items-center gap-1 rounded-full bg-white px-4 py-2 font-display font-bold shadow"
      >
        <ArrowLeft size={18} /> Khu trò chơi
      </button>
      <div className="card-toy px-5 py-6">
        <h1 className="mb-4 text-center font-display text-3xl font-extrabold">
          {game?.emoji} {game?.name}
        </h1>
        <GamePlayer gameId={gameId} onWin={onWin} />
      </div>
    </div>
  );
}

// Chọn giọng đọc của thiết bị (câu sinh ngẫu nhiên) + tốc độ đọc.
function VoiceSettings() {
  const [tick, setTick] = useState(0);
  const [rate, setRate] = useState(getSpeechRate());
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    window.speechSynthesis?.addEventListener?.("voiceschanged", bump);
    const id = window.setTimeout(bump, 600);
    return () => {
      window.speechSynthesis?.removeEventListener?.("voiceschanged", bump);
      window.clearTimeout(id);
    };
  }, []);
  void tick;
  const viVoices = listVoices("vi");
  const enVoices = listVoices("en");

  const voiceRow = (lang: SpeechLang, label: string, voices: SpeechSynthesisVoice[], sample: string) => (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <label className="font-semibold" htmlFor={`voice-${lang}`}>
        {label}:
      </label>
      <select
        id={`voice-${lang}`}
        aria-label={label}
        className="min-h-11 max-w-full flex-1 rounded-2xl border-2 border-slate-200 bg-white px-3 font-semibold sm:flex-none"
        value={getPreferredVoiceURI(lang)}
        onChange={(e) => {
          setPreferredVoiceURI(lang, e.target.value);
          setTick((t) => t + 1);
          speak(sample, lang, true);
        }}
      >
        <option value="">Tự chọn giọng tốt nhất của máy</option>
        {voices.map((v) => (
          <option key={v.voiceURI} value={v.voiceURI}>
            {v.name} ({v.lang})
          </option>
        ))}
      </select>
      <button
        type="button"
        className="rounded-full bg-sky-500 px-4 py-2 font-display font-bold text-white shadow"
        onClick={() => speak(sample, lang, true)}
      >
        🔊 Nghe thử
      </button>
    </div>
  );

  return (
    <div className="mt-5 border-t border-dashed border-slate-200 pt-4">
      <h3 className="font-display text-lg font-bold">🎙️ Giọng đọc</h3>
      <p className="mt-1 text-sm font-medium text-[var(--dim)]">
        Chữ cái, tiếng ghép và từ tiếng Anh dùng giọng thu sẵn chuẩn. Câu hỏi sinh
        ngẫu nhiên (toán, đếm số…) dùng giọng của máy — bố mẹ chọn giọng nghe rõ
        nhất ở đây nhé.
      </p>
      {voiceRow("vi", "Giọng tiếng Việt", viVoices, "Bé ơi, mình cùng học chữ bê, chữ xê nhé!")}
      {viVoices.length === 0 && (
        <p className="mt-2 rounded-2xl bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800">
          Máy chưa có giọng tiếng Việt nên câu hỏi toán có thể đọc chưa chuẩn. Trên
          iPhone/iPad: Cài đặt → Trợ năng → Nội dung đọc → Giọng nói → Tiếng Việt →
          tải giọng về, rồi mở lại trang này.
        </p>
      )}
      {voiceRow("en", "Giọng tiếng Anh", enVoices, "Hello! Let's learn English together.")}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="font-semibold" htmlFor="speech-rate">
          Tốc độ đọc:
        </label>
        <input
          id="speech-rate"
          aria-label="Tốc độ đọc"
          type="range"
          min={0.75}
          max={1.05}
          step={0.01}
          value={rate}
          onChange={(e) => {
            const v = Number(e.target.value);
            setRate(v);
            setSpeechRate(v);
          }}
          onMouseUp={() => speak("Bé nghe rõ không nào?", "vi", true)}
          onTouchEnd={() => speak("Bé nghe rõ không nào?", "vi", true)}
          className="w-44 accent-sky-500"
        />
        <span className="font-display font-bold">
          {rate < 0.85 ? "Chậm" : rate > 0.98 ? "Nhanh" : "Vừa"}
        </span>
      </div>
    </div>
  );
}

// ================= Góc bố mẹ =================
function ParentView({
  data,
  go,
  showToast,
  invalidate,
}: {
  data: State;
  go: (v: View) => void;
  showToast: (m: string) => void;
  invalidate: () => void;
}) {
  const [gate] = useState(() => ({ a: 6 + Math.floor(Math.random() * 4), b: 6 + Math.floor(Math.random() * 4) }));
  const [answer, setAnswer] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [gateError, setGateError] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  const delMistake = useMutation({
    mutationFn: (id: number) => api.deleteMistake({ id }),
    onSettled: invalidate,
  });
  const clearMistakes = useMutation({
    mutationFn: () => api.clearMistakes({}),
    onSuccess: () => {
      showToast("Đã xóa danh sách câu hay nhầm.");
      invalidate();
    },
  });
  const reset = useMutation({
    mutationFn: () => api.resetProgress({}),
    onSuccess: () => {
      showToast("Đã đặt lại toàn bộ tiến trình.");
      setConfirmReset(false);
      invalidate();
    },
  });
  const updateProfile = useMutation({
    mutationFn: (args: Parameters<typeof api.updateProfile>[0]) => api.updateProfile(args),
    onSettled: invalidate,
  });

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md pt-10">
        <div className="card-toy px-6 py-8 text-center">
          <div className="text-6xl">🔐</div>
          <h1 className="mt-2 font-display text-2xl font-extrabold">Góc bố mẹ</h1>
          <p className="mt-1 font-medium text-[var(--dim)]">
            Bố mẹ trả lời phép tính để vào xem báo cáo học tập của bé:
          </p>
          <p className="mt-4 font-display text-4xl font-extrabold">
            {gate.a} × {gate.b} = ?
          </p>
          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (Number(answer) === gate.a * gate.b) setUnlocked(true);
              else setGateError("Chưa đúng, bố mẹ thử lại nhé.");
            }}
          >
            <input
              aria-label="Đáp án phép nhân"
              inputMode="numeric"
              value={answer}
              onChange={(e) => setAnswer(e.target.value.replace(/[^0-9]/g, ""))}
              className="w-36 rounded-2xl border-2 border-slate-200 px-4 py-3 text-center font-display text-2xl font-bold outline-none focus:border-sky-400"
              placeholder="?"
            />
            {gateError && <p className="mt-2 font-semibold text-red-500">{gateError}</p>}
            <div className="mt-4">
              <button type="submit" className="btn-chunky bg-sky-500 text-white">
                Mở khóa
              </button>
            </div>
          </form>
          <button
            type="button"
            onClick={() => go({ name: "home" })}
            className="mt-4 font-display font-bold text-slate-500 underline"
          >
            Quay lại trang học
          </button>
        </div>
      </div>
    );
  }

  const { profile } = data;
  const totalCorrect = data.sessions.reduce((s, x) => s + x.correct, 0);
  const totalQ = data.sessions.reduce((s, x) => s + x.total, 0);
  const accuracy = totalQ ? Math.round((totalCorrect / totalQ) * 100) : 0;
  const lessonsDone = data.progress.filter((p) => p.stars > 0).length;

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const count = data.sessions.filter((s) => {
      const sd = new Date(s.createdAt);
      const skey = `${sd.getFullYear()}-${String(sd.getMonth() + 1).padStart(2, "0")}-${String(sd.getDate()).padStart(2, "0")}`;
      return skey === key;
    }).length;
    return { label: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][d.getDay()] as string, count };
  });
  const maxDay = Math.max(1, ...last7.map((d) => d.count));

  return (
    <div className="pt-3">
      <h1 className="font-display text-3xl font-extrabold">👨‍👩‍👧 Báo cáo học tập của {profile.name}</h1>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Bài đã hoàn thành", value: `${lessonsDone}`, emoji: "📚" },
          { label: "Tổng số sao", value: `${data.totalStars}`, emoji: "⭐" },
          { label: "Độ chính xác", value: totalQ ? `${accuracy}%` : "—", emoji: "🎯" },
          { label: "Chuỗi ngày học", value: `${profile.streak} ngày`, emoji: "🔥" },
        ].map((s) => (
          <div key={s.label} className="card-toy p-4 text-center">
            <div className="text-3xl">{s.emoji}</div>
            <div className="font-display text-2xl font-extrabold">{s.value}</div>
            <div className="text-xs font-semibold text-[var(--dim)]">{s.label}</div>
          </div>
        ))}
      </div>

      <section className="card-toy mt-4 px-5 py-4">
        <h2 className="font-display text-xl font-bold">📈 Bài học 7 ngày qua</h2>
        <div className="mt-3 flex h-32 items-end justify-between gap-2">
          {last7.map((d, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <span className="font-display text-sm font-bold">{d.count || ""}</span>
              <div
                className="w-full max-w-10 rounded-t-xl bg-gradient-to-t from-sky-400 to-cyan-300"
                style={{ height: `${Math.max(6, (d.count / maxDay) * 84)}px` }}
              />
              <span className="text-xs font-bold text-slate-500">{d.label}</span>
            </div>
          ))}
        </div>
        {data.sessions.length === 0 && (
          <p className="mt-2 text-sm font-medium text-[var(--dim)]">
            Bé chưa học bài nào. Khi bé hoàn thành bài học, báo cáo sẽ hiện ở đây.
          </p>
        )}
      </section>

      <section className="card-toy mt-4 px-5 py-4">
        <h2 className="font-display text-xl font-bold">🗺️ Tiến trình từng môn</h2>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {SUBJECTS.filter((s) => s.lessons.length > 0).map((s) => {
            const done = s.lessons.filter((l) =>
              data.progress.some(
                (p) => p.subjectId === s.id && p.lessonId === l.id && p.stars > 0,
              ),
            ).length;
            const stars = data.progress
              .filter((p) => p.subjectId === s.id)
              .reduce((sum, p) => sum + p.stars, 0);
            return (
              <div key={s.id} className="flex items-center gap-3">
                <span className="w-32 shrink-0 font-display font-bold">
                  {s.emoji} {s.name}
                </span>
                <span className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200">
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${(done / s.lessons.length) * 100}%`, background: s.color }}
                  />
                </span>
                <span className="w-20 shrink-0 text-right text-sm font-bold text-slate-600">
                  {done}/{s.lessons.length} · ⭐{stars}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card-toy mt-4 px-5 py-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">❗ Câu bé hay nhầm ({data.mistakes.length})</h2>
          {data.mistakes.length > 0 && (
            <button
              type="button"
              onClick={() => clearMistakes.mutate()}
              className="rounded-full bg-red-50 px-3 py-1.5 font-display text-sm font-bold text-red-600"
            >
              Xóa tất cả
            </button>
          )}
        </div>
        {data.mistakes.length === 0 ? (
          <p className="mt-2 font-medium text-[var(--dim)]">
            Chưa có câu nào bé làm sai hai lần. Tuyệt vời!
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {data.mistakes.slice(0, 20).map((m) => (
              <li
                key={m.id}
                className="flex items-start gap-3 rounded-2xl bg-orange-50 px-4 py-3"
              >
                <span className="text-2xl">{subjectById(m.subjectId)?.emoji ?? "📚"}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{m.question}</span>
                  <span className="block text-sm">
                    Bé chọn: <b className="text-red-500">{m.chosenAnswer}</b> · Đúng:{" "}
                    <b className="text-green-600">{m.correctAnswer}</b>
                  </span>
                  <span className="block text-xs font-medium text-[var(--dim)]">
                    {subjectById(m.subjectId)?.name} ·{" "}
                    {new Date(m.createdAt).toLocaleDateString("vi-VN")}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col gap-1">
                  <button
                    type="button"
                    className="rounded-full bg-sky-500 px-3 py-1 font-display text-sm font-bold text-white"
                    onClick={() =>
                      go({ name: "lesson", subjectId: m.subjectId, lessonId: m.lessonId })
                    }
                  >
                    Luyện lại
                  </button>
                  <button
                    type="button"
                    aria-label="Xóa câu này"
                    onClick={() => delMistake.mutate(m.id)}
                    className="flex items-center justify-center rounded-full bg-white px-3 py-1 text-red-500"
                  >
                    <Trash2 size={15} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card-toy mt-4 px-5 py-4">
        <h2 className="font-display text-xl font-bold">⚙️ Cài đặt</h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="font-semibold">Cấp độ học:</span>
          {LEVELS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => updateProfile.mutate({ level: l.id })}
              className={`rounded-full px-4 py-2 font-display font-bold shadow ${
                profile.level === l.id ? "bg-[#ff7a45] text-white" : "bg-white"
              }`}
            >
              {l.emoji} {l.name}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="font-semibold">Giọng đọc:</span>
          <button
            type="button"
            onClick={() => {
              if (profile.soundOn) stopSpeech();
              updateProfile.mutate({ soundOn: !profile.soundOn });
            }}
            className={`rounded-full px-4 py-2 font-display font-bold shadow ${
              profile.soundOn ? "bg-emerald-500 text-white" : "bg-white"
            }`}
          >
            {profile.soundOn ? "🔊 Đang bật" : "🔇 Đang tắt"}
          </button>
          <button
            type="button"
            onClick={() => go({ name: "setup" })}
            className="rounded-full bg-white px-4 py-2 font-display font-bold shadow"
          >
            ✏️ Đổi tên / hình đại diện / thú cưng
          </button>
        </div>
        <VoiceSettings />
        <div className="mt-6 border-t border-dashed border-slate-200 pt-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="rounded-full bg-red-50 px-4 py-2 font-display font-bold text-red-600"
            >
              Đặt lại toàn bộ tiến trình…
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-red-600">
                Xóa hết sao, xu, vé và lịch sử học của bé?
              </span>
              <button
                type="button"
                onClick={() => reset.mutate()}
                className="btn-chunky bg-red-500 px-4 text-white"
              >
                Đúng, đặt lại
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="btn-chunky bg-white px-4 ring-2 ring-slate-200"
              >
                Hủy
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="card-toy mt-4 px-5 py-4">
        <h2 className="font-display text-xl font-bold">💻 Source code để test</h2>
        <p className="mt-2 font-medium text-[var(--dim)]">
          File zip (364 file, khoảng 2,7 MB) gồm toàn bộ mã nguồn của trang này:
          giao diện React + TypeScript
          (client/), server actions và schema (server/), migration cơ sở dữ liệu
          (drizzle/), 333 clip giọng đọc thu sẵn, ảnh bìa và file README-TEST.md
          hướng dẫn cấu trúc, cách chạy thử và những phần phụ thuộc vào môi trường
          Muse. Dữ liệu học của bé không nằm trong file này.
        </p>
        <a
          href={sourceZipUrl}
          download="website-hoc-cho-be-source.zip"
          className="btn-chunky mt-4 bg-sky-500 text-white"
        >
          <Download size={20} /> Tải source code (.zip)
        </a>
      </section>
    </div>
  );
}

// ================= Hồ sơ / thiết lập =================
function SetupView({
  profile,
  go,
  invalidate,
  showToast,
}: {
  profile: Profile;
  go: (v: View) => void;
  invalidate: () => void;
  showToast: (m: string) => void;
}) {
  const [name, setName] = useState(profile.name);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [level, setLevel] = useState<Level>(profile.level);
  const [petSpecies, setPetSpecies] = useState(profile.petSpecies);
  const [petName, setPetName] = useState(profile.petName);
  const [nameError, setNameError] = useState("");

  const save = useMutation({
    mutationFn: () =>
      api.updateProfile({
        name: name.trim(),
        avatar,
        level,
        petSpecies,
        petName: petName.trim() || "Miu",
        onboarded: true,
      }),
    onSuccess: () => {
      invalidate();
      showToast(`Chào ${name.trim()}! Bắt đầu học thôi 🎒`);
      go({ name: "home" });
    },
    onError: () => showToast("Chưa lưu được hồ sơ, thử lại nhé."),
  });

  return (
    <div className="mx-auto max-w-2xl pt-3">
      <h1 className="text-center font-display text-3xl font-extrabold">🎒 Hồ sơ của bé</h1>
      <section className="card-toy mt-4 px-5 py-5">
        <label htmlFor="kid-name" className="font-display text-lg font-bold">
          Tên của bé
        </label>
        <input
          id="kid-name"
          {...FIELDS.updateProfile.name}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 w-full rounded-2xl border-2 border-slate-200 px-4 py-3 font-display text-xl font-bold outline-none focus:border-sky-400"
          placeholder="Ví dụ: Bé Na"
        />
        {nameError && <p className="mt-1 font-semibold text-red-500">{nameError}</p>}

        <p className="mt-5 font-display text-lg font-bold">Chọn hình đại diện</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {AVATARS.map((a) => (
            <button
              key={a}
              type="button"
              aria-label={`Hình đại diện ${a}`}
              onClick={() => setAvatar(a)}
              className={`flex h-14 w-14 items-center justify-center rounded-2xl text-3xl shadow ${
                avatar === a ? "bg-amber-200 ring-4 ring-amber-400" : "bg-sky-50"
              }`}
            >
              {a}
            </button>
          ))}
        </div>

        <p className="mt-5 font-display text-lg font-bold">Cấp độ học</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LEVELS.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-label={`Cấp ${l.name}, ${l.age}`}
              onClick={() => setLevel(l.id)}
              className={`rounded-3xl px-3 py-3 text-center shadow ${
                level === l.id ? "bg-[#ff7a45] text-white" : "bg-sky-50"
              }`}
            >
              <span className="block text-3xl">{l.emoji}</span>
              <span className="block font-display font-bold">{l.name}</span>
              <span className="block text-xs font-semibold opacity-80">{l.age}</span>
            </button>
          ))}
        </div>

        <p className="mt-5 font-display text-lg font-bold">Bạn thú cưng của bé</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {PETS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-label={`Thú cưng ${p.name}`}
              onClick={() => setPetSpecies(p.id)}
              className={`flex h-14 w-14 items-center justify-center rounded-2xl text-3xl shadow ${
                petSpecies === p.id ? "bg-pink-200 ring-4 ring-pink-400" : "bg-pink-50"
              }`}
            >
              {p.emoji}
            </button>
          ))}
        </div>
        <label htmlFor="pet-name" className="mt-4 block font-display text-lg font-bold">
          Tên thú cưng
        </label>
        <input
          id="pet-name"
          {...FIELDS.updateProfile.petName}
          value={petName}
          onChange={(e) => setPetName(e.target.value)}
          className="mt-1 w-full rounded-2xl border-2 border-slate-200 px-4 py-3 font-display text-xl font-bold outline-none focus:border-pink-400"
          placeholder="Ví dụ: Miu"
        />

        <button
          type="button"
          disabled={save.isPending}
          onClick={() => {
            if (!name.trim()) {
              setNameError("Bé nhập tên của mình nhé!");
              return;
            }
            setNameError("");
            save.mutate();
          }}
          className="btn-chunky mt-6 w-full bg-emerald-500 text-white"
        >
          <Trophy size={20} /> Lưu hồ sơ, bắt đầu học!
        </button>
      </section>
    </div>
  );
}
