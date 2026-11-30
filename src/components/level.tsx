import { levelOf } from "@/lib/level";
import { cn } from "@/lib/utils";

/** ป้ายเลข level เล็กๆ (วางทับมุมรูปโปรไฟล์) */
export function LevelBadge({ level, className }: { level: number; className?: string }) {
  return (
    <span
      title={`Level ${level}`}
      className={cn(
        "grid h-5 min-w-5 place-items-center rounded-full border-2 border-bg bg-gradient-to-br from-amber-300 to-orange-500 px-1 text-[10px] font-extrabold leading-none text-white shadow",
        className,
      )}
    >
      {level}
    </span>
  );
}

/** หลอด XP ภายใน level ปัจจุบัน */
export function LevelBar({ xp, compact = false }: { xp: number; compact?: boolean }) {
  const lv = levelOf(xp);
  return (
    <div>
      <div className={cn("flex items-baseline justify-between", compact ? "mb-1 text-xs" : "mb-1.5 text-sm")}>
        <span className="font-bold">
          Lv.<span className="text-primary">{lv.level}</span>
        </span>
        <span className="text-xs text-muted">
          {lv.into}/{lv.need} XP
        </span>
      </div>
      <div className={cn("overflow-hidden rounded-full bg-bg-2", compact ? "h-1.5" : "h-2.5")}>
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-500 transition-all duration-700"
          style={{ width: `${lv.pct}%` }}
        />
      </div>
      {!compact && <p className="mt-1.5 text-xs text-muted">อีก {lv.toNext} XP จะขึ้น Lv.{lv.level + 1}</p>}
    </div>
  );
}
