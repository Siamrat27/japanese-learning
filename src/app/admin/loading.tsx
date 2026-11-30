export default function Loading() {
  return (
    <div aria-busy="true" aria-label="กำลังโหลด">
      <div className="mb-6 h-8 w-48 animate-pulse rounded-xl bg-bg-2" />
      <div className="card space-y-3 p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-10 animate-pulse rounded-lg bg-bg-2" />
        ))}
      </div>
    </div>
  );
}
