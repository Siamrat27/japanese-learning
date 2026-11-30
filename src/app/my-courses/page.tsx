import { requireUser } from "@/lib/auth";
import { getCatalog } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { MyCoursesList, type MyCourse } from "./my-courses-list";
import { LevelBar } from "@/components/level";

export const metadata = { title: "คอร์สของฉัน" };

export default async function MyCoursesPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const { user, profile } = await requireUser("/my-courses");
  const sp = await searchParams;
  const supabase = await createClient();

  const [catalog, { data: enr }] = await Promise.all([
    getCatalog(user.id),
    supabase
      .from("enrollments")
      .select("course_id, progress, status, enrolled_at, last_activity_at")
      .eq("user_id", user.id)
      .neq("status", "cancelled"),
  ]);

  const enrMap = new Map((enr ?? []).map((e) => [e.course_id, e]));
  const courses: MyCourse[] = catalog
    .filter((c) => enrMap.has(c.id))
    .map((c) => {
      const e = enrMap.get(c.id)!;
      return { ...c, progress: e.progress, enrolled_at: e.enrolled_at, last_activity_at: e.last_activity_at };
    });

  const completed = courses.filter((c) => c.progress === 100).length;
  const avg = courses.length ? Math.round(courses.reduce((s, c) => s + (c.progress ?? 0), 0) / courses.length) : 0;

  return (
    <div className="container-x py-10">
      {sp.checkout === "success" && (
        <div className="card anim-pop mb-6 border-good/40 bg-good/10 p-4 text-sm font-medium text-good">
          🎉 ลงทะเบียนสำเร็จ! เริ่มเรียนได้เลย
        </div>
      )}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold">คอร์สของฉัน</h1>
          <p className="text-muted">สวัสดี {profile.display_name} 👋 วันนี้เรียนอะไรดี?</p>
        </div>
        <div className="card w-full p-4 lg:w-72">
          <LevelBar xp={profile.xp ?? 0} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[
            { k: "คอร์สทั้งหมด", v: courses.length },
            { k: "เรียนจบ", v: completed },
            { k: "ความคืบหน้าเฉลี่ย", v: `${avg}%` },
          ].map((s) => (
            <div key={s.k} className="card px-4 py-3 text-center">
              <div className="text-2xl font-extrabold text-primary">{s.v}</div>
              <div className="text-xs text-muted">{s.k}</div>
            </div>
          ))}
        </div>
      </div>
      <MyCoursesList courses={courses} />
    </div>
  );
}
