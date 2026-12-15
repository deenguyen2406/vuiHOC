import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Trophy } from "lucide-react";
import { rnd, sample, shuffle } from "./data";

export interface GameDef {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  color: string;
}

export const GAMES: GameDef[] = [
  { id: "memory", name: "Lật thẻ nhớ", emoji: "🃏", desc: "Tìm các cặp hình giống nhau", color: "#d946ef" },
  { id: "maze", name: "Mê cung", emoji: "🌀", desc: "Dẫn bạn thỏ tới củ cà rốt", color: "#22c55e" },
  { id: "sudoku", name: "Sudoku 4×4", emoji: "🔢", desc: "Điền số 1–4 không trùng hàng", color: "#3b82f6" },
  { id: "catch", name: "Bắt trái cây", emoji: "🧺", desc: "Chạm trái cây rơi trong 30 giây", color: "#f97316" },
  { id: "whack", name: "Đập chuột chũi", emoji: "🐹", desc: "Chạm chuột chũi thật nhanh", color: "#a855f7" },
  { id: "simon", name: "Simon màu sắc", emoji: "🎨", desc: "Nhớ và lặp lại dãy màu", color: "#ec4899" },
];

function WinBanner({ coins, onReplay }: { coins: number; onReplay: () => void }) {
  return (
    <div className="mt-4 rounded-3xl bg-amber-100 p-4 text-center">
      <Trophy className="mx-auto text-amber-500" size={36} />
      <p className="mt-1 font-display text-xl font-bold text-amber-800">
        Bé thắng rồi! Nhận {coins} xu 🪙
      </p>
      <button
        type="button"
        onClick={onReplay}
        className="btn-chunky mt-3 bg-[#ff7a45] text-white"
      >
        <RotateCcw size={18} /> Chơi lại
      </button>
    </div>
  );
}

// ---------- Lật thẻ nhớ (dùng cả trong bài học) ----------
export function MemoryBoard({
  emojis,
  onDone,
}: {
  emojis: string[];
  onDone: (mistakes: number) => void;
}) {
  const [cards, setCards] = useState(() =>
    shuffle([...emojis, ...emojis]).map((e, i) => ({ id: i, emoji: e, open: false, matched: false })),
  );
  const [picked, setPicked] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const doneRef = useRef(false);

  const flip = (id: number) => {
    if (picked.length >= 2) return;
    const card = cards.find((c) => c.id === id);
    if (!card || card.open || card.matched) return;
    const next = cards.map((c) => (c.id === id ? { ...c, open: true } : c));
    setCards(next);
    const newPicked = [...picked, id];
    setPicked(newPicked);
    if (newPicked.length === 2) {
      const [a, b] = newPicked.map((pid) => next.find((c) => c.id === pid));
      if (a && b && a.emoji === b.emoji) {
        const matched = next.map((c) =>
          newPicked.includes(c.id) ? { ...c, matched: true } : c,
        );
        setCards(matched);
        setPicked([]);
        if (matched.every((c) => c.matched) && !doneRef.current) {
          doneRef.current = true;
          setTimeout(() => onDone(mistakes), 600);
        }
      } else {
        setMistakes((m) => m + 1);
        setTimeout(() => {
          setCards((cur) =>
            cur.map((c) => (newPicked.includes(c.id) ? { ...c, open: false } : c)),
          );
          setPicked([]);
        }, 800);
      }
    }
  };

  const cols = cards.length <= 6 ? 3 : cards.length <= 8 ? 4 : 4;
  return (
    <div
      className="mx-auto grid max-w-sm gap-2"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}
    >
      {cards.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-label={c.open || c.matched ? `Thẻ ${c.emoji}` : "Thẻ úp, chạm để lật"}
          onClick={() => flip(c.id)}
          className={`aspect-square rounded-2xl text-3xl shadow-[0_4px_0_rgba(0,0,0,0.12)] transition sm:text-4xl ${
            c.matched
              ? "bg-green-200"
              : c.open
                ? "bg-white"
                : "bg-gradient-to-br from-violet-400 to-fuchsia-400 text-white"
          }`}
        >
          {c.open || c.matched ? c.emoji : "?"}
        </button>
      ))}
    </div>
  );
}

