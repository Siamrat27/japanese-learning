// สร้าง/อัปเดตคอร์สฮิรางานะ/คาตาคานะแบบครบทุกตัว
// ใช้: npm run seed:kana          (อ่านค่าจาก .env.local)
//      npm run seed:kana -- --dry (แสดงสรุปโดยไม่เขียน database)
// ถ้าจำนวน/ชนิด part เท่าเดิม จะอัปเดตเนื้อหาในที่เดิม (ผลการเรียนไม่หาย) · ใส่ --replace เพื่อบังคับสร้างใหม่
import { createClient } from "@supabase/supabase-js";
import { ALT, BASIC, HIRA_SPECIAL, KATA_SPECIAL, VOICED, YOON } from "./kana-data.mjs";

const DRY = process.argv.includes("--dry");
const REPLACE = process.argv.includes("--replace"); // บังคับลบแล้วสร้างใหม่

/* ---------- deterministic shuffle (ผลเหมือนเดิมทุกครั้งที่รัน) ---------- */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffle = (arr, r) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pick = (pool, n, r, exclude) => shuffle(pool.filter((x) => !exclude(x)), r).slice(0, n);
const uniqBy = (arr, key) => [...new Map(arr.map((x) => [key(x), x])).values()];
const accept = (ro) => ALT[ro] ?? [];
const isRare = (ex) => /ใช้น้อย|พบน้อย/.test(ex[2]);

/* ---------- แยก romaji ทีละตัวอักษร: あめ → a·me, がっこう → ga·k·ko·u, コーヒー → ko·o·hi·i ---------- */
const KMAP = new Map();
for (const row of [...BASIC, ...VOICED, ...YOON])
  for (const [ro, , h, k] of row.items) {
    if (!KMAP.has(h)) KMAP.set(h, ro);
    if (!KMAP.has(k)) KMAP.set(k, ro);
  }
const VOWEL_OF = (ro) => ro.slice(-1);
/** คืน romaji แบบแยกพยางค์ หรือ null ถ้ามีตัวที่แปลงไม่ได้ (ใช้ romaji เดิมแทน) */
function syllables(word) {
  const out = [];
  for (let i = 0; i < word.length; ) {
    const two = word.slice(i, i + 2);
    const c = word[i];
    if (two.length === 2 && KMAP.has(two)) {
      out.push(KMAP.get(two));
      i += 2;
    } else if (KMAP.has(c)) {
      out.push(KMAP.get(c));
      i += 1;
    } else if (c === "っ" || c === "ッ") {
      out.push("•gem"); // แทนด้วยพยัญชนะตัวถัดไป
      i += 1;
    } else if (c === "ー" && out.length) {
      out.push(VOWEL_OF(out[out.length - 1]));
      i += 1;
    } else return null;
  }
  for (let i = 0; i < out.length; i++)
    if (out[i] === "•gem") {
      const next = out[i + 1];
      if (!next) return null;
      out[i] = next.startsWith("ch") ? "t" : next[0];
    }
  return out.join("·");
}

