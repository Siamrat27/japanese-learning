import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { LEVEL_LABEL, type Course } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { PublishToggle } from "./publish-toggle";

export default async function AdminCoursesPage() {
  const supabase = await createClient();
  const [{ data: courses }, { data: counts }, { data: enr }] = await Promise.all([
    supabase.from("courses").select("*").order("created_at", { ascending: false }),
    supabase.rpc("course_lesson_counts"),
    supabase.from("enrollments").select("course_id"),
  ]);
  const lessonCount = new Map<string, number>(
    ((counts ?? []) as { course_id: string; lesson_count: number }[]).map((c) => [c.course_id, c.lesson_count]),
  );
  const enrollCount = new Map<string, number>();
  (enr ?? []).forEach((e) => enrollCount.set(e.course_id, (enrollCount.get(e.course_id) ?? 0) + 1));

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">จัดการคอร์ส</h1>
        <Link href="/admin/courses/new" className="btn-primary">
          <Plus className="h-4 w-4" /> สร้างคอร์ส
        </Link>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="p-3">คอร์ส</th>
              <th className="p-3">ระดับ</th>
              <th className="p-3 text-center">บท</th>
              <th className="p-3 text-center">ผู้เรียน</th>
              <th className="p-3">ราคา</th>
              <th className="p-3">เผยแพร่</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {((courses ?? []) as Course[]).map((c) => (
              <tr key={c.id} className="hover:bg-bg-2/50">
                <td className="p-3">
                  <Link href={`/admin/courses/${c.id}`} className="flex items-center gap-3 font-semibold hover:text-primary">
                    <span className="text-2xl">{c.emoji}</span>
                    <span>
                      {c.title}
                      <span className="block text-xs font-normal text-muted">/{c.slug}</span>
                    </span>
                  </Link>
                </td>
                <td className="p-3">{LEVEL_LABEL[c.level]}</td>
                <td className="p-3 text-center">{lessonCount.get(c.id) ?? 0}</td>
                <td className="p-3 text-center">{enrollCount.get(c.id) ?? 0}</td>
                <td className="p-3">{formatPrice(c.price, c.currency)}</td>
                <td className="p-3">
                  <PublishToggle id={c.id} published={c.is_published} />
                </td>
              </tr>
            ))}
            {(courses ?? []).length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted">
                  ยังไม่มีคอร์ส
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
