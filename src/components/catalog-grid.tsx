"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { CourseCard, type CourseCardData } from "./course-card";
import { LEVEL_LABEL, type CourseLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CatalogGrid({ courses }: { courses: (CourseCardData & { description?: string | null })[] }) {
  const [q, setQ] = useState("");
  const [level, setLevel] = useState<CourseLevel | "all">("all");

  const levels = useMemo(() => Array.from(new Set(courses.map((c) => c.level))), [courses]);
  const list = courses.filter(
    (c) =>
      (level === "all" || c.level === level) &&
      (q === "" || `${c.title} ${c.subtitle ?? ""} ${(c.tags ?? []).join(" ")}`.toLowerCase().includes(q.toLowerCase())),
  );

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input !pl-9" placeholder="ค้นหาคอร์ส..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", ...levels] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLevel(l)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer",
                level === l ? "bg-primary text-primary-fg" : "bg-bg-2 text-muted hover:text-fg",
              )}
            >
              {l === "all" ? "ทั้งหมด" : LEVEL_LABEL[l]}
            </button>
          ))}
        </div>
      </div>
      {list.length === 0 ? (
        <div className="card p-10 text-center text-muted">ไม่พบคอร์สที่ค้นหา</div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <CourseCard key={c.slug} c={c} />
          ))}
        </div>
      )}
    </>
  );
}