/* ---------- part สำหรับแถวตัวอักษร ---------- */
function rowPart({ row, script, learned, learnedChars, r, xp, label }) {
  const items = row.items.map(([ro, , h, k, hw, kw]) => ({ ro, h, ch: script === "hira" ? h : k, ex: script === "hira" ? hw : kw }));
  items.forEach((it) => [...it.ch].forEach((c) => learnedChars.add(c)));
  learned.push(...items);
  const pool = uniqBy(learned, (x) => x.ch);

  const sections = [];

  // 1) การ์ด
  sections.push({
    type: "flashcards",
    cards: items.map((it) => ({
      front: it.ch,
      reading: "",
      back: it.ro,
      example: isRare(it.ex) ? it.ex[2] : `${it.ex[0]} (${syllables(it.ex[0]) ?? it.ex[1]}) = ${it.ex[2]}`,
    })),
  });

  // 2) จับคู่ ตัวอักษร ↔ romaji
  if (items.length >= 2) sections.push({ type: "matching", pairs: items.map((it) => ({ left: it.ch, right: it.ro })) });

  // 3) เลือกตอบ: ตัวอักษร → romaji และ romaji → ตัวอักษร
  const mc = [];
  for (const it of items) {
    const wrongRo = pick(pool, 3, r, (x) => x.ro === it.ro).map((x) => x.ro);
    mc.push({ prompt: `${it.ch} อ่านว่า?`, choices: shuffle([it.ro, ...wrongRo], r), answer: it.ro });
    const wrongCh = pick(pool, 3, r, (x) => x.ro === it.ro).map((x) => x.ch);
    mc.push({ prompt: `ตัวไหนอ่านว่า "${it.ro}"?`, choices: shuffle([it.ch, ...wrongCh], r), answer: it.ch });
  }
  sections.push({ type: "multiple_choice", questions: mc });

  // 4) พิมพ์ romaji (ตัวอักษร + คำศัพท์ที่ใช้เฉพาะตัวที่เรียนแล้ว)
  const typing = items.map((it) => ({
    prompt: it.ch,
    answer: it.ro,
    accept: accept(it.ro),
    hint: script === "kata" ? `ตรงกับฮิรางานะ ${it.h}` : `แถว ${items[0].ch}`,
  }));
  for (const it of items) {
    const [w, wr, mean] = it.ex;
    if (isRare(it.ex) || w === it.ch || w.includes(" ")) continue;
    if ([...w].every((c) => learnedChars.has(c))) typing.push({ prompt: `${w} (${mean})`, answer: wr, accept: [], hint: "" });
  }
  sections.push({ type: "typing", questions: typing });

  const chars = items.map((it) => it.ch).join(" ");
  const title = typeof label === "function" ? label(items[0].ch, chars) : `${label} · ${chars}`;
  return { title, kind: "mixed", xp, content: { sections } };
}

/** แปลงฮิรางานะในข้อความเป็นคาตาคานะ (ぁ–ゖ → ァ–ヶ) */
const toKata = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

/* ---------- part พิเศษ (คำศัพท์) ---------- */
function specialPart(sp, r, xp) {
  const words = sp.words.map(([w, ro, mean, note, alt = []]) => ({ w, ro, mean, note, alt }));
  return {
    title: sp.title,
    kind: "mixed",
    xp,
    content: {
      sections: [
        {
          type: "flashcards",
          cards: [
            { front: "💡", reading: "", back: sp.title, example: sp.note },
            ...words.map((x) => ({ front: x.w, reading: x.ro, back: x.mean, example: x.note })),
          ],
        },
        {
          type: "multiple_choice",
          questions: words.map((x) => ({
            prompt: `${x.w} อ่านว่า?`,
            choices: shuffle([x.ro, ...(sp.confuse[x.ro] ?? [])], r),
            answer: x.ro,
          })),
        },
        { type: "matching", pairs: shuffle(words, r).slice(0, 5).map((x) => ({ left: x.w, right: x.mean })) },
        { type: "typing", questions: words.map((x) => ({ prompt: `${x.w} (${x.mean})`, answer: x.ro, accept: x.alt, hint: x.note })) },
      ],
    },
  };
}

/* ---------- final exam ---------- */
function finalExam(all, specials, r) {
  const pool = uniqBy(all, (x) => x.ch);
  const chosen = shuffle(pool, r).slice(0, 16);
  const questions = chosen.map((it, i) =>
    i < 11
      ? { type: "mc", prompt: `${it.ch} อ่านว่า?`, choices: shuffle([it.ro, ...pick(pool, 3, r, (x) => x.ro === it.ro).map((x) => x.ro)], r), answer: it.ro }
      : { type: "typing", prompt: `พิมพ์ romaji ของ ${it.ch}`, answer: it.ro, accept: accept(it.ro) },
  );
  const words = shuffle(specials.flatMap((s) => s.words), r).slice(0, 4);
  for (const [w, ro, mean, , alt = []] of words) questions.push({ type: "typing", prompt: `พิมพ์ romaji ของ ${w} (${mean})`, answer: ro, accept: alt });
  return { title: "Final Exam", kind: "final_exam", xp: 100, content: { questions: shuffle(questions, r) } };
}

