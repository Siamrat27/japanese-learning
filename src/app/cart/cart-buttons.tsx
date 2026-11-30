"use client";
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { checkout, removeFromCart } from "@/lib/actions/enroll";

export function RemoveButton({ courseId }: { courseId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(() => removeFromCart(courseId))}
      className="btn-ghost !px-2.5 text-bad"
      aria-label="ลบออกจากตะกร้า"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}

export function CheckoutButton({ label }: { label: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <>
      <button
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await checkout();
            if (r?.error) setError(r.error);
          })
        }
        className="btn-primary mt-4 w-full"
      >
        {pending ? "กำลังดำเนินการ..." : label}
      </button>
      {error && (
        <div role="alert" className="anim-shake mt-3 rounded-xl border border-bad/30 bg-bad/10 p-3 text-center text-sm text-bad">
          🔒 {error}
        </div>
      )}
    </>
  );
}
