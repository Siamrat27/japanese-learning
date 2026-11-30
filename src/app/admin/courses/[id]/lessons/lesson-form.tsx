"use client";
import { useActionState, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Lightbulb, Plus, Sparkles, Trash2, X } from "lucide-react";
import { saveLesson } from "@/lib/actions/admin";
import {
  ACTIVITY_GUIDE,
  ACTIVITY_TYPES,
  KIND_META,
  PART_PRESETS,
  toSections,
  type ActivityType,
  type ExamQuestion,
  type FinalExamContent,
  type Lesson,
  type Section,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Mode = "part" | "exam";

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const example = (t: ActivityType) => clone(ACTIVITY_GUIDE[t].example as Section);
const emptySection = (t: ActivityType): Section => {
  switch (t) {
    case "flashcards":
      return { type: t, cards: [{ front: "", reading: "", back: "", example: "" }] };
    case "multiple_choice":
      return { type: t, questions: [{ prompt: "", choices: ["", "", ""], answer: "" }] };
    case "typing":
      return { type: t, questions: [{ prompt: "", answer: "", accept: [], hint: "" }] };
    case "matching":
      return { type: t, pairs: [{ left: "", right: "" }, { left: "", right: "" }, { left: "", right: "" }] };
    case "fill_blank":
      return { type: t, questions: [{ sentence: "", answer: "", choices: [], translation: "" }] };
  }
};

/* =====================================================================
   Validation — คืนรายการปัญหาที่ต้องแก้ก่อนบันทึก
   ===================================================================== */
function validate(mode: Mode, title: string, sections: Section[], exam: ExamQuestion[]): string[] {
  const e: string[] = [];
  if (!title.trim()) e.push("ใส่ชื่อบทเรียน");
  const blank = (s?: string) => !s || !s.trim();
  const checkMc = (where: string, choices: string[] = [], answer = "") => {
    const filled = choices.filter((c) => c.trim());
    if (filled.length < 2) e.push(`${where}: ต้องมีตัวเลือกอย่างน้อย 2 ตัว`);
    if (blank(answer) || !filled.includes(answer)) e.push(`${where}: เลือกคำตอบที่ถูก`);
  };

  if (mode === "exam") {
    if (exam.length === 0) e.push("เพิ่มข้อสอบอย่างน้อย 1 ข้อ");
    exam.forEach((q, i) => {
      const w = `ข้อสอบข้อ ${i + 1}`;
      if (blank(q.prompt)) e.push(`${w}: ใส่โจทย์`);
      if (q.type === "mc") checkMc(w, q.choices, q.answer);
      else if (blank(q.answer)) e.push(`${w}: ใส่คำตอบ`);
    });
    return e;
  }

  if (sections.length === 0) e.push("เพิ่มกิจกรรมอย่างน้อย 1 อย่าง");
  sections.forEach((s, si) => {
    const g = `กิจกรรมที่ ${si + 1} (${KIND_META[s.type].label})`;
    switch (s.type) {
      case "flashcards":
        if (!s.cards.length) e.push(`${g}: เพิ่มการ์ดอย่างน้อย 1 ใบ`);
        s.cards.forEach((c, i) => (blank(c.front) || blank(c.back)) && e.push(`${g} ใบที่ ${i + 1}: ใส่หน้าและหลังการ์ด`));
        break;
      case "multiple_choice":
        if (!s.questions.length) e.push(`${g}: เพิ่มโจทย์อย่างน้อย 1 ข้อ`);
        s.questions.forEach((q, i) => {
          if (blank(q.prompt)) e.push(`${g} ข้อ ${i + 1}: ใส่โจทย์`);
          checkMc(`${g} ข้อ ${i + 1}`, q.choices, q.answer);
        });
        break;
      case "typing":
        if (!s.questions.length) e.push(`${g}: เพิ่มโจทย์อย่างน้อย 1 ข้อ`);
        s.questions.forEach((q, i) => (blank(q.prompt) || blank(q.answer)) && e.push(`${g} ข้อ ${i + 1}: ใส่โจทย์และคำตอบ`));
        break;
      case "matching":
        if (s.pairs.length < 2) e.push(`${g}: ต้องมีอย่างน้อย 2 คู่`);
        s.pairs.forEach((p, i) => (blank(p.left) || blank(p.right)) && e.push(`${g} คู่ที่ ${i + 1}: ใส่ทั้งซ้ายและขวา`));
        break;
      case "fill_blank":
        if (!s.questions.length) e.push(`${g}: เพิ่มโจทย์อย่างน้อย 1 ข้อ`);
        s.questions.forEach((q, i) => {
          const w = `${g} ข้อ ${i + 1}`;
          if (!q.sentence.includes("___")) e.push(`${w}: ประโยคต้องมี ___ ตรงช่องว่าง`);
          if (blank(q.answer)) e.push(`${w}: ใส่คำตอบ`);
          const ch = (q.choices ?? []).map((c) => c.trim()).filter(Boolean);
          if (ch.length && !ch.includes(q.answer.trim())) e.push(`${w}: คำตอบต้องอยู่ในตัวเลือก`);
        });
        break;
    }
  });
  return e;
}

/** ตัดช่องว่าง/ค่าว่างก่อนบันทึก */
function serialize(mode: Mode, sections: Section[], exam: ExamQuestion[]) {
  const t = (s?: string) => (s ?? "").trim();
  const list = (a?: string[]) => (a ?? []).map((x) => x.trim()).filter(Boolean);
  if (mode === "exam")
    return {
      questions: exam.map((q) =>
        q.type === "mc"
          ? { type: "mc", prompt: t(q.prompt), choices: list(q.choices), answer: t(q.answer) }
          : { type: "typing", prompt: t(q.prompt), answer: t(q.answer), accept: list(q.accept) },
      ),
    };
  return {
    sections: sections.map((s) => {
      switch (s.type) {
        case "flashcards":
          return { type: s.type, cards: s.cards.map((c) => ({ front: t(c.front), reading: t(c.reading), back: t(c.back), example: t(c.example) })) };
        case "multiple_choice":
          return { type: s.type, questions: s.questions.map((q) => ({ prompt: t(q.prompt), choices: list(q.choices), answer: t(q.answer) })) };
        case "typing":
          return { type: s.type, questions: s.questions.map((q) => ({ prompt: t(q.prompt), answer: t(q.answer), accept: list(q.accept), hint: t(q.hint) })) };
        case "matching":
          return { type: s.type, pairs: s.pairs.map((p) => ({ left: t(p.left), right: t(p.right) })) };
        case "fill_blank":
          return {
            type: s.type,
            questions: s.questions.map((q) => ({ sentence: q.sentence.trim(), answer: t(q.answer), choices: list(q.choices), translation: t(q.translation) })),
          };
      }
    }),
  };
}

/* =====================================================================
   Main form
   ===================================================================== */
export function LessonForm({ courseId, lesson, nextPosition }: { courseId: string; lesson?: Lesson; nextPosition: number }) {
  const [state, action, pending] = useActionState(saveLesson, undefined);
  const [mode, setMode] = useState<Mode>(lesson?.kind === "final_exam" ? "exam" : "part");
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [sections, setSections] = useState<Section[]>(() => (lesson ? clone(toSections(lesson.kind, lesson.content)) : []));
  const [exam, setExam] = useState<ExamQuestion[]>(() =>
    lesson?.kind === "final_exam" ? clone((lesson.content as FinalExamContent).questions ?? []) : [],
  );
  const [showErrors, setShowErrors] = useState(false);
  const isNew = !lesson;
  const started = mode === "exam" ? exam.length > 0 : sections.length > 0;

  const errors = useMemo(() => validate(mode, title, sections, exam), [mode, title, sections, exam]);
  const content = useMemo(() => JSON.stringify(serialize(mode, sections, exam)), [mode, sections, exam]);

  const setSection = (i: number, s: Section) => setSections((all) => all.map((x, k) => (k === i ? s : x)));
  const move = (i: number, d: -1 | 1) =>
    setSections((all) => {
      const a = [...all];
      const j = i + d;
      if (j < 0 || j >= a.length) return a;
      [a[i], a[j]] = [a[j], a[i]];
      return a;
    });

  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (errors.length) {
          e.preventDefault();
          setShowErrors(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }}
      className="space-y-5"
    >
      {lesson && <input type="hidden" name="id" value={lesson.id} />}
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="kind" value={mode === "exam" ? "final_exam" : "mixed"} />
      <input type="hidden" name="content" value={content} />

      {showErrors && errors.length > 0 && (
        <div className="card anim-pop border-bad/40 bg-bad/10 p-4 text-sm text-bad">
          <div className="mb-1 font-semibold">ยังบันทึกไม่ได้ กรุณาแก้ {errors.length} จุด:</div>
          <ul className="list-disc space-y-0.5 pl-5">
            {errors.slice(0, 8).map((e) => (
              <li key={e}>{e}</li>
            ))}
            {errors.length > 8 && <li>และอีก {errors.length - 8} จุด</li>}
          </ul>
        </div>
      )}

      {/* ---------- ข้อมูลบทเรียน ---------- */}
      <div className="card grid gap-4 p-5 sm:grid-cols-[1fr_110px_110px]">
        <div>
          <label className="label">ชื่อบทเรียน *</label>
          <input className="input" name="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="เช่น Part 1: สระ あ い う え お" />
        </div>
        <div>
          <label className="label">XP</label>
          <input className="input" name="xp" type="number" min={0} defaultValue={lesson?.xp ?? (mode === "exam" ? 50 : 15)} />
        </div>
        <div>
          <label className="label">ลำดับ</label>
          <input className="input" name="position" type="number" min={0} defaultValue={lesson?.position ?? nextPosition} />
        </div>
        <div className="sm:col-span-3">
          <label className="label">ประเภท</label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: "part", label: "📚 บทเรียน (กิจกรรมหลายอย่าง)" },
                { id: "exam", label: "🏆 Final Exam" },
              ] as const
            ).map((m) => (
              <button
                type="button"
                key={m.id}
                disabled={!isNew && m.id !== mode}
                onClick={() => setMode(m.id)}
                className={cn(
                  "rounded-xl border p-3 text-sm font-medium transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
                  mode === m.id ? "border-primary bg-primary-soft text-primary" : "border-border hover:bg-bg-2",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ---------- เริ่มต้นด้วย preset ---------- */}
      {mode === "part" && !started && (
        <div className="card p-5">
          <div className="mb-1 flex items-center gap-2 font-semibold">
            <Sparkles className="h-4 w-4 text-primary" /> เริ่มจากชุดสำเร็จรูป
          </div>
          <p className="mb-4 text-sm text-muted">เลือกชุดกิจกรรม ระบบจะใส่ตัวอย่างให้ แล้วแก้เป็นเนื้อหาของคุณได้เลย หรือเพิ่มกิจกรรมเองทีละอย่างด้านล่าง</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {PART_PRESETS.map((p) => (
              <button
                type="button"
                key={p.label}
                onClick={() => setSections(p.activities.map(example))}
                className="flex items-center justify-between rounded-xl border border-border p-3 text-left text-sm transition hover:border-primary hover:bg-primary-soft cursor-pointer"
              >
                <span className="font-medium">{p.label}</span>
                <span>{p.activities.map((a) => KIND_META[a].emoji).join(" ")}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ---------- กิจกรรม ---------- */}
      {mode === "part" && (
        <>
          {sections.map((s, i) => (
            <SectionCard
              key={i}
              index={i}
              total={sections.length}
              section={s}
              onChange={(n) => setSection(i, n)}
              onMove={(d) => move(i, d)}
              onRemove={() => confirm("ลบกิจกรรมนี้?") && setSections((a) => a.filter((_, k) => k !== i))}
            />
          ))}
          <div className="card border-dashed p-4">
            <div className="mb-2 text-sm font-medium">+ เพิ่มกิจกรรม</div>
            <div className="flex flex-wrap gap-2">
              {ACTIVITY_TYPES.map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setSections((a) => [...a, emptySection(t)])}
                  className="btn-ghost btn-sm"
                >
                  {KIND_META[t].emoji} {KIND_META[t].label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {mode === "exam" && <ExamEditor questions={exam} onChange={setExam} />}

      {/* ---------- save ---------- */}
      <div className="sticky bottom-4 z-10 flex items-center gap-3 rounded-2xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur">
        <button className="btn-primary" disabled={pending}>
          {pending ? "กำลังบันทึก..." : lesson ? "บันทึกบทเรียน" : "เพิ่มบทเรียน"}
        </button>
        <span className="text-xs text-muted">
          {mode === "part"
            ? `${sections.length} กิจกรรม · ${sections.reduce((n, s) => n + itemCount(s), 0)} ข้อ/ใบ`
            : `${exam.length} ข้อ`}
        </span>
        {state?.error && <span className="text-sm text-bad">{state.error}</span>}
        {showErrors && errors.length > 0 && <span className="ml-auto text-xs text-bad">ยังมี {errors.length} จุดที่ต้องแก้</span>}
      </div>
    </form>
  );
}

const itemCount = (s: Section) =>
  s.type === "flashcards" ? s.cards.length : s.type === "matching" ? s.pairs.length : s.questions.length;

/* =====================================================================
   Section card
   ===================================================================== */
function SectionCard({
  index,
  total,
  section,
  onChange,
  onMove,
  onRemove,
}: {
  index: number;
  total: number;
  section: Section;
  onChange: (s: Section) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
}) {
  const [showGuide, setShowGuide] = useState(false);
  const meta = KIND_META[section.type];
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border bg-bg-2/60 px-4 py-2.5">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary text-xs font-bold text-primary-fg">{index + 1}</span>
        <span className="font-semibold">
          {meta.emoji} {meta.label}
        </span>
        <span className="text-xs text-muted">· {itemCount(section)} รายการ</span>
        <div className="ml-auto flex gap-1">
          <button type="button" onClick={() => setShowGuide((v) => !v)} className="btn-ghost btn-sm" title="คำแนะนำ">
            <Lightbulb className="h-3.5 w-3.5" />
          </button>
          <button type="button" disabled={index === 0} onClick={() => onMove(-1)} className="btn-ghost btn-sm" aria-label="เลื่อนขึ้น">
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button type="button" disabled={index === total - 1} onClick={() => onMove(1)} className="btn-ghost btn-sm" aria-label="เลื่อนลง">
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={onRemove} className="btn-ghost btn-sm text-bad" aria-label="ลบกิจกรรม">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      {showGuide && (
        <div className="anim-pop flex flex-wrap items-start justify-between gap-2 border-b border-border bg-primary-soft/60 px-4 py-3 text-sm">
          <p className="max-w-2xl">💡 {ACTIVITY_GUIDE[section.type].guide}</p>
          <button
            type="button"
            className="btn-soft btn-sm"
            onClick={() => confirm("แทนที่เนื้อหาในกิจกรรมนี้ด้วยตัวอย่าง?") && onChange(example(section.type))}
          >
            ใช้ตัวอย่าง
          </button>
        </div>
      )}
      <div className="p-4">
        <SectionBody section={section} onChange={onChange} />
      </div>
    </div>
  );
}

/* =====================================================================
   Editors per activity
   ===================================================================== */
function SectionBody({ section: s, onChange }: { section: Section; onChange: (s: Section) => void }) {
  switch (s.type) {
    case "flashcards":
      return (
        <Rows
          items={s.cards}
          addLabel="เพิ่มการ์ด"
          onChange={(cards) => onChange({ ...s, cards })}
          blank={() => ({ front: "", reading: "", back: "", example: "" })}
          render={(c, set) => (
            <div className="grid gap-2 sm:grid-cols-4">
              <Field label="หน้าการ์ด (ญี่ปุ่น) *" value={c.front} onChange={(v) => set({ ...c, front: v })} jp />
              <Field label="คำอ่าน" value={c.reading ?? ""} onChange={(v) => set({ ...c, reading: v })} placeholder="romaji" />
              <Field label="หลังการ์ด (คำแปล) *" value={c.back} onChange={(v) => set({ ...c, back: v })} />
              <Field label="ประโยคตัวอย่าง" value={c.example ?? ""} onChange={(v) => set({ ...c, example: v })} jp />
            </div>
          )}
        />
      );
    case "multiple_choice":
      return (
        <Rows
          items={s.questions}
          addLabel="เพิ่มโจทย์"
          onChange={(questions) => onChange({ ...s, questions })}
          blank={() => ({ prompt: "", choices: ["", "", ""], answer: "" })}
          render={(q, set) => (
            <div className="space-y-2">
              <Field label="โจทย์ *" value={q.prompt} onChange={(v) => set({ ...q, prompt: v })} jp />
              <ChoicesEditor choices={q.choices} answer={q.answer} onChange={(choices, answer) => set({ ...q, choices, answer })} />
            </div>
          )}
        />
      );
    case "typing":
      return (
        <Rows
          items={s.questions}
          addLabel="เพิ่มโจทย์"
          onChange={(questions) => onChange({ ...s, questions })}
          blank={() => ({ prompt: "", answer: "", accept: [], hint: "" })}
          render={(q, set) => (
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="โจทย์ *" value={q.prompt} onChange={(v) => set({ ...q, prompt: v })} jp />
              <Field label="คำตอบ *" value={q.answer} onChange={(v) => set({ ...q, answer: v })} />
              <Field
                label="คำตอบอื่นที่ยอมรับ (คั่นด้วย ,)"
                value={(q.accept ?? []).join(",")}
                onChange={(v) => set({ ...q, accept: v ? v.split(",") : [] })}
                placeholder="เช่น arigato, arigatō"
              />
              <Field label="คำใบ้" value={q.hint ?? ""} onChange={(v) => set({ ...q, hint: v })} />
            </div>
          )}
        />
      );
    case "matching":
      return (
        <Rows
          items={s.pairs}
          addLabel="เพิ่มคู่"
          onChange={(pairs) => onChange({ ...s, pairs })}
          blank={() => ({ left: "", right: "" })}
          render={(p, set) => (
            <div className="grid grid-cols-2 gap-2">
              <Field label="ซ้าย *" value={p.left} onChange={(v) => set({ ...p, left: v })} jp />
              <Field label="ขวา (คู่ที่ถูก) *" value={p.right} onChange={(v) => set({ ...p, right: v })} />
            </div>
          )}
        />
      );
    case "fill_blank":
      return (
        <Rows
          items={s.questions}
          addLabel="เพิ่มโจทย์"
          onChange={(questions) => onChange({ ...s, questions })}
          blank={() => ({ sentence: "", answer: "", choices: [], translation: "" })}
          render={(q, set) => (
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="ประโยค (ใช้ ___ แทนช่องว่าง) *" value={q.sentence} onChange={(v) => set({ ...q, sentence: v })} jp placeholder="わたしは ___ です。" />
              </div>
              <Field label="คำตอบ *" value={q.answer} onChange={(v) => set({ ...q, answer: v })} jp />
              <Field
                label="ตัวเลือก (คั่นด้วย , · เว้นว่าง = ให้พิมพ์ตอบ)"
                value={(q.choices ?? []).join(",")}
                onChange={(v) => set({ ...q, choices: v ? v.split(",") : [] })}
                jp
              />
              <div className="sm:col-span-2">
                <Field label="คำแปล" value={q.translation ?? ""} onChange={(v) => set({ ...q, translation: v })} />
              </div>
            </div>
          )}
        />
      );
  }
}

function ExamEditor({ questions, onChange }: { questions: ExamQuestion[]; onChange: (q: ExamQuestion[]) => void }) {
  const [showGuide, setShowGuide] = useState(questions.length === 0);
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border bg-bg-2/60 px-4 py-2.5">
        <span className="font-semibold">🏆 ข้อสอบ Final Exam</span>
        <span className="text-xs text-muted">· {questions.length} ข้อ</span>
        <button type="button" onClick={() => setShowGuide((v) => !v)} className="btn-ghost btn-sm ml-auto" title="คำแนะนำ">
          <Lightbulb className="h-3.5 w-3.5" />
        </button>
      </div>
      {showGuide && (
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border bg-primary-soft/60 px-4 py-3 text-sm">
          <p className="max-w-2xl">💡 {ACTIVITY_GUIDE.final_exam.guide}</p>
          <button
            type="button"
            className="btn-soft btn-sm"
            onClick={() =>
              (questions.length === 0 || confirm("แทนที่ข้อสอบทั้งหมดด้วยตัวอย่าง?")) &&
              onChange(clone((ACTIVITY_GUIDE.final_exam.example as FinalExamContent).questions))
            }
          >
            ใช้ตัวอย่าง
          </button>
        </div>
      )}
      <div className="p-4">
        <Rows
          items={questions}
          addLabel="เพิ่มข้อสอบ"
          onChange={onChange}
          blank={(): ExamQuestion => ({ type: "mc", prompt: "", choices: ["", "", ""], answer: "" })}
          render={(q, set) => (
            <div className="space-y-2">
              <div className="flex gap-2">
                {(["mc", "typing"] as const).map((t) => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => set(t === "mc" ? { type: "mc", prompt: q.prompt, choices: ["", "", ""], answer: "" } : { type: "typing", prompt: q.prompt, answer: "", accept: [] })}
                    className={cn("btn-sm rounded-lg border px-3 py-1 text-xs cursor-pointer", q.type === t ? "border-primary bg-primary-soft text-primary" : "border-border")}
                  >
                    {t === "mc" ? "🔘 เลือกตอบ" : "⌨️ พิมพ์ตอบ"}
                  </button>
                ))}
              </div>
              <Field label="โจทย์ *" value={q.prompt} onChange={(v) => set({ ...q, prompt: v })} jp />
              {q.type === "mc" ? (
                <ChoicesEditor choices={q.choices ?? []} answer={q.answer ?? ""} onChange={(choices, answer) => set({ ...q, choices, answer })} />
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="คำตอบ *" value={q.answer ?? ""} onChange={(v) => set({ ...q, answer: v })} />
                  <Field
                    label="คำตอบอื่นที่ยอมรับ (คั่นด้วย ,)"
                    value={(q.accept ?? []).join(",")}
                    onChange={(v) => set({ ...q, accept: v ? v.split(",") : [] })}
                  />
                </div>
              )}
            </div>
          )}
        />
      </div>
    </div>
  );
}

/* =====================================================================
   Building blocks
   ===================================================================== */
function Rows<T>({
  items,
  onChange,
  render,
  blank,
  addLabel,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  render: (item: T, set: (v: T) => void) => React.ReactNode;
  blank: () => T;
  addLabel: string;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="space-y-2">
      {items.length > 3 && (
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 text-xs text-muted cursor-pointer">
          <ChevronDown className={cn("h-3.5 w-3.5 transition", !open && "-rotate-90")} /> {open ? "ย่อ" : `แสดงทั้งหมด ${items.length} รายการ`}
        </button>
      )}
      {open &&
        items.map((item, i) => (
          <div key={i} className="flex gap-2 rounded-xl border border-border bg-bg/40 p-3">
            <span className="mt-7 w-5 shrink-0 text-center text-xs font-bold text-muted">{i + 1}</span>
            <div className="min-w-0 flex-1">{render(item, (v) => onChange(items.map((x, k) => (k === i ? v : x))))}</div>
            <button
              type="button"
              onClick={() => onChange(items.filter((_, k) => k !== i))}
              className="mt-6 h-8 shrink-0 rounded-lg px-2 text-muted hover:bg-bad/10 hover:text-bad cursor-pointer"
              aria-label="ลบ"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      <button type="button" onClick={() => onChange([...items, blank()])} className="btn-ghost btn-sm">
        <Plus className="h-3.5 w-3.5" /> {addLabel}
      </button>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  jp,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  jp?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      <input className={cn("input !py-2", jp && "jp")} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** ตัวเลือก + เลือกคำตอบที่ถูกด้วย radio */
function ChoicesEditor({ choices, answer, onChange }: { choices: string[]; answer: string; onChange: (choices: string[], answer: string) => void }) {
  return (
    <div>
      <span className="mb-1 block text-xs font-medium text-muted">ตัวเลือก · กดวงกลมหน้าตัวที่ถูก *</span>
      <div className="grid gap-2 sm:grid-cols-2">
        {choices.map((c, i) => {
          const correct = !!answer && c === answer;
          return (
            <div key={i} className={cn("flex items-center gap-2 rounded-xl border px-2", correct ? "border-good bg-good/10" : "border-border")}>
              <button
                type="button"
                onClick={() => onChange(choices, c)}
                className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 cursor-pointer", correct ? "border-good bg-good" : "border-muted")}
                aria-label="ตั้งเป็นคำตอบที่ถูก"
              >
                {correct && <span className="h-2 w-2 rounded-full bg-white" />}
              </button>
              <input
                className="jp w-full bg-transparent py-2 text-sm outline-none"
                value={c}
                placeholder={`ตัวเลือก ${i + 1}`}
                onChange={(e) => {
                  const next = choices.map((x, k) => (k === i ? e.target.value : x));
                  onChange(next, correct ? e.target.value : answer);
                }}
              />
              {choices.length > 2 && (
                <button
                  type="button"
                  onClick={() => onChange(choices.filter((_, k) => k !== i), correct ? "" : answer)}
                  className="text-muted hover:text-bad cursor-pointer"
                  aria-label="ลบตัวเลือก"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {choices.length < 6 && (
        <button type="button" onClick={() => onChange([...choices, ""], answer)} className="mt-2 text-xs font-semibold text-primary cursor-pointer">
          + เพิ่มตัวเลือก
        </button>
      )}
    </div>
  );
}
