-- ตัวอย่างคอร์ส (รันหลัง 0001_init.sql)
insert into public.courses (slug, title, subtitle, description, level, emoji, tags, price, is_published)
values
  ('hiragana-101', 'Hiragana 101', 'อ่าน-เขียนฮิรางานะใน 7 วัน',
   'เริ่มต้นภาษาญี่ปุ่นจากศูนย์ เรียนตัวอักษรฮิรางานะทั้ง 46 ตัว ผ่านการ์ด เกมจับคู่ และแบบฝึกพิมพ์ตอบ',
   'beginner', '🌸', '{hiragana,alphabet}', 0, true),
  ('greetings-n5', 'Everyday Greetings', 'ประโยคทักทายที่ใช้ทุกวัน',
   'คำทักทายและประโยคพื้นฐานระดับ N5 ใช้ได้จริงตั้งแต่วันแรกที่ไปญี่ปุ่น',
   'n5', '👋', '{conversation,n5}', 0, true),
  ('katakana-101', 'Katakana 101', 'คาตาคานะสำหรับคำยืม',
   'เรียนคาตาคานะ ตัวอักษรสำหรับคำยืมจากภาษาต่างประเทศ เช่น コーヒー (coffee)',
   'beginner', '🗻', '{katakana,alphabet}', 0, true)
on conflict (slug) do nothing;

-- Hiragana 101
with c as (select id from public.courses where slug = 'hiragana-101')
insert into public.lessons (course_id, position, title, kind, xp, content)
select c.id, v.position, v.title, v.kind::lesson_kind, v.xp, v.content::jsonb from c, (values
  (1, 'การ์ด: แถว あ', 'flashcards', 10, '{
    "cards":[
      {"front":"あ","reading":"a","back":"อะ"},
      {"front":"い","reading":"i","back":"อิ"},
      {"front":"う","reading":"u","back":"อุ"},
      {"front":"え","reading":"e","back":"เอะ"},
      {"front":"お","reading":"o","back":"โอะ"}
    ]}'),
  (2, 'เลือกตอบ: แถว あ', 'multiple_choice', 15, '{
    "questions":[
      {"prompt":"あ อ่านว่า?","choices":["a","i","u","o"],"answer":"a"},
      {"prompt":"う อ่านว่า?","choices":["e","u","o","a"],"answer":"u"},
      {"prompt":"ตัวไหนอ่านว่า o?","choices":["え","い","お","あ"],"answer":"お"}
    ]}'),
  (3, 'จับคู่: แถว か', 'matching', 15, '{
    "pairs":[
      {"left":"か","right":"ka"},{"left":"き","right":"ki"},{"left":"く","right":"ku"},
      {"left":"け","right":"ke"},{"left":"こ","right":"ko"}
    ]}'),
  (4, 'พิมพ์ตอบ: romaji', 'typing', 20, '{
    "questions":[
      {"prompt":"か","answer":"ka"},
      {"prompt":"い","answer":"i"},
      {"prompt":"こ","answer":"ko"},
      {"prompt":"あい (ความรัก)","answer":"ai","hint":"a + i"}
    ]}'),
  (5, 'Final Exam', 'final_exam', 50, '{
    "questions":[
      {"type":"mc","prompt":"き อ่านว่า?","choices":["ka","ki","ku","ke"],"answer":"ki"},
      {"type":"mc","prompt":"ตัวไหนอ่านว่า e?","choices":["え","お","う","い"],"answer":"え"},
      {"type":"typing","prompt":"く (พิมพ์ romaji)","answer":"ku"},
      {"type":"typing","prompt":"あお (สีฟ้า)","answer":"ao"},
      {"type":"mc","prompt":"こ อ่านว่า?","choices":["ko","ka","ke","ku"],"answer":"ko"}
    ]}')
) as v(position, title, kind, xp, content)
where not exists (select 1 from public.lessons l where l.course_id = c.id);

