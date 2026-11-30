"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ShoppingCart, Zap, PlayCircle, Check } from "lucide-react";
import { addToCart, enrollNow } from "@/lib/actions/enroll";

export function EnrollButtons({
  courseId,
  slug,
  loggedIn,
  enrolled,
  inCart,
  isFree,
}: {
  courseId: string;
  slug: string;
  loggedIn: boolean;
  enrolled: boolean;
  inCart: boolean;
  isFree: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const loginHref = `/login?next=${encodeURIComponent(`/courses/${slug}`)}`;

  if (enrolled)
    return (
      <Link href={`/learn/${slug}`} className="btn-primary w-full">
        <PlayCircle className="h-4 w-4" /> ไปเรียนต่อ
      </Link>
    );

  const guard = (fn: () => void) => () => (loggedIn ? fn() : router.push(loginHref));

  return (
    <div className="space-y-2">
      {isFree && (
        <button
          disabled={pending}
          onClick={guard(() =>
            start(async () => {
              const r = await enrollNow(courseId, slug);
              if (r?.error) setError(r.error);
            }),
          )}
          className="btn-primary w-full"
        >
          <Zap className="h-4 w-4" /> สมัครเรียนทันที
        </button>
      )}
      {inCart ? (
        <Link href="/cart" className="btn-soft w-full">
          <Check className="h-4 w-4" /> อยู่ในตะกร้าแล้ว — ไปที่ตะกร้า
        </Link>
      ) : (
        <button
          disabled={pending}
          onClick={guard(() =>
            start(async () => {
              const r = await addToCart(courseId, slug);
              if (r?.error) setError(r.error);
              else router.refresh();
            }),
          )}
          className={isFree ? "btn-ghost w-full" : "btn-primary w-full"}
        >
          <ShoppingCart className="h-4 w-4" /> ใส่ตะกร้า
        </button>
      )}
      {!loggedIn && <p className="text-center text-xs text-muted">ต้องเข้าสู่ระบบก่อนสมัครเรียน</p>}
      {error && <p className="text-center text-xs text-bad">{error}</p>}
    </div>
  );
}
