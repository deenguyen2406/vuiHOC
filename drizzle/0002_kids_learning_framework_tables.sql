DROP TABLE IF EXISTS entries;
--> statement-breakpoint
DROP TABLE IF EXISTS entry_details;
--> statement-breakpoint
CREATE TABLE profile (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'Bé',
  avatar TEXT NOT NULL DEFAULT '🦊',
  level TEXT NOT NULL DEFAULT 'lop1',
  onboarded INTEGER NOT NULL DEFAULT 0,
  coins INTEGER NOT NULL DEFAULT 30,
  tickets INTEGER NOT NULL DEFAULT 2,
  sound_on INTEGER NOT NULL DEFAULT 1,
  last_checkin_date TEXT,
  checkin_day INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  pet_species TEXT NOT NULL DEFAULT 'cat',
  pet_name TEXT NOT NULL DEFAULT 'Miu',
  pet_hunger INTEGER NOT NULL DEFAULT 70,
  pet_happy INTEGER NOT NULL DEFAULT 70,
  pet_energy INTEGER NOT NULL DEFAULT 80,
  pet_accessory TEXT,
  owned_items TEXT NOT NULL DEFAULT '[]',
  room_items TEXT NOT NULL DEFAULT '[]',
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE lesson_progress (
  subject_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  stars INTEGER NOT NULL DEFAULT 0,
  best_correct INTEGER NOT NULL DEFAULT 0,
  best_total INTEGER NOT NULL DEFAULT 0,
  plays INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (subject_id, lesson_id)
);
--> statement-breakpoint
CREATE TABLE sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  lesson_title TEXT NOT NULL DEFAULT '',
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL,
  stars INTEGER NOT NULL,
  coins_earned INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE mistakes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  question TEXT NOT NULL,
  correct_answer TEXT NOT NULL,
  chosen_answer TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