/* ---------- build course ---------- */
function buildCourse(script) {
  const r = rng(script === "hira" ? 2026 : 3036);
  const learned = [];
  const learnedChars = new Set();
  const parts = [];
  BASIC.forEach((row) => parts.push(rowPart({ row, script, learned, learnedChars, r, xp: 10, label: (first, chars) => `แถว ${first} · ${chars}` })));
  VOICED.forEach((row, i) =>
    parts.push(rowPart({ row, script, learned, learnedChars, r, xp: 10, label: i === VOICED.length - 1 ? "เสียงกึ่งขุ่น" : "เสียงขุ่น" })),
  );
  YOON.forEach((row) => parts.push(rowPart({ row, script, learned, learnedChars, r, xp: 15, label: "เสียงควบ" })));
  const specials = script === "hira" ? HIRA_SPECIAL : KATA_SPECIAL;
  specials.forEach((sp) => parts.push(specialPart(sp, r, 20)));
  parts.push(finalExam(learned, specials, r));
  return parts.map((p, i) => ({ ...p, position: i + 1 }));
}

const COURSES = [
  {
    slug: "hiragana-101",
    script: "hira",
    meta: {
      title: "ฮิรางานะ ครบทุกตัว",
      subtitle: "อ่านและจำฮิรางานะได้ครบทุกตัว ตั้งแต่ あ ถึง ん",
      description:
        "เรียนฮิรางานะครบทุกตัว แบ่งบทเรียนตามแถวตัวอักษร\n\n" +
        "• ตัวอักษรพื้นฐาน 46 ตัว (แถว あ ถึง わ を ん)\n" +
        "• เสียงขุ่น ゛ (が ざ だ ば) และเสียงกึ่งขุ่น ゜ (ぱ)\n" +
        "• เสียงควบ ゃ ゅ ょ ครบ 11 แถว\n" +
        "• っ ตัวเล็ก (เสียงกัก), สระเสียงยาว และ は へ を เมื่อเป็นคำช่วย\n\n" +
        "ทุกบทมีการ์ดพร้อมเสียงอ่าน เกมจับคู่ แบบฝึกเลือกตอบ และพิมพ์ romaji ปิดท้ายด้วย Final Exam",
      emoji: "🌸",
      level: "beginner",
      tags: ["hiragana", "alphabet", "ฮิรางานะ"],
      price: 0,
      pass_score: 80,
      is_published: true,
    },
  },
  {
    slug: "katakana-101",
    script: "kata",
    meta: {
      title: "คาตาคานะ ครบทุกตัว",
      subtitle: "อ่านและจำคาตาคานะได้ครบทุกตัว พร้อมตัวผสมสำหรับคำต่างประเทศ",
      description:
        "เรียนคาตาคานะครบทุกตัว ตัวอักษรที่ใช้เขียนคำยืมจากภาษาต่างประเทศ แบ่งบทเรียนตามแถวตัวอักษร\n\n" +
        "• ตัวอักษรพื้นฐาน 46 ตัว (แถว ア ถึง ワ ヲ ン)\n" +
        "• เสียงขุ่น ゛ (ガ ザ ダ バ) และเสียงกึ่งขุ่น ゜ (パ)\n" +
        "• เสียงควบ ャ ュ ョ ครบ 11 แถว\n" +
        "• ー เสียงยาว, ッ ตัวเล็ก และตัวผสมสำหรับคำต่างประเทศ เช่น ファ ティ ウェ ヴァ\n\n" +
        "ฝึกกับคำศัพท์ที่ใช้จริง เช่น コーヒー ケーキ テレビ ปิดท้ายด้วย Final Exam",
      emoji: "🗻",
      level: "beginner",
      tags: ["katakana", "alphabet", "คาตาคานะ"],
      price: 0,
      pass_score: 80,
      is_published: true,
    },
  },
];

