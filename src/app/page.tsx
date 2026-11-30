import Link from "next/link";
import { Sparkles, Gamepad2, Trophy, Layers } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getCatalog } from "@/lib/queries";
import { CatalogGrid } from "@/components/catalog-grid";

export default async function HomePage() {
  const { user, profile } = await getSession();
  const courses = await getCatalog(user?.id);

  return (
    <>
      <section className="bg-hero">
        <div className="container-x grid items-center gap-10 py-14 md:grid-cols-[1.2fr_1fr] md:py-20">
          <div>
            <span className="chip mb-4">
              <Sparkles className="h-3.5 w-3.5" /> เรียนฟรีทุกคอร์สตอนนี้
            </span>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              {profile ? (
                <>
                  ยินดีต้อนรับกลับ, <span className="gradient-text">{profile.display_name}</span>
                </>
              ) : (
                <>
                  เรียนภาษาญี่ปุ่น
                  <br />
                  <span className="gradient-text">สนุกเหมือนเล่นเกม</span>
                </>
              )}
            </h1>
            <p className="mt-4 max-w-lg text-muted">
              การ์ดคำศัพท์ เกมจับคู่ พิมพ์ตอบ เติมประโยค และ Final Exam — เก็บ progress ทุกบท
              จนจบคอร์สพร้อมใบผ่าน 80%
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#courses" className="btn-primary">
                ดูคอร์สทั้งหมด
              </a>
              {user ? (
                <Link href="/my-courses" className="btn-ghost">
                  คอร์สของฉัน
                </Link>
              ) : (
                <Link href="/register" className="btn-ghost">
                  สมัครสมาชิกฟรี
                </Link>
              )}
            </div>
          </div>
          <div className="relative mx-auto hidden aspect-square w-full max-w-sm md:block">
            <div className="card anim-float absolute inset-6 grid place-items-center text-center">
              <div>
                <div className="jp text-8xl font-bold text-primary">日本語</div>
                <div className="mt-2 text-sm text-muted">nihongo · ภาษาญี่ปุ่น</div>
              </div>
            </div>
            <div className="card absolute -left-2 top-4 px-3 py-2 text-sm font-semibold shadow-lg">🃏 Flashcards</div>
            <div className="card absolute -right-2 top-1/2 px-3 py-2 text-sm font-semibold shadow-lg">🧩 Matching</div>
            <div className="card absolute bottom-2 left-8 px-3 py-2 text-sm font-semibold shadow-lg">🏆 Final Exam</div>
          </div>
        </div>
      </section>

      <section className="container-x grid gap-4 py-8 sm:grid-cols-3">
        {[
          { icon: <Layers className="h-5 w-5" />, t: "การ์ด + ประโยค", d: "จำคำศัพท์ด้วยการ์ดพลิก พร้อมคำอ่าน" },
          { icon: <Gamepad2 className="h-5 w-5" />, t: "มินิเกมหลากหลาย", d: "เลือกตอบ พิมพ์ตอบ จับคู่ เติมคำ" },
          { icon: <Trophy className="h-5 w-5" />, t: "Final Exam ≥ 80%", d: "ผ่านแล้วจบคอร์ส ติดตาม progress 0-100%" },
        ].map((f) => (
          <div key={f.t} className="card flex gap-3 p-4">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">{f.icon}</div>
            <div>
              <div className="font-semibold">{f.t}</div>
              <div className="text-sm text-muted">{f.d}</div>
            </div>
          </div>
        ))}
      </section>

      <section id="courses" className="container-x scroll-mt-20 py-8">
        <h2 className="mb-1 text-2xl font-extrabold">คอร์สทั้งหมด</h2>
        <p className="mb-6 text-sm text-muted">เลือกคอร์สที่สนใจ แล้วเริ่มเรียนได้ทันที</p>
        <CatalogGrid courses={courses} />
      </section>
    </>
  );
}