function MemoryGame({ onWin }: { onWin: (coins: number) => void }) {
  const [round, setRound] = useState(0);
  const [won, setWon] = useState(0);
  const emojis = sample(["🐶", "🐱", "🍎", "🍌", "⭐", "🚗", "🌸", "🐰", "🦋", "🍓"], 6);
  return (
    <div key={round}>
      <p className="mb-3 text-center font-display text-lg font-bold">Tìm 6 cặp giống nhau!</p>
      <MemoryBoard
        emojis={emojis}
        onDone={(mistakes) => {
          const coins = mistakes <= 4 ? 15 : mistakes <= 8 ? 10 : 6;
          setWon(coins);
          onWin(coins);
        }}
      />
      {won > 0 && (
        <WinBanner
          coins={won}
          onReplay={() => {
            setWon(0);
            setRound((r) => r + 1);
          }}
        />
      )}
    </div>
  );
}

// ---------- Mê cung ----------
const MAZE = [
  "S....#....",
  "####.#.##.",
  "....#.#...",
  ".##.#.###.",
  ".#...#...#",
  ".#.#####.#",
  ".#.....#.#",
  ".#####.#.#",
  ".....#...G",
];
function MazeGame({ onWin }: { onWin: (coins: number) => void }) {
  const start: [number, number] = [0, 0];
  const [pos, setPos] = useState<[number, number]>(start);
  const [steps, setSteps] = useState(0);
  const [won, setWon] = useState(0);
  const move = useCallback(
    (dx: number, dy: number) => {
      if (won) return;
      setPos(([x, y]) => {
        const nx = x + dx;
        const ny = y + dy;
        const row = MAZE[ny];
        if (!row || nx < 0 || nx >= row.length) return [x, y];
        const cell = row[nx];
        if (cell === "#") return [x, y];
        setSteps((s) => s + 1);
        if (cell === "G") {
          const coins = steps < 30 ? 15 : 10;
          setWon(coins);
          onWin(coins);
        }
        return [nx, ny];
      });
    },
    [won, steps, onWin],
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp") move(0, -1);
      if (e.key === "ArrowDown") move(0, 1);
      if (e.key === "ArrowLeft") move(-1, 0);
      if (e.key === "ArrowRight") move(1, 0);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move]);
  return (
    <div>
      <p className="mb-3 text-center font-display text-lg font-bold">
        Dẫn bạn thỏ 🐰 tới củ cà rốt 🥕 · {steps} bước
      </p>
      <div className="mx-auto grid max-w-sm grid-cols-10 gap-0.5">
        {MAZE.flatMap((row, y) =>
          row.split("").map((cell, x) => (
            <div
              key={`${x}-${y}`}
              className={`flex aspect-square items-center justify-center rounded-md text-base sm:text-xl ${
                cell === "#" ? "bg-emerald-700" : "bg-emerald-100"
              }`}
            >
              {pos[0] === x && pos[1] === y ? "🐰" : cell === "G" ? "🥕" : ""}
            </div>
          )),
        )}
      </div>
      <div className="mx-auto mt-4 grid w-44 grid-cols-3 gap-2">
        <span />
        <button type="button" aria-label="Đi lên" className="btn-pad" onClick={() => move(0, -1)}>
          <ArrowUp />
        </button>
        <span />
        <button type="button" aria-label="Đi sang trái" className="btn-pad" onClick={() => move(-1, 0)}>
          <ArrowLeft />
        </button>
        <button type="button" aria-label="Đi xuống" className="btn-pad" onClick={() => move(0, 1)}>
          <ArrowDown />
        </button>
        <button type="button" aria-label="Đi sang phải" className="btn-pad" onClick={() => move(1, 0)}>
          <ArrowRight />
        </button>
      </div>
      {won > 0 && (
        <WinBanner
          coins={won}
          onReplay={() => {
            setPos(start);
            setSteps(0);
            setWon(0);
          }}
        />
      )}
    </div>
  );
}

