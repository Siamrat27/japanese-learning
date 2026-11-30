export type Role = "admin" | "user";
export type CourseLevel = "beginner" | "n5" | "n4" | "n3" | "n2" | "n1";
export type LessonKind =
  | "flashcards"
  | "multiple_choice"
  | "typing"
  | "matching"
  | "fill_blank"
  | "final_exam";

export type ThemeAccent = "sakura" | "matcha" | "ocean" | "sunset" | "indigo" | "mono";
export type ThemeMode = "light" | "dark" | "system";
export interface ThemePref {
  accent: ThemeAccent;
  mode: ThemeMode;
}

export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  role: Role;
  is_active: boolean;
  theme: ThemePref;
  created_at: string;
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  level: CourseLevel;
  emoji: string | null;
  cover_url: string | null;
  tags: string[];
  price: number;
  currency: string;
  pass_score: number;
  is_published: boolean;
  created_at: string;
}

export interface OutlineItem {
  id: string;
  position: number;
  title: string;
  kind: LessonKind;
  xp: number;
}

/* ---------- lesson content shapes (lessons.content jsonb) ---------- */
export interface FlashcardsContent {
  cards: { front: string; reading?: string; back: string; example?: string }[];
}
export interface MultipleChoiceContent {
  questions: { prompt: string; choices: string[]; answer: string }[];
}
export interface TypingContent {
  questions: { prompt: string; answer: string; accept?: string[]; hint?: string }[];
}
export interface MatchingContent {
  pairs: { left: string; right: string }[];
}
export interface FillBlankContent {
  questions: { sentence: string; answer: string; choices?: string[]; translation?: string }[];
}
export interface ExamQuestion {
  type: "mc" | "typing";
  prompt: string;
  choices?: string[];
  answer?: string; // stripped before sending to the client
  accept?: string[];
}
export interface FinalExamContent {
  questions: ExamQuestion[];
}

export interface Lesson {
  id: string;
  course_id: string;
  position: number;
  title: string;
  kind: LessonKind;
  xp: number;
  content: unknown;
}

export const LEVEL_LABEL: Record<CourseLevel, string> = {
  beginner: "Beginner",
  n5: "JLPT N5",
  n4: "JLPT N4",
  n3: "JLPT N3",
  n2: "JLPT N2",
  n1: "JLPT N1",
};

export const KIND_META: Record<LessonKind, { label: string; emoji: string }> = {
  flashcards: { label: "การ์ดคำศัพท์", emoji: "🃏" },
  multiple_choice: { label: "เลือกตอบ", emoji: "🔘" },
  typing: { label: "พิมพ์ตอบ", emoji: "⌨️" },
  matching: { label: "จับคู่", emoji: "🧩" },
  fill_blank: { label: "เติมคำ", emoji: "✍️" },
  final_exam: { label: "Final Exam", emoji: "🏆" },
};

/** Example content for the admin lesson editor. */
export const KIND_TEMPLATE: Record<LessonKind, unknown> = {
  flashcards: { cards: [{ front: "ねこ", reading: "neko", back: "แมว", example: "ねこが すきです。" }] },
  multiple_choice: { questions: [{ prompt: "ねこ แปลว่า?", choices: ["แมว", "หมา", "นก"], answer: "แมว" }] },
  typing: { questions: [{ prompt: "いぬ", answer: "inu", accept: [], hint: "หมา" }] },
  matching: { pairs: [{ left: "ねこ", right: "แมว" }, { left: "いぬ", right: "หมา" }] },
  fill_blank: {
    questions: [{ sentence: "わたしは ___ です。", answer: "がくせい", choices: ["がくせい", "ねこ"], translation: "ฉันเป็นนักเรียน" }],
  },
  final_exam: {
    questions: [
      { type: "mc", prompt: "ねこ แปลว่า?", choices: ["แมว", "หมา"], answer: "แมว" },
      { type: "typing", prompt: "พิมพ์ romaji ของ いぬ", answer: "inu", accept: [] },
    ],
  },
};
