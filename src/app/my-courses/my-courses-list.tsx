"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { CourseCard, type CourseCardData } from "@/components/course-card";
import { LEVEL_LABEL, type CourseLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

export type MyCourse = CourseCardData & { id: string; enrolled_at: string; last_activity_at: string };

type Status = "all" | "not_started" | "in_progress" | "completed";
type Sort = "recent" | "progress" | "title";

const STATUS: { id: Status; label: string }[] = [
  { id: "all", label: "ทั้งหมด" },
  { id: "not_started", label: "ยังไม่เริ่ม" },
  { id: "in_progress", label: "กำลังเรียน" },
  { id: "completed", label: "เรียนจบแล้ว" },
];

export function MyCoursesList({ courses }: { courses: MyCourse[] }) {
  const [status, setStatus] = useState<Status>("all");
  const [level, setLevel] = useState<CourseLevel | "all">("all");
  const [sort, setSort] = useState<Sort>("recent");
  const [q, setQ] = useState("");

  const levels = useMemo(() => Array.from(new Set(courses.map((c) => c.level))), [courses]);

  const list = useMemo(() => {
    const p = (c: MyCourse) => c.progress ?? 0;
    return courses
      .filter((c) => {
        if (status === "not_started" && p(c) !== 0) return false;
        if (status === "in_progress" && (p(c) === 0 || p(c) === 100)) return false;
        if (status === "completed" && p(c) !== 100) return false;
        if (level !== "all" && c.level !== level) return false;
        return !q || c.title.toLowerCase().includes(q.toLowerCase());
      })
      .sort((a, b) =>
        sort === "progress"
          ? p(b) - p(a)
          : sort === "title"
            ? a.title.localeCompare(b.title)
            : b.last_activity_at.localeCompare(a.last_activity_at),
      );
  }, [courses, status, level, sort, q]);

  const countOf = (s: Status) =>
    courses.filter((c) => {
      const p = c.progress ?? 0;
      return s === "all" || (s === "not_started" ? p === 0 : s === "completed" ? p === 100 : p > 0 && p < 100);
    }).length;

  if (courses.length === 0)
    return (
      <div className="card grid place-items-center gap-3 p-12 text-center">
        <div className="text-5xl">🎌</div>
        <p className="text-muted">ยังไม่ได้ลงทะเบียนคอร์สใดเลย</p>
        <Link href="/" className="btn-primary">
          เลือกคอร์สแรก
        </Link>
      </div>
    );

  return (
    <>
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-2xl bg-bg-2 p-1">
        {STATUS.map((s) => (
          <button
            key={s.id}
            onClick={() => setStatus(s.id)}
            className={cn(
              "flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition cursor-pointer",
              status === s.id ? "bg-card text-primary shadow-sm" : "text-muted hover:text-fg",
            )}
          >
            {s.label} <span className="ml-1 text-xs opacity-70">{countOf(s.id)}</span>
          </button>
        ))}
      </div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input !pl-9" placeholder="ค้นหาในคอร์สของฉัน..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input sm:!w-44" value={level} onChange={(e) => setLevel(e.target.value as CourseLevel | "all")}>
          <option value="all">ทุกระดับ</option>
          {levels.map((l) => (
            <option key={l} value={l}>
              {LEVEL_LABEL[l]}
            </option>
          ))}
        </select>
        <select className="input sm:!w-44" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="recent">เรียนล่าสุด</option>
          <option value="progress">Progress มากสุด</option>
          <option value="title">ชื่อ A-Z</option>
        </select>
      </div>
      {list.length === 0 ? (
        <div className="card p-10 text-center text-muted">ไม่มีคอร์สตามตัวกรองนี้</div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <CourseCard key={c.id} c={{ ...c, enrolled: true }} href={`/learn/${c.slug}`} />
          ))}
        </div>
      )}
    </>
  );
}