// ---------- Sudoku 4x4 ----------
function makeSudoku() {
  const base = [
    [1, 2, 3, 4],
    [3, 4, 1, 2],
    [2, 1, 4, 3],
    [4, 3, 2, 1],
  ];
  const map = shuffle([1, 2, 3, 4]);
  const solution = base.map((row) => row.map((v) => map[v - 1] as number));
  const puzzle = solution.map((row) => [...row]);
  let removed = 0;
  while (removed < 8) {
    const x = rnd(0, 3);
    const y = rnd(0, 3);
    if ((puzzle[y] as number[])[x] !== 0) {
      (puzzle[y] as number[])[x] = 0;
      removed++;
    }
  }
  return { solution, puzzle };
}
function SudokuGame({ onWin }: { onWin: (coins: number) => void }) {
  const [game, setGame] = useState(makeSudoku);
  const [board, setBoard] = useState(() => game.puzzle.map((r) => [...r]));
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [won, setWon] = useState(0);
  const given = game.puzzle;
  const place = (n: number) => {
    if (!selected || won) return;
    const [x, y] = selected;
    if ((given[y] as number[])[x] !== 0) return;
    const next = board.map((r) => [...r]);
    (next[y] as number[])[x] = n;
    setBoard(next);
    if (next.every((row, ry) => row.every((v, rx) => v === (game.solution[ry] as number[])[rx]))) {
      setWon(15);
      onWin(15);
    }
  };
  return (
    <div>
      <p className="mb-3 text-center font-display text-lg font-bold">
        Điền số 1–4 sao cho mỗi hàng, mỗi cột không trùng nhau
      </p>
      <div className="mx-auto grid max-w-xs grid-cols-4 gap-1.5">
        {board.flatMap((row, y) =>
          row.map((v, x) => {
            const isGiven = (given[y] as number[])[x] !== 0;
            const wrong = v !== 0 && v !== (game.solution[y] as number[])[x];
            return (
              <button
                key={`${x}-${y}`}
                type="button"
                aria-label={`Ô hàng ${y + 1} cột ${x + 1}${v ? ` số ${v}` : " trống"}`}
                onClick={() => setSelected([x, y])}
                className={`aspect-square rounded-xl font-display text-2xl font-bold shadow-[0_3px_0_rgba(0,0,0,0.1)] ${
                  selected?.[0] === x && selected?.[1] === y
                    ? "bg-amber-300"
                    : isGiven
                      ? "bg-sky-100 text-sky-800"
                      : "bg-white"
                } ${wrong ? "text-red-500" : "text-slate-800"}`}
              >
                {v || ""}
              </button>
            );
          }),
        )}
      </div>
      <div className="mt-4 flex justify-center gap-2">
        {[1, 2, 3, 4].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`Điền số ${n}`}
            onClick={() => place(n)}
            className="btn-pad h-14 w-14 font-display text-2xl font-bold"
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          aria-label="Xóa số trong ô"
          onClick={() => place(0)}
          className="btn-pad h-14 w-14 text-xl"
        >
          ⌫
        </button>
      </div>
      {won > 0 && (
        <WinBanner
          coins={won}
          onReplay={() => {
            const g = makeSudoku();
            setGame(g);
            setBoard(g.puzzle.map((r) => [...r]));
            setWon(0);
            setSelected(null);
          }}
        />
      )}
    </div>
  );
}