-- Everyday Greetings
with c as (select id from public.courses where slug = 'greetings-n5')
insert into public.lessons (course_id, position, title, kind, xp, content)
select c.id, v.position, v.title, v.kind::lesson_kind, v.xp, v.content::jsonb from c, (values
  (1, 'การ์ดประโยคทักทาย', 'flashcards', 10, '{
    "cards":[
      {"front":"おはようございます","reading":"ohayou gozaimasu","back":"อรุณสวัสดิ์ (สุภาพ)"},
      {"front":"こんにちは","reading":"konnichiwa","back":"สวัสดี (กลางวัน)"},
      {"front":"こんばんは","reading":"konbanwa","back":"สวัสดี (ตอนเย็น)"},
      {"front":"ありがとうございます","reading":"arigatou gozaimasu","back":"ขอบคุณมาก"},
      {"front":"すみません","reading":"sumimasen","back":"ขอโทษ / ขอโทษนะครับ(เรียก)"}
    ]}'),
  (2, 'เติมคำในประโยค', 'fill_blank', 15, '{
    "questions":[
      {"sentence":"___ございます。","answer":"おはよう","choices":["おはよう","こんばんは","さようなら"],"translation":"อรุณสวัสดิ์"},
      {"sentence":"どうも ___。","answer":"ありがとう","choices":["すみません","ありがとう","こんにちは"],"translation":"ขอบคุณมาก"},
      {"sentence":"はじめまして、___ です。","answer":"タナカ","choices":["タナカ","おやすみ","いただきます"],"translation":"ยินดีที่ได้รู้จัก ผมชื่อทานากะ"}
    ]}'),
  (3, 'จับคู่ความหมาย', 'matching', 15, '{
    "pairs":[
      {"left":"おやすみなさい","right":"ราตรีสวัสดิ์"},
      {"left":"いただきます","right":"ทานละนะ"},
      {"left":"さようなら","right":"ลาก่อน"},
      {"left":"はじめまして","right":"ยินดีที่ได้รู้จัก"}
    ]}'),
  (4, 'Final Exam', 'final_exam', 50, '{
    "questions":[
      {"type":"mc","prompt":"สวัสดีตอนเย็น ภาษาญี่ปุ่นคือ?","choices":["こんにちは","こんばんは","おはよう"],"answer":"こんばんは"},
      {"type":"mc","prompt":"すみません แปลว่า?","choices":["ขอบคุณ","ขอโทษ","ลาก่อน"],"answer":"ขอโทษ"},
      {"type":"typing","prompt":"พิมพ์ romaji ของ ありがとう","answer":"arigatou","accept":["arigato","arigatō"]},
      {"type":"mc","prompt":"ก่อนกินข้าวพูดว่า?","choices":["いただきます","ごちそうさま","おやすみ"],"answer":"いただきます"},
      {"type":"typing","prompt":"พิมพ์ romaji ของ こんにちは","answer":"konnichiwa","accept":["konnichiha"]}
    ]}')
) as v(position, title, kind, xp, content)
where not exists (select 1 from public.lessons l where l.course_id = c.id);

-- Katakana 101
with c as (select id from public.courses where slug = 'katakana-101')
insert into public.lessons (course_id, position, title, kind, xp, content)
select c.id, v.position, v.title, v.kind::lesson_kind, v.xp, v.content::jsonb from c, (values
  (1, 'การ์ด: แถว ア', 'flashcards', 10, '{
    "cards":[
      {"front":"ア","reading":"a","back":"อะ"},
      {"front":"イ","reading":"i","back":"อิ"},
      {"front":"ウ","reading":"u","back":"อุ"},
      {"front":"エ","reading":"e","back":"เอะ"},
      {"front":"オ","reading":"o","back":"โอะ"}
    ]}'),
  (2, 'จับคู่: แถว カ', 'matching', 15, '{
    "pairs":[
      {"left":"カ","right":"ka"},{"left":"キ","right":"ki"},{"left":"ク","right":"ku"},
      {"left":"ケ","right":"ke"},{"left":"コ","right":"ko"}
    ]}'),
  (3, 'เลือกตอบ: คำยืม', 'multiple_choice', 15, '{
    "questions":[
      {"prompt":"コーヒー แปลว่า?","choices":["กาแฟ","ชา","นม","น้ำ"],"answer":"กาแฟ"},
      {"prompt":"ケーキ แปลว่า?","choices":["คุกกี้","เค้ก","ขนมปัง","ไอศกรีม"],"answer":"เค้ก"},
      {"prompt":"アイス แปลว่า?","choices":["น้ำแข็ง/ไอศกรีม","ข้าว","ไข่","เกลือ"],"answer":"น้ำแข็ง/ไอศกรีม"}
    ]}'),
  (4, 'พิมพ์ตอบ: romaji', 'typing', 20, '{
    "questions":[
      {"prompt":"カ","answer":"ka"},
      {"prompt":"オ","answer":"o"},
      {"prompt":"ココア (โกโก้)","answer":"kokoa","hint":"ko + ko + a"}
    ]}'),
  (5, 'Final Exam', 'final_exam', 50, '{
    "questions":[
      {"type":"mc","prompt":"キ อ่านว่า?","choices":["ka","ki","ku","ke"],"answer":"ki"},
      {"type":"mc","prompt":"ตัวไหนอ่านว่า u?","choices":["ウ","エ","オ","ア"],"answer":"ウ"},
      {"type":"typing","prompt":"ケ (พิมพ์ romaji)","answer":"ke"},
      {"type":"mc","prompt":"コーヒー แปลว่า?","choices":["กาแฟ","เค้ก","ชา"],"answer":"กาแฟ"},
      {"type":"typing","prompt":"アイ (พิมพ์ romaji)","answer":"ai"}
    ]}')
) as v(position, title, kind, xp, content)
where not exists (select 1 from public.lessons l where l.course_id = c.id);
