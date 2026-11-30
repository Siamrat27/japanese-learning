import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x grid min-h-[60vh] place-items-center text-center">
      <div>
        <div className="jp text-7xl font-bold text-primary">迷子</div>
        <p className="mt-2 text-muted">maigo — หลงทางแล้ว! ไม่พบหน้านี้</p>
        <Link href="/" className="btn-primary mt-6">
          กลับหน้าแรก
        </Link>
      </div>
    </div>
  );
}