// ---------- Bắt trái cây ----------
interface Falling {
  id: number;
  emoji: string;
  x: number;
  y: number;
  speed: number;
}
function CatchGame({ onWin }: { onWin: (coins: number) => void }) {
  const [items, setItems] = useState<Falling[]>([]);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(30);
  const [playing, setPlaying] = useState(false);
  const [won, setWon] = useState(0);
  const idRef = useRef(0);
  const scoreRef = useRef(0);

  useEffect(() => {
    if (!playing) return;
    const tick = setInterval(() => {
      setItems((cur) =>
        cur
          .map((i) => ({ ...i, y: i.y + i.speed }))
          .filter((i) => i.y < 105),
      );
      if (Math.random() < 0.55) {
        idRef.current += 1;
        setItems((cur) => [
          ...cur,
          {
            id: idRef.current,
            emoji: sample(["🍎", "🍌", "🍓", "🍊", "🍇", "🥭"], 1)[0] as string,
            x: rnd(2, 88),
            y: -8,
            speed: rnd(2, 4),
          },
        ]);
      }
    }, 120);
    const timer = setInterval(() => {
      setTime((t) => {
        if (t <= 1) {
          setPlaying(false);
          const coins = Math.min(20, Math.max(3, scoreRef.current));
          setWon(coins);
          onWin(coins);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => {
      clearInterval(tick);
      clearInterval(timer);
    };
  }, [playing, onWin]);

  const start = () => {
    setItems([]);
    setScore(0);
    scoreRef.current = 0;
    setTime(30);
    setWon(0);
    setPlaying(true);
  };
  return (
    <div>
      <p className="mb-2 text-center font-display text-lg font-bold">
        🧺 Đã bắt: {score} · ⏰ {time} giây
      </p>
      <div className="relative mx-auto h-80 max-w-md overflow-hidden rounded-3xl bg-gradient-to-b from-sky-200 to-emerald-100">
        {items.map((i) => (
          <button
            key={i.id}
            type="button"
            aria-label={`Bắt ${i.emoji}`}
            onClick={() => {
              setItems((cur) => cur.filter((x) => x.id !== i.id));
              scoreRef.current += 1;
              setScore(scoreRef.current);
            }}
            className="absolute text-4xl"
            style={{ left: `${i.x}%`, top: `${i.y}%` }}
          >
            {i.emoji}
          </button>
        ))}
        {!playing && won === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <button type="button" onClick={start} className="btn-chunky bg-[#ff7a45] text-white">
              ▶ Bắt đầu bắt trái cây
            </button>
          </div>
        )}
      </div>
      {won > 0 && <WinBanner coins={won} onReplay={start} />}
    </div>
  );
}

// ---------- Đập chuột chũi ----------
function WhackGame({ onWin }: { onWin: (coins: number) => void }) {
  const [active, setActive] = useState(-1);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(30);
  const [playing, setPlaying] = useState(false);
  const [won, setWon] = useState(0);
  const scoreRef = useRef(0);

  useEffect(() => {
    if (!playing) return;
    const mole = setInterval(() => setActive(rnd(0, 8)), 750);
    const timer = setInterval(() => {
      setTime((t) => {
        if (t <= 1) {
          setPlaying(false);
          setActive(-1);
          const coins = Math.min(20, Math.max(3, scoreRef.current));
          setWon(coins);
          onWin(coins);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => {
      clearInterval(mole);
      clearInterval(timer);
    };
  }, [playing, onWin]);

  const start = () => {
    setScore(0);
    scoreRef.current = 0;
    setTime(30);
    setWon(0);
    setPlaying(true);
  };
  return (
    <div>
      <p className="mb-3 text-center font-display text-lg font-bold">
        🐹 Điểm: {score} · ⏰ {time} giây
      </p>
      <div className="mx-auto grid max-w-sm grid-cols-3 gap-2">
        {Array.from({ length: 9 }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={active === i ? "Chuột chũi, chạm ngay!" : `Hang ${i + 1}`}
            onClick={() => {
              if (playing && active === i) {
                scoreRef.current += 1;
                setScore(scoreRef.current);
                setActive(-1);
              }
            }}
            className="flex aspect-square items-center justify-center rounded-3xl bg-amber-200 text-5xl shadow-[0_4px_0_rgba(0,0,0,0.12)]"
          >
            {active === i ? "🐹" : "🕳️"}
          </button>
        ))}
      </div>
      {!playing && won === 0 && (
        <div className="mt-4 text-center">
          <button type="button" onClick={start} className="btn-chunky bg-[#ff7a45] text-white">
            ▶ Bắt đầu chơi
          </button>
        </div>
      )}
      {won > 0 && <WinBanner coins={won} onReplay={start} />}
    </div>
  );
}

// ---------- Simon màu sắc ----------
const SIMON = [
  { color: "#ef4444", name: "đỏ", freq: 330 },
  { color: "#3b82f6", name: "xanh dương", freq: 392 },
  { color: "#22c55e", name: "xanh lá", freq: 440 },
  { color: "#facc15", name: "vàng", freq: 523 },
];
// Dùng chung một AudioContext: tạo mới mỗi tiếng bíp dễ bị iOS chặn/mất tiếng
// và chạm giới hạn số context của trình duyệt.
let sharedCtx: AudioContext | null = null;
function beep(freq: number) {
  try {
    if (!sharedCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      sharedCtx = new Ctx();
    }
    const ctx = sharedCtx;
    if (ctx.state === "suspended") void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = "sine";
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.45);
  } catch {
    /* thiết bị không hỗ trợ âm thanh */
  }
}
export { beep };

function SimonGame({ onWin }: { onWin: (coins: number) => void }) {
  const [seq, setSeq] = useState<number[]>([]);
  const [input, setInput] = useState<number[]>([]);
  const [flash, setFlash] = useState(-1);
  const [phase, setPhase] = useState<"idle" | "show" | "input" | "over">("idle");
  const [won, setWon] = useState(0);

  const playSeq = useCallback((s: number[]) => {
    setPhase("show");
    setInput([]);
    s.forEach((idx, i) => {
      setTimeout(() => {
        setFlash(idx);
        beep((SIMON[idx] as (typeof SIMON)[number]).freq);
        setTimeout(() => setFlash(-1), 420);
        if (i === s.length - 1) setTimeout(() => setPhase("input"), 550);
      }, 650 * (i + 1));
    });
  }, []);

  const start = () => {
    const s = [rnd(0, 3)];
    setSeq(s);
    setWon(0);
    playSeq(s);
  };
  const press = (idx: number) => {
    if (phase !== "input") return;
    beep((SIMON[idx] as (typeof SIMON)[number]).freq);
    setFlash(idx);
    setTimeout(() => setFlash(-1), 250);
    const next = [...input, idx];
    if (seq[next.length - 1] !== idx) {
      setPhase("over");
      const coins = Math.min(20, Math.max(3, (seq.length - 1) * 3));
      setWon(coins);
      onWin(coins);
      return;
    }
    setInput(next);
    if (next.length === seq.length) {
      if (seq.length >= 8) {
        setPhase("over");
        setWon(20);
        onWin(20);
        return;
      }
      const extended = [...seq, rnd(0, 3)];
      setSeq(extended);
      setTimeout(() => playSeq(extended), 800);
    }
  };
  return (
    <div>
      <p className="mb-3 text-center font-display text-lg font-bold">
        {phase === "show"
          ? "👀 Nhìn và nghe dãy màu…"
          : phase === "input"
            ? `👆 Bé lặp lại nhé! (${input.length}/${seq.length})`
            : phase === "over"
              ? `Bé nhớ được dãy ${Math.max(0, seq.length - 1)} màu!`
              : "Nhớ dãy màu và chạm lại đúng thứ tự"}
      </p>
      <div className="mx-auto grid max-w-xs grid-cols-2 gap-3">
        {SIMON.map((s, i) => (
          <button
            key={s.name}
            type="button"
            aria-label={`Màu ${s.name}`}
            onClick={() => press(i)}
            className="aspect-square rounded-3xl shadow-[0_5px_0_rgba(0,0,0,0.18)] transition"
            style={{
              backgroundColor: s.color,
              opacity: flash === i ? 1 : 0.55,
              transform: flash === i ? "scale(1.06)" : "scale(1)",
            }}
          />
        ))}
      </div>
      {phase === "idle" && (
        <div className="mt-4 text-center">
          <button type="button" onClick={start} className="btn-chunky bg-[#ff7a45] text-white">
            ▶ Bắt đầu chơi
          </button>
        </div>
      )}
      {won > 0 && <WinBanner coins={won} onReplay={start} />}
    </div>
  );
}

export function GamePlayer({
  gameId,
  onWin,
}: {
  gameId: string;
  onWin: (coins: number) => void;
}) {
  switch (gameId) {
    case "memory":
      return <MemoryGame onWin={onWin} />;
    case "maze":
      return <MazeGame onWin={onWin} />;
    case "sudoku":
      return <SudokuGame onWin={onWin} />;
    case "catch":
      return <CatchGame onWin={onWin} />;
    case "whack":
      return <WhackGame onWin={onWin} />;
    case "simon":
      return <SimonGame onWin={onWin} />;
    default:
      return <p>Trò chơi đang được chuẩn bị.</p>;
  }
}
