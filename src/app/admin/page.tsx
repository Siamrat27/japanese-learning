import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function AdminDashboard() {
  const supabase = await createClient();
  const head = { count: "exact" as const, head: true };
  const [users, courses, published, enrollments, completed, recent] = await Promise.all([
    supabase.from("profiles").select("*", head),
    supabase.from("courses").select("*", head),
    supabase.from("courses").select("*", head).eq("is_published", true),
    supabase.from("enrollments").select("*", head),
    supabase.from("enrollments").select("*", head).eq("status", "completed"),
    supabase
      .from("enrollments")
      .select("enrolled_at, progress, profile:profiles(display_name,email), course:courses(title,emoji)")
      .order("enrolled_at", { ascending: false })
      .limit(8),
  ]);

  const stats = [
    { label: "ผู้ใช้ทั้งหมด", value: users.count ?? 0, href: "/admin/users" },
    { label: "คอร์สที่เผยแพร่", value: `${published.count ?? 0}/${courses.count ?? 0}`, href: "/admin/courses" },
    { label: "การลงทะเบียนเรียน", value: enrollments.count ?? 0 },
    { label: "เรียนจบ", value: completed.count ?? 0 },
  ];

  type Row = { enrolled_at: string; progress: number; profile: { display_name: string; email: string } | null; course: { title: string; emoji: string } | null };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-extrabold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const body = (
            <div className="card p-5 transition hover:shadow-md">
              <div className="text-sm text-muted">{s.label}</div>
              <div className="mt-1 text-3xl font-extrabold text-primary">{s.value}</div>
            </div>
          );
          return s.href ? (
            <Link key={s.label} href={s.href}>
              {body}
            </Link>
          ) : (
            <div key={s.label}>{body}</div>
          );
        })}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-bold">การลงทะเบียนล่าสุด</h2>
      <div className="card divide-y divide-border">
        {((recent.data ?? []) as unknown as Row[]).map((r, i) => (
          <div key={i} className="flex items-center gap-3 p-3.5 text-sm">
            <span className="text-2xl">{r.course?.emoji}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{r.profile?.display_name ?? r.profile?.email}</div>
              <div className="truncate text-xs text-muted">{r.course?.title}</div>
            </div>
            <span className="chip-muted">{r.progress}%</span>
            <span className="hidden text-xs text-muted sm:inline">{new Date(r.enrolled_at).toLocaleDateString("th-TH")}</span>
          </div>
        ))}
        {(recent.data ?? []).length === 0 && <div className="p-6 text-center text-sm text-muted">ยังไม่มีข้อมูล</div>}
      </div>
    </div>
  );
}
