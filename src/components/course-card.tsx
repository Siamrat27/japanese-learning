import Link from "next/link";
import { BookOpen, CheckCircle2 } from "lucide-react";
import { LEVEL_LABEL, type CourseLevel } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { ProgressBar } from "./progress";

export interface CourseCardData {
  slug: string;
  title: string;
  subtitle: string | null;
  emoji: string | null;
  level: CourseLevel;
  price: number;
  currency: string;
  lesson_count: number;
  enrolled?: boolean;
  progress?: number | null;
  tags?: string[];
}

export function CourseCard({ c, href }: { c: CourseCardData; href?: string }) {
  const done = c.progress === 100;
  return (
    <Link
      href={href ?? `/courses/${c.slug}`}
      className="card group relative flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="relative grid h-36 place-items-center overflow-hidden bg-gradient-to-br from-primary-soft to-bg-2">
        <span className="text-6xl transition duration-500 group-hover:scale-125 group-hover:rotate-6">{c.emoji ?? "🌸"}</span>
        <span className="chip absolute left-3 top-3 !bg-card/90">{LEVEL_LABEL[c.level]}</span>
        {c.enrolled && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-good px-2 py-0.5 text-[11px] font-semibold text-white">
            <CheckCircle2 className="h-3 w-3" /> {done ? "เรียนจบแล้ว" : "ลงทะเบียนแล้ว"}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-lg font-bold leading-tight">{c.title}</h3>
        {c.subtitle && <p className="line-clamp-2 text-sm text-muted">{c.subtitle}</p>}
        <div className="mt-auto flex items-center justify-between pt-2 text-sm">
          <span className="inline-flex items-center gap-1 text-muted">
            <BookOpen className="h-4 w-4" /> {c.lesson_count} บท
          </span>
          {c.enrolled && c.progress != null ? (
            <span className="font-semibold text-primary">{c.progress}%</span>
          ) : (
            <span className="font-bold text-primary">{formatPrice(c.price, c.currency)}</span>
          )}
        </div>
        {c.enrolled && c.progress != null && <ProgressBar value={c.progress} />}
      </div>
    </Link>
  );
}
