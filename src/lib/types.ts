export type Role = "admin" | "user";
export type CourseLevel = "beginner" | "n5" | "n4" | "n3" | "n2" | "n1";
export type LessonKind =
  | "flashcards"
  | "multiple_choice"
  | "typing"
  | "matching"
  | "fill_blank"
  | "final_exam"
  | "mixed"; // 1 part = หลายกิจกรรม (content.sections)

/** กิจกรรมที่ใส่ใน part ได้ */
export type ActivityType = "flashcards" | "multiple_choice" | "typing" | "matching" | "fill_blank";
export const ACTIVITY_TYPES: ActivityType[] = ["flashcards", "multiple_choice", "typing", "matching", "fill_blank"];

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
  xp: number;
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
  activities: string[]; // ชนิดกิจกรรมใน part (จาก course_outline_v2)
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

export type Section =
  | ({ type: "flashcards" } & FlashcardsContent)
  | ({ type: "multiple_choice" } & MultipleChoiceContent)
  | ({ type: "typing" } & TypingContent)
  | ({ type: "matching" } & MatchingContent)
  | ({ type: "fill_blank" } & FillBlankContent);

export interface MixedContent {
  sections: Section[];
}

/** ข้อความสรุปกิจกรรมใน part เช่น "🃏 การ์ดคำศัพท์ · 🔘 เลือกตอบ" */
export function activitiesLabel(kind: LessonKind, activities: string[]): string {
  if (kind === "final_exam") return "🏆 Final Exam";
  const list = activities.length ? activities : [kind];
  return list
    .map((a) => KIND_META[a as LessonKind])
    .filter(Boolean)
    .map((m) => `${m.emoji} ${m.label}`)
    .join(" · ");
}

/** แปลงบทเรียนแบบเก่า (1 ชนิด) ให้อยู่ในรูป sections เดียวกัน */
export function toSections(kind: LessonKind, content: unknown): Section[] {
  if (kind === "mixed") return ((content as MixedContent)?.sections ?? []) as Section[];
  if (kind === "final_exam") return [];
  return [{ type: kind, ...(content as object) } as Section];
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
  flashcards: { label: "การ์ดท่องจำ", emoji: "🃏" },
  multiple_choice: { label: "เลือกตอบ", emoji: "🔘" },
  typing: { label: "พิมพ์ตอบ", emoji: "⌨️" },
  matching: { label: "จับคู่", emoji: "🧩" },
  fill_blank: { label: "เติมคำ", emoji: "✍️" },
  final_exam: { label: "Final Exam", emoji: "🏆" },
  mixed: { label: "บทเรียน", emoji: "📚" },
};

/* ------------------------------------------------------------------
   คำแนะนำ + ตัวอย่างสำหรับ admin editor
   ------------------------------------------------------------------ */
export const ACTIVITY_GUIDE: Record<ActivityType | "final_exam", { guide: string; example: Section | FinalExamContent }> = {
  flashcards: {
    guide: "การ์ดพลิกจำคำศัพท์ หน้าการ์ดคือคำภาษาญี่ปุ่น หลังการ์ดคือคำแปล ใส่คำอ่าน (romaji) และประโยคตัวอย่างได้ ผู้เรียนกดฟังเสียงได้ แนะนำ 5–10 ใบต่อชุด",
    example: {
      type: "flashcards",
      cards: [
        { front: "ねこ", reading: "neko", back: "แมว", example: "ねこが すきです。" },
        { front: "いぬ", reading: "inu", back: "หมา", example: "" },
        { front: "とり", reading: "tori", back: "นก", example: "" },
      ],
    },
  },
  multiple_choice: {
    guide: "โจทย์ 1 ข้อ มีตัวเลือก 2–4 ตัว แล้วเลือกคำตอบที่ถูก ระบบจะสลับลำดับข้อและตัวเลือกให้เอง",
    example: {
      type: "multiple_choice",
      questions: [
        { prompt: "ねこ แปลว่า?", choices: ["แมว", "หมา", "นก"], answer: "แมว" },
        { prompt: "ตัวไหนแปลว่า หมา?", choices: ["とり", "いぬ", "ねこ"], answer: "いぬ" },
      ],
    },
  },
  typing: {
    guide: "ผู้เรียนพิมพ์คำตอบเอง ไม่สนตัวพิมพ์เล็กใหญ่และช่องว่าง ใส่คำตอบอื่นที่ยอมรับได้ (คั่นด้วย ,) และคำใบ้ (ถ้าดูคำใบ้ได้คะแนนครึ่งเดียว)",
    example: {
      type: "typing",
      questions: [
        { prompt: "いぬ (พิมพ์ romaji)", answer: "inu", accept: [], hint: "หมา" },
        { prompt: "ありがとう (พิมพ์ romaji)", answer: "arigatou", accept: ["arigato"], hint: "" },
      ],
    },
  },
  matching: {
    guide: "จับคู่ซ้าย-ขวา เช่น คำญี่ปุ่นกับคำแปล ระบบจะสลับตำแหน่งให้เอง ควรมี 3–6 คู่",
    example: {
      type: "matching",
      pairs: [
        { left: "ねこ", right: "แมว" },
        { left: "いぬ", right: "หมา" },
        { left: "とり", right: "นก" },
      ],
    },
  },
  fill_blank: {
    guide: "ใส่ ___ (ขีดล่าง 3 ตัว) ตรงช่องว่างในประโยค ถ้าใส่ตัวเลือก ผู้เรียนจะกดเลือก ถ้าเว้นว่าง ผู้เรียนต้องพิมพ์เอง",
    example: {
      type: "fill_blank",
      questions: [
        { sentence: "わたしは ___ です。", answer: "がくせい", choices: ["がくせい", "ねこ", "いぬ"], translation: "ฉันเป็นนักเรียน" },
      ],
    },
  },
  final_exam: {
    guide: "ข้อสอบปลายคอร์ส ตรวจคะแนนที่ server (ผู้เรียนมองไม่เห็นเฉลย) ผสมข้อเลือกตอบและพิมพ์ตอบได้ ต้องได้ตามเกณฑ์ผ่านของคอร์สจึงจะจบคอร์ส",
    example: {
      questions: [
        { type: "mc", prompt: "ねこ แปลว่า?", choices: ["แมว", "หมา", "นก"], answer: "แมว" },
        { type: "typing", prompt: "พิมพ์ romaji ของ いぬ", answer: "inu", accept: [] },
      ],
    },
  },
};

/** ชุดกิจกรรมสำเร็จรูป ให้ admin กดสร้าง part ได้เร็ว */
export const PART_PRESETS: { label: string; activities: ActivityType[] }[] = [
  { label: "การ์ด + เลือกตอบ", activities: ["flashcards", "multiple_choice"] },
  { label: "การ์ด + เติมคำ", activities: ["flashcards", "fill_blank"] },
  { label: "การ์ด + จับคู่ + เลือกตอบ", activities: ["flashcards", "matching", "multiple_choice"] },
  { label: "การ์ด + พิมพ์ตอบ", activities: ["flashcards", "typing"] },
];
