import {
defineAction,
z,
type ActionsModule,
type Ctx,
} from "@hatch/space-sdk";
import { desc, eq, sql } from "drizzle-orm";
import * as schema from "./schema";

// ---- Shop catalog (server is the price authority; client renders it) ----
export const SHOP = [
  // Food (consumable, fed immediately)
  { id: "food-apple", kind: "food", name: "Táo giòn", emoji: "🍎", price: 5, hunger: 15, happy: 5 },
  { id: "food-cake", kind: "food", name: "Bánh kem", emoji: "🍰", price: 12, hunger: 25, happy: 15 },
  { id: "food-milk", kind: "food", name: "Sữa tươi", emoji: "🥛", price: 8, hunger: 18, happy: 8 },
  { id: "food-fish", kind: "food", name: "Cá nướng", emoji: "🐟", price: 15, hunger: 35, happy: 12 },
  { id: "food-berry", kind: "food", name: "Dâu tây", emoji: "🍓", price: 10, hunger: 20, happy: 12 },
  { id: "food-pizza", kind: "food", name: "Pizza mini", emoji: "🍕", price: 20, hunger: 45, happy: 20 },
  // Pet accessories (owned, one equipped)
  { id: "acc-bow", kind: "accessory", name: "Nơ hồng", emoji: "🎀", price: 40 },
  { id: "acc-hat", kind: "accessory", name: "Mũ chóp", emoji: "🎩", price: 60 },
  { id: "acc-glasses", kind: "accessory", name: "Kính ngầu", emoji: "🕶️", price: 55 },
  { id: "acc-crown", kind: "accessory", name: "Vương miện", emoji: "👑", price: 150 },
  { id: "acc-flower", kind: "accessory", name: "Hoa cài đầu", emoji: "🌸", price: 35 },
  { id: "acc-scarf", kind: "accessory", name: "Khăn quàng", emoji: "🧣", price: 45 },
  { id: "acc-star", kind: "accessory", name: "Kẹp ngôi sao", emoji: "⭐", price: 30 },
  { id: "acc-balloon", kind: "accessory", name: "Bóng bay", emoji: "🎈", price: 50 },
  // Room decoration (owned, toggle placed)
  { id: "room-plant", kind: "room", name: "Chậu cây", emoji: "🪴", price: 45 },
  { id: "room-lamp", kind: "room", name: "Đèn ngủ", emoji: "🛋️", price: 70 },
  { id: "room-books", kind: "room", name: "Kệ sách", emoji: "📚", price: 65 },
  { id: "room-ball", kind: "room", name: "Bóng đá", emoji: "⚽", price: 40 },
  { id: "room-teddy", kind: "room", name: "Gấu bông", emoji: "🧸", price: 80 },
  { id: "room-rainbow", kind: "room", name: "Cầu vồng", emoji: "🌈", price: 100 },
  { id: "room-piano", kind: "room", name: "Đàn piano", emoji: "🎹", price: 180 },
  { id: "room-rocket", kind: "room", name: "Tên lửa", emoji: "🚀", price: 160 },
  { id: "room-aquarium", kind: "room", name: "Bể cá", emoji: "🐠", price: 120 },
  { id: "room-clock", kind: "room", name: "Đồng hồ", emoji: "🕰️", price: 55 },
] as const;

const CHECKIN_REWARDS = [
  { coins: 10, tickets: 0 },
  { coins: 15, tickets: 0 },
  { coins: 0, tickets: 1 },
  { coins: 20, tickets: 0 },
  { coins: 25, tickets: 0 },
  { coins: 0, tickets: 1 },
  { coins: 50, tickets: 1 },
];

