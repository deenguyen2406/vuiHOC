import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Single-child profile + wallet + pet + room state (one row, id = 1).
export const profile = sqliteTable("profile", {
  id: integer("id").primaryKey(),
  name: text("name").notNull().default("Bé"),
  avatar: text("avatar").notNull().default("🦊"),
  level: text("level", { enum: ["mam", "choi", "lop1", "lop2"] })
    .notNull()
    .default("lop1"),
  onboarded: integer("onboarded").notNull().default(0),
  coins: integer("coins").notNull().default(30),
  tickets: integer("tickets").notNull().default(2),
  soundOn: integer("sound_on").notNull().default(1),
  // Daily check-in: local date string YYYY-MM-DD + position in the 7-day cycle.
  lastCheckinDate: text("last_checkin_date"),
  checkinDay: integer("checkin_day").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  // Pet
  petSpecies: text("pet_species").notNull().default("cat"),
  petName: text("pet_name").notNull().default("Miu"),
  petHunger: integer("pet_hunger").notNull().default(70),
  petHappy: integer("pet_happy").notNull().default(70),
  petEnergy: integer("pet_energy").notNull().default(80),
  petAccessory: text("pet_accessory"),
  // JSON arrays of owned shop item ids / placed room item ids.
  ownedItems: text("owned_items").notNull().default("[]"),
  roomItems: text("room_items").notNull().default("[]"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Best result per lesson.
export const lessonProgress = sqliteTable(
  "lesson_progress",
  {
    subjectId: text("subject_id").notNull(),
    lessonId: text("lesson_id").notNull(),
    stars: integer("stars").notNull().default(0),
    bestCorrect: integer("best_correct").notNull().default(0),
    bestTotal: integer("best_total").notNull().default(0),
    plays: integer("plays").notNull().default(0),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [primaryKey({ columns: [t.subjectId, t.lessonId] })],
);

// One row per finished lesson, for the parent report.
export const sessions = sqliteTable("sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  subjectId: text("subject_id").notNull(),
  lessonId: text("lesson_id").notNull(),
  lessonTitle: text("lesson_title").notNull().default(""),
  correct: integer("correct").notNull(),
  total: integer("total").notNull(),
  stars: integer("stars").notNull(),
  coinsEarned: integer("coins_earned").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Questions the child got wrong, for "hay nhầm" review in the parent corner.
export const mistakes = sqliteTable("mistakes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  subjectId: text("subject_id").notNull(),
  lessonId: text("lesson_id").notNull(),
  question: text("question").notNull(),
  correctAnswer: text("correct_answer").notNull(),
  chosenAnswer: text("chosen_answer").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
