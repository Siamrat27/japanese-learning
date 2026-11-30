import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Course, Profile } from "@/lib/types";
import { ProgressBar } from "@/components/progress";
import { GrantCourse, RevokeButton } from "./enrollment-actions";

export default async function AdminUserDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: user }, { data: enr }, { data: courses }, { data: attempts }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle<Profile>(),
    supabase
      .from("enrollments")
      .select("course_id, progress, status, source, enrolled_at, course:courses(title,emoji,slug)")
      .eq("user_id", id)
      .order("enrolled_at", { ascending: false }),
    supabase.from("courses").select("id,title,emoji").order("title"),
    supabase
      .from("exam_attempts")
      .select("score, passed, created_at, course:courses(title)")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  if (!user) notFound();

  type E = { course_id: string; progress: number; status: string; source: string; enrolled_at: string; course: { title: string; emoji: string } | null };
  type A = { score: number; passed: boolean; created_at: string; course: { title: string } | null };
  const enrolled = (enr ?? []) as unknown as E[];
  const enrolledIds = new Set(enrolled.map((e) => e.course_id));
  const available = ((courses ?? []) as Pick<Course, "id" | "title" | "emoji">[]).filter((c) => !enrolledIds.has(c.id));

  return (
    <div className="space-y-6">
      <Link href="/admin/users" className="text-sm text-muted hover:text-primary">
        ← ผู้ใช้ทั้งหมด
      </Link>
      <div className="card flex items-center gap-4 p-5">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-primary to-primary-2 text-xl font-bold text-primary-fg">
          {(user.display_name ?? user.email).slice(0, 1).toUpperCase()}
        </div>
        <div className="flex-1">
          <div className="text-lg font-bold">{user.display_name}</div>
          <div className="text-sm text-muted">{user.email}</div>
        </div>
        <span className="chip">{user.role}</span>
        {!user.is_active && <span className="chip-muted text-bad">ระงับ</span>}
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">คอร์สที่ลงทะเบียน ({enrolled.length})</h2>
          <GrantCourse userId={id} courses={available} />
        </div>
        <div className="card divide-y divide-border">
          {enrolled.map((e) => (
            <div key={e.course_id} className="flex items-center gap-3 p-3.5">
              <span className="text-2xl">{e.course?.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="font-medium">{e.course?.title}</div>
                <div className="mt-1 flex items-center gap-2">
                  <ProgressBar value={e.progress} className="max-w-48" />
                  <span className="text-xs text-muted">{e.progress}%</span>
                </div>
              </div>
              <span className="chip-muted">{e.source}</span>
              <RevokeButton userId={id} courseId={e.course_id} />
            </div>
          ))}
          {enrolled.length === 0 && <div className="p-6 text-center text-sm text-muted">ยังไม่มี</div>}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">ผลสอบล่าสุด</h2>
        <div className="card divide-y divide-border">
          {((attempts ?? []) as unknown as A[]).map((a, i) => (
            <div key={i} className="flex items-center justify-between p-3.5 text-sm">
              <span>{a.course?.title}</span>
              <span className={a.passed ? "font-semibold text-good" : "font-semibold text-bad"}>
                {a.score}% {a.passed ? "ผ่าน" : "ไม่ผ่าน"}
              </span>
              <span className="text-xs text-muted">{new Date(a.created_at).toLocaleString("th-TH")}</span>
            </div>
          ))}
          {(attempts ?? []).length === 0 && <div className="p-6 text-center text-sm text-muted">ยังไม่เคยสอบ</div>}
        </div>
      </section>
    </div>
  );
}
