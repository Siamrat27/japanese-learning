export default function Loading() {
  return (
    <div className="container-x max-w-3xl py-10" aria-busy="true" aria-label="กำลังโหลด">
      <div className="card flex items-center gap-6 p-6">
        <div className="h-24 w-24 animate-pulse rounded-full bg-bg-2" />
        <div className="flex-1 space-y-3">
          <div className="h-5 w-24 animate-pulse rounded bg-bg-2" />
          <div className="h-7 w-1/2 animate-pulse rounded bg-bg-2" />
        </div>
      </div>
      <div className="mt-10 space-y-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card h-[88px] animate-pulse sm:max-w-md" />
        ))}
      </div>
    </div>
  );
}