const profileSchema = z.object({
  name: z.string(),
  avatar: z.string(),
  level: z.enum(["mam", "choi", "lop1", "lop2"]),
  onboarded: z.boolean(),
  coins: z.number(),
  tickets: z.number(),
  soundOn: z.boolean(),
  lastCheckinDate: z.string().nullable(),
  checkinDay: z.number(),
  streak: z.number(),
  petSpecies: z.string(),
  petName: z.string(),
  petHunger: z.number(),
  petHappy: z.number(),
  petEnergy: z.number(),
  petAccessory: z.string().nullable(),
  ownedItems: z.array(z.string()),
  roomItems: z.array(z.string()),
});

type ProfileRow = typeof schema.profile.$inferSelect;

function parseList(raw: string): string[] {
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function toProfile(row: ProfileRow): z.infer<typeof profileSchema> {
  return {
    name: row.name,
    avatar: row.avatar,
    level: row.level,
    onboarded: row.onboarded === 1,
    coins: row.coins,
    tickets: row.tickets,
    soundOn: row.soundOn === 1,
    lastCheckinDate: row.lastCheckinDate,
    checkinDay: row.checkinDay,
    streak: row.streak,
    petSpecies: row.petSpecies,
    petName: row.petName,
    petHunger: row.petHunger,
    petHappy: row.petHappy,
    petEnergy: row.petEnergy,
    petAccessory: row.petAccessory,
    ownedItems: parseList(row.ownedItems),
    roomItems: parseList(row.roomItems),
  };
}

const clamp100 = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

async function ensureProfile(ctx: Ctx): Promise<ProfileRow> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.profile).where(eq(schema.profile.id, 1));
  const existing = rows[0];
  if (existing) {
    // Gentle pet decay while away: -2 hunger / -1 happy / +3 energy per hour.
    const hours = (Date.now() - existing.updatedAt.getTime()) / 3_600_000;
    if (hours >= 1) {
      const h = Math.min(24, Math.floor(hours));
      const [updated] = await db
        .update(schema.profile)
        .set({
          petHunger: clamp100(existing.petHunger - 2 * h),
          petHappy: clamp100(existing.petHappy - h),
          petEnergy: clamp100(existing.petEnergy + 3 * h),
          updatedAt: new Date(),
        })
        .where(eq(schema.profile.id, 1))
        .returning();
      if (updated) return updated;
    }
    return existing;
  }
  const [inserted] = await db
    .insert(schema.profile)
    .values({ id: 1 })
    .returning();
  if (!inserted) throw new Error("Không tạo được hồ sơ của bé.");
  return inserted;
}

async function patchProfile(
  ctx: Ctx,
  patch: Partial<typeof schema.profile.$inferInsert>,
): Promise<z.infer<typeof profileSchema>> {
  const db = ctx.db<typeof schema>();
  await ensureProfile(ctx);
  const [updated] = await db
    .update(schema.profile)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(schema.profile.id, 1))
    .returning();
  if (!updated) throw new Error("Không lưu được thay đổi.");
  ctx.invalidateQueries();
  return toProfile(updated);
}

