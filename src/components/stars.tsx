/** คะแนนบทเรียน → ดาว 0–3 (ต้องได้อย่างน้อย 1 ดาว = 60% จึงผ่าน ตรงกับ complete_lesson ใน DB) */
export function starsFor(score: number) {
  return score >= 90 ? 3 : score >= 75 ? 2 : score >= 60 ? 1 : 0;
}

export function Stars({ score, className = "" }: { score: number; className?: string }) {
  const n = starsFor(score);
  return (
    <div className={`inline-flex gap-1 ${className}`} aria-label={`${n} จาก 3 ดาว`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= n ? "" : "opacity-20 grayscale"}>
          ⭐
        </span>
      ))}
    </div>
  );
}
