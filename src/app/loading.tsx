// แสดงทันทีระหว่างรอ server render หน้าใหม่ (กดเปลี่ยนหน้าแล้วไม่ค้าง)
export default function Loading() {
  return (
    <div className="container-x py-10" aria-busy="true" aria-label="กำลังโหลด">
      <div className="mb-8 h-9 w-56 animate-pulse rounded-xl bg-bg-2" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card overflow-hidden">
            <div className="h-36 animate-pulse bg-bg-2" />
            <div className="space-y-2 p-4">
              <div className="h-5 w-2/3 animate-pulse rounded bg-bg-2" />
              <div className="h-4 w-full animate-pulse rounded bg-bg-2" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-bg-2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
