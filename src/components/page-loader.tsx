const KANA = ["あ", "い", "う", "え", "お"];

/**
 * Loader ระหว่างเปลี่ยนหน้า — ไม่เดา layout ของหน้าปลายทาง
 * แสดงหลัง 200ms (หน้าโหลดเร็วจะไม่เห็นกะพริบ)
 */
export function PageLoader({ compact = false }: { compact?: boolean }) {
  return (
    <div role="status" aria-label="กำลังโหลด" className="loader-delay">
      <div className="loader-bar" />
      <div className={`grid place-items-center ${compact ? "py-16" : "min-h-[60vh]"}`}>
        <div className="flex flex-col items-center gap-5">
          <div className="flex gap-2">
            {KANA.map((k, i) => (
              <span
                key={k}
                className="kana-wave jp grid h-12 w-12 place-items-center rounded-2xl bg-primary-soft text-2xl font-bold text-primary shadow-sm"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                {k}
              </span>
            ))}
          </div>
          <p className="text-sm text-muted">
            <span className="jp">読み込み中</span> · กำลังโหลด…
          </p>
        </div>
      </div>
    </div>
  );
}