/* ---------- run ---------- */
const built = COURSES.map((c) => ({ ...c, parts: buildCourse(c.script) }));
for (const c of built) {
  const acts = c.parts.reduce((n, p) => n + (p.content.sections?.length ?? 1), 0);
  const items = c.parts.reduce(
    (n, p) => n + (p.content.sections ?? [p.content]).reduce((m, s) => m + (s.cards ?? s.pairs ?? s.questions ?? []).length, 0),
    0,
  );
  console.log(`${c.slug}: ${c.parts.length} parts · ${acts} กิจกรรม · ${items} รายการ`);
  for (const p of c.parts) console.log(`   ${String(p.position).padStart(2)}. ${p.title}`);
}
/* ---------- ตรวจความถูกต้องของข้อมูลก่อนเขียน ---------- */
const problems = [];
for (const c of built)
  for (const p of c.parts) {
    const where = `${c.slug} #${p.position} ${p.title}`;
    const qs = p.kind === "final_exam" ? p.content.questions : p.content.sections.flatMap((s) => (s.type === "multiple_choice" ? s.questions : []));
    for (const q of qs) {
      if (q.type === "typing") continue;
      if (!q.choices.includes(q.answer)) problems.push(`${where}: คำตอบไม่อยู่ในตัวเลือก (${q.prompt})`);
      if (new Set(q.choices).size !== q.choices.length) problems.push(`${where}: ตัวเลือกซ้ำ (${q.prompt})`);
      if (q.choices.length < 2) problems.push(`${where}: ตัวเลือกน้อยเกินไป (${q.prompt})`);
    }
    for (const s of p.content.sections ?? []) {
      if (s.type === "matching" && new Set(s.pairs.map((x) => x.right)).size !== s.pairs.length)
        problems.push(`${where}: คู่ฝั่งขวาซ้ำกัน`);
      if (s.type === "typing") s.questions.forEach((q) => !q.answer && problems.push(`${where}: typing ไม่มีคำตอบ`));
    }
  }
if (problems.length) {
  console.error("❌ พบปัญหาในข้อมูล:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("✔ ตรวจข้อมูลผ่าน: ตัวเลือกครบ ไม่ซ้ำ คำตอบถูกต้องทุกข้อ");
if (DRY) {
  const sample = built[1].parts[15].content.sections;
  console.log("\nตัวอย่าง katakana #16:", JSON.stringify(sample.find((s) => s.type === "multiple_choice").questions.slice(0, 2)));
  console.log("ตัวอย่าง hiragana #4 typing:", JSON.stringify(built[0].parts[3].content.sections.find((s) => s.type === "typing").questions));
  process.exit(0);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false } });

for (const c of built) {
  const { data: course, error: upErr } = await sb
    .from("courses")
    .upsert({ slug: c.slug, ...c.meta }, { onConflict: "slug" })
    .select("id")
    .single();
  if (upErr) throw upErr;

  const { data: existing, error: selErr } = await sb.from("lessons").select("id, position, kind").eq("course_id", course.id).order("position");
  if (selErr) throw selErr;
  const sameShape =
    !REPLACE && existing.length === c.parts.length && existing.every((l, i) => l.position === c.parts[i].position && l.kind === c.parts[i].kind);

  if (sameShape) {
    // อัปเดตเนื้อหาในบทเดิม → ผลการเรียนของผู้เรียนยังอยู่
    for (const [i, l] of existing.entries()) {
      const p = c.parts[i];
      const { error } = await sb.from("lessons").update({ title: p.title, xp: p.xp, content: p.content }).eq("id", l.id);
      if (error) throw error;
    }
    console.log(`✔ ${c.slug}: อัปเดต ${c.parts.length} parts (ผลการเรียนเดิมยังอยู่)`);
  } else {
    const { error: delErr } = await sb.from("lessons").delete().eq("course_id", course.id);
    if (delErr) throw delErr;
    const { error: insErr } = await sb.from("lessons").insert(c.parts.map((p) => ({ ...p, course_id: course.id })));
    if (insErr) throw insErr;
    console.log(`✔ ${c.slug}: สร้างใหม่ ${c.parts.length} parts (ผลการเรียนในคอร์สนี้ถูกรีเซ็ต)`);
  }
}