export const Actions = {
  getState: defineAction({
    description:
      "Đọc toàn bộ trạng thái của bé: hồ sơ, ví xu/vé, thú cưng, sao từng bài, lịch sử học, câu hay nhầm và danh mục shop.",
    request: z.object({}),
    response: z.object({
      profile: profileSchema,
      progress: z.array(
        z.object({
          subjectId: z.string(),
          lessonId: z.string(),
          stars: z.number(),
          bestCorrect: z.number(),
          bestTotal: z.number(),
          plays: z.number(),
        }),
      ),
      sessions: z.array(
        z.object({
          id: z.number(),
          subjectId: z.string(),
          lessonId: z.string(),
          lessonTitle: z.string(),
          correct: z.number(),
          total: z.number(),
          stars: z.number(),
          coinsEarned: z.number(),
          createdAt: z.string(),
        }),
      ),
      mistakes: z.array(
        z.object({
          id: z.number(),
          subjectId: z.string(),
          lessonId: z.string(),
          question: z.string(),
          correctAnswer: z.string(),
          chosenAnswer: z.string(),
          createdAt: z.string(),
        }),
      ),
      totalStars: z.number(),
      shop: z.array(
        z.object({
          id: z.string(),
          kind: z.string(),
          name: z.string(),
          emoji: z.string(),
          price: z.number(),
          hunger: z.number().optional(),
          happy: z.number().optional(),
        }),
      ),
      checkinRewards: z.array(z.object({ coins: z.number(), tickets: z.number() })),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const profile = await ensureProfile(ctx);
      const progress = await db.select().from(schema.lessonProgress);
      const sessions = await db
        .select()
        .from(schema.sessions)
        .orderBy(desc(schema.sessions.id))
        .limit(120);
      const mistakes = await db
        .select()
        .from(schema.mistakes)
        .orderBy(desc(schema.mistakes.id))
        .limit(80);
      return {
        profile: toProfile(profile),
        progress: progress.map((p) => ({
          subjectId: p.subjectId,
          lessonId: p.lessonId,
          stars: p.stars,
          bestCorrect: p.bestCorrect,
          bestTotal: p.bestTotal,
          plays: p.plays,
        })),
        sessions: sessions.map((s) => ({
          id: s.id,
          subjectId: s.subjectId,
          lessonId: s.lessonId,
          lessonTitle: s.lessonTitle,
          correct: s.correct,
          total: s.total,
          stars: s.stars,
          coinsEarned: s.coinsEarned,
          createdAt: s.createdAt.toISOString(),
        })),
        mistakes: mistakes.map((m) => ({
          id: m.id,
          subjectId: m.subjectId,
          lessonId: m.lessonId,
          question: m.question,
          correctAnswer: m.correctAnswer,
          chosenAnswer: m.chosenAnswer,
          createdAt: m.createdAt.toISOString(),
        })),
        totalStars: progress.reduce((sum, p) => sum + p.stars, 0),
        shop: SHOP.map((i) => ({ ...i })),
        checkinRewards: CHECKIN_REWARDS,
      };
    },
  }),

  updateProfile: defineAction({
    description:
      "Cập nhật hồ sơ của bé: tên, hình đại diện, cấp độ học, bật/tắt tiếng, tên và loài thú cưng.",
    request: z.object({
      name: z.string().trim().min(1).max(24).optional(),
      avatar: z.string().min(1).max(8).optional(),
      level: z.enum(["mam", "choi", "lop1", "lop2"]).optional(),
      onboarded: z.boolean().optional(),
      soundOn: z.boolean().optional(),
      petName: z.string().trim().min(1).max(16).optional(),
      petSpecies: z.string().min(1).max(16).optional(),
    }),
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const profile = await patchProfile(ctx, {
        ...(args.name !== undefined ? { name: args.name } : {}),
        ...(args.avatar !== undefined ? { avatar: args.avatar } : {}),
        ...(args.level !== undefined ? { level: args.level } : {}),
        ...(args.onboarded !== undefined ? { onboarded: args.onboarded ? 1 : 0 } : {}),
        ...(args.soundOn !== undefined ? { soundOn: args.soundOn ? 1 : 0 } : {}),
        ...(args.petName !== undefined ? { petName: args.petName } : {}),
        ...(args.petSpecies !== undefined ? { petSpecies: args.petSpecies } : {}),
      });
      return { profile };
    },
  }),

  completeLesson: defineAction({
    description:
      "Ghi kết quả một bài học đã hoàn thành: tính sao (tối đa 3), cộng xu và vé, lưu sao tốt nhất, lịch sử và các câu bé làm sai.",
    request: z.object({
      subjectId: z.string().min(1).max(40),
      lessonId: z.string().min(1).max(60),
      lessonTitle: z.string().max(120).default(""),
      correct: z.number().int().min(0).max(30),
      total: z.number().int().min(1).max(30),
      mistakes: z
        .array(
          z.object({
            question: z.string().max(300),
            correctAnswer: z.string().max(120),
            chosenAnswer: z.string().max(120),
          }),
        )
        .max(30)
        .default([]),
    }),
    response: z.object({
      stars: z.number(),
      coinsEarned: z.number(),
      ticketsEarned: z.number(),
      profile: profileSchema,
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const profile = await ensureProfile(ctx);
      const correct = Math.min(args.correct, args.total);
      const ratio = correct / args.total;
      const stars = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : 1;

      const prevRows = await db
        .select()
        .from(schema.lessonProgress)
        .where(
          sql`${schema.lessonProgress.subjectId} = ${args.subjectId} AND ${schema.lessonProgress.lessonId} = ${args.lessonId}`,
        );
      const prev = prevRows[0];
      const isReplay = (prev?.stars ?? 0) >= stars;
      let coinsEarned = 5 + correct * 2 + stars * 3;
      if (isReplay) coinsEarned = Math.max(3, Math.floor(coinsEarned / 2));
      const ticketsEarned = stars >= 2 ? 1 : 0;

      await db
        .insert(schema.lessonProgress)
        .values({
          subjectId: args.subjectId,
          lessonId: args.lessonId,
          stars,
          bestCorrect: correct,
          bestTotal: args.total,
          plays: 1,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [schema.lessonProgress.subjectId, schema.lessonProgress.lessonId],
          set: {
            stars: sql`max(${schema.lessonProgress.stars}, ${stars})`,
            bestCorrect: sql`max(${schema.lessonProgress.bestCorrect}, ${correct})`,
            bestTotal: args.total,
            plays: sql`${schema.lessonProgress.plays} + 1`,
            updatedAt: new Date(),
          },
        });

      await db.insert(schema.sessions).values({
        subjectId: args.subjectId,
        lessonId: args.lessonId,
        lessonTitle: args.lessonTitle,
        correct,
        total: args.total,
        stars,
        coinsEarned,
      });

      if (args.mistakes.length > 0) {
        await db.insert(schema.mistakes).values(
          args.mistakes.map((m) => ({
            subjectId: args.subjectId,
            lessonId: args.lessonId,
            question: m.question,
            correctAnswer: m.correctAnswer,
            chosenAnswer: m.chosenAnswer,
          })),
        );
      }

      const updated = await patchProfile(ctx, {
        coins: profile.coins + coinsEarned,
        tickets: Math.min(99, profile.tickets + ticketsEarned),
        petHappy: clamp100(profile.petHappy + 3),
      });
      return { stars, coinsEarned, ticketsEarned, profile: updated };
    },
  }),

  checkIn: defineAction({
    description:
      "Điểm danh hằng ngày theo chu kỳ 7 ngày, nhận xu hoặc vé chơi game và cộng chuỗi ngày học liên tục.",
    request: z.object({
      today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    }),
    response: z.object({
      already: z.boolean(),
      dayIndex: z.number(),
      coinsEarned: z.number(),
      ticketsEarned: z.number(),
      profile: profileSchema,
    }),
    async handler(ctx, args) {
      const profile = await ensureProfile(ctx);
      if (profile.lastCheckinDate === args.today) {
        return {
          already: true,
          dayIndex: (profile.checkinDay + 6) % 7,
          coinsEarned: 0,
          ticketsEarned: 0,
          profile: toProfile(profile),
        };
      }
      const dayIndex = profile.checkinDay % 7;
      const reward = CHECKIN_REWARDS[dayIndex] ?? { coins: 10, tickets: 0 };
      // Streak continues only if yesterday was the last check-in.
      const [y = 1970, m = 1, d = 1] = args.today.split("-").map(Number);
      const yesterday = new Date(y, m - 1, d - 1);
      const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;
      const streak = profile.lastCheckinDate === yStr ? profile.streak + 1 : 1;
      const updated = await patchProfile(ctx, {
        coins: profile.coins + reward.coins,
        tickets: Math.min(99, profile.tickets + reward.tickets),
        lastCheckinDate: args.today,
        checkinDay: (dayIndex + 1) % 7,
        streak,
      });
      return {
        already: false,
        dayIndex,
        coinsEarned: reward.coins,
        ticketsEarned: reward.tickets,
        profile: updated,
      };
    },
  }),

  spendTicket: defineAction({
    description: "Dùng 1 vé để vào chơi một trò chơi giải trí.",
    request: z.object({ gameId: z.string().min(1).max(40) }),
    response: z.object({ ok: z.boolean(), profile: profileSchema }),
    async handler(ctx) {
      const profile = await ensureProfile(ctx);
      if (profile.tickets < 1) {
        return { ok: false, profile: toProfile(profile) };
      }
      const updated = await patchProfile(ctx, { tickets: profile.tickets - 1 });
      return { ok: true, profile: updated };
    },
  }),

  rewardGame: defineAction({
    description: "Cộng xu thưởng khi bé thắng một trò chơi giải trí (tối đa 20 xu mỗi lượt).",
    request: z.object({ coins: z.number().int().min(0).max(20) }),
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const profile = await ensureProfile(ctx);
      const updated = await patchProfile(ctx, { coins: profile.coins + args.coins });
      return { profile: updated };
    },
  }),

  buyItem: defineAction({
    description:
      "Mua phụ kiện cho thú cưng hoặc đồ trang trí phòng bằng xu; kiểm tra đủ xu và chưa sở hữu.",
    request: z.object({ itemId: z.string().min(1).max(40) }),
    response: z.object({ ok: z.boolean(), message: z.string(), profile: profileSchema }),
    async handler(ctx, args) {
      const profile = await ensureProfile(ctx);
      const item = SHOP.find((i) => i.id === args.itemId);
      if (!item || item.kind === "food") {
        return { ok: false, message: "Món này không bán ở đây.", profile: toProfile(profile) };
      }
      const owned = parseList(profile.ownedItems);
      if (owned.includes(item.id)) {
        return { ok: false, message: "Bé đã có món này rồi.", profile: toProfile(profile) };
      }
      if (profile.coins < item.price) {
        return {
          ok: false,
          message: `Chưa đủ xu. Cần ${item.price} xu, bé có ${profile.coins} xu. Học thêm bài để kiếm xu nhé!`,
          profile: toProfile(profile),
        };
      }
      const updated = await patchProfile(ctx, {
        coins: profile.coins - item.price,
        ownedItems: JSON.stringify([...owned, item.id]),
        ...(item.kind === "accessory" ? { petAccessory: item.id } : {}),
        ...(item.kind === "room"
          ? { roomItems: JSON.stringify([...parseList(profile.roomItems), item.id]) }
          : {}),
      });
      return { ok: true, message: `Đã mua ${item.name}!`, profile: updated };
    },
  }),

  feedPet: defineAction({
    description: "Mua thức ăn và cho thú cưng ăn ngay, tăng độ no và niềm vui.",
    request: z.object({ foodId: z.string().min(1).max(40) }),
    response: z.object({ ok: z.boolean(), message: z.string(), profile: profileSchema }),
    async handler(ctx, args) {
      const profile = await ensureProfile(ctx);
      const food = SHOP.find((i) => i.id === args.foodId && i.kind === "food");
      if (!food || !("hunger" in food)) {
        return { ok: false, message: "Không có món ăn này.", profile: toProfile(profile) };
      }
      if (profile.coins < food.price) {
        return {
          ok: false,
          message: `Chưa đủ xu để mua ${food.name}. Học thêm bài để kiếm xu nhé!`,
          profile: toProfile(profile),
        };
      }
      const updated = await patchProfile(ctx, {
        coins: profile.coins - food.price,
        petHunger: clamp100(profile.petHunger + food.hunger),
        petHappy: clamp100(profile.petHappy + food.happy),
      });
      return { ok: true, message: `${profile.petName} ăn ${food.name} ngon lành!`, profile: updated };
    },
  }),

  petAction: defineAction({
    description: "Chơi cùng, vuốt ve hoặc cho thú cưng ngủ để thay đổi chỉ số vui vẻ và năng lượng.",
    request: z.object({ kind: z.enum(["play", "pet", "sleep"]) }),
    response: z.object({ message: z.string(), profile: profileSchema }),
    async handler(ctx, args) {
      const profile = await ensureProfile(ctx);
      if (args.kind === "play") {
        if (profile.petEnergy < 10) {
          return {
            message: `${profile.petName} đang mệt, cho bạn ấy ngủ một chút nhé.`,
            profile: toProfile(profile),
          };
        }
        const updated = await patchProfile(ctx, {
          petHappy: clamp100(profile.petHappy + 12),
          petEnergy: clamp100(profile.petEnergy - 10),
          petHunger: clamp100(profile.petHunger - 5),
        });
        return { message: `${profile.petName} chơi rất vui!`, profile: updated };
      }
      if (args.kind === "sleep") {
        const updated = await patchProfile(ctx, {
          petEnergy: clamp100(profile.petEnergy + 40),
          petHunger: clamp100(profile.petHunger - 5),
        });
        return { message: `${profile.petName} ngủ một giấc ngon lành.`, profile: updated };
      }
      const updated = await patchProfile(ctx, {
        petHappy: clamp100(profile.petHappy + 6),
      });
      return { message: `${profile.petName} thích được vuốt ve lắm!`, profile: updated };
    },
  }),

  equipAccessory: defineAction({
    description: "Đeo hoặc tháo phụ kiện cho thú cưng (chỉ đeo được món đã mua).",
    request: z.object({ itemId: z.string().max(40).nullable() }),
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const profile = await ensureProfile(ctx);
      const owned = parseList(profile.ownedItems);
      const next =
        args.itemId && owned.includes(args.itemId) ? args.itemId : null;
      const updated = await patchProfile(ctx, { petAccessory: next });
      return { profile: updated };
    },
  }),

  toggleRoomItem: defineAction({
    description: "Đặt vào phòng hoặc cất đi một món trang trí đã mua.",
    request: z.object({ itemId: z.string().min(1).max(40) }),
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const profile = await ensureProfile(ctx);
      const owned = parseList(profile.ownedItems);
      if (!owned.includes(args.itemId)) return { profile: toProfile(profile) };
      const placed = parseList(profile.roomItems);
      const next = placed.includes(args.itemId)
        ? placed.filter((i) => i !== args.itemId)
        : [...placed, args.itemId];
      const updated = await patchProfile(ctx, { roomItems: JSON.stringify(next) });
      return { profile: updated };
    },
  }),

  deleteMistake: defineAction({
    description: "Xóa một câu hay nhầm khỏi danh sách ôn tập trong Góc bố mẹ.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.mistakes).where(eq(schema.mistakes.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  clearMistakes: defineAction({
    description: "Xóa toàn bộ danh sách câu hay nhầm.",
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.mistakes);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  resetProgress: defineAction({
    description:
      "Đặt lại toàn bộ tiến trình học, xu, vé, thú cưng và đồ đã mua (giữ tên, hình đại diện và cấp độ của bé). Dùng trong Góc bố mẹ.",
    request: z.object({}),
    response: z.object({ profile: profileSchema }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      await ensureProfile(ctx);
      await db.delete(schema.lessonProgress);
      await db.delete(schema.sessions);
      await db.delete(schema.mistakes);
      const profile = await patchProfile(ctx, {
        coins: 30,
        tickets: 2,
        lastCheckinDate: null,
        checkinDay: 0,
        streak: 0,
        petHunger: 70,
        petHappy: 70,
        petEnergy: 80,
        petAccessory: null,
        ownedItems: "[]",
        roomItems: "[]",
      });
      return { profile };
    },
  }),
} satisfies ActionsModule;
