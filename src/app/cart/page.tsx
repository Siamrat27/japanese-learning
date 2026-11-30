import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Course } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { CheckoutButton, RemoveButton } from "./cart-buttons";

export const metadata = { title: "ตะกร้า" };

export default async function CartPage() {
  const { user } = await requireUser("/cart");
  const supabase = await createClient();
  const { data } = await supabase
    .from("cart_items")
    .select("course_id, added_at, course:courses(*)")
    .eq("user_id", user.id)
    .order("added_at");

  // คอร์สที่ถูกปิดเผยแพร่/ลบไปแล้ว (มองไม่เห็นผ่าน RLS) → เอาออกจากตะกร้าอัตโนมัติ
  const stale = (data ?? []).filter((r) => !r.course).map((r) => r.course_id);
  if (stale.length) await supabase.from("cart_items").delete().eq("user_id", user.id).in("course_id", stale);

  const items = (data ?? [])
    .map((r) => r.course as unknown as Course | null)
    .filter((c): c is Course => !!c);
  const total = items.reduce((s, c) => s + Number(c.price), 0);

  return (
    <div className="container-x max-w-3xl py-10">
      <h1 className="mb-6 text-3xl font-extrabold">ตะกร้าของฉัน</h1>
      {items.length === 0 ? (
        <div className="card grid place-items-center gap-3 p-12 text-center">
          <ShoppingBag className="h-10 w-10 text-muted" />
          <p className="text-muted">ยังไม่มีคอร์สในตะกร้า</p>
          <Link href="/" className="btn-primary">
            เลือกคอร์ส
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-[1fr_260px]">
          <ul className="space-y-3">
            {items.map((c) => (
              <li key={c.id} className="card flex items-center gap-4 p-4">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary-soft text-3xl">{c.emoji}</div>
                <div className="min-w-0 flex-1">
                  <Link href={`/courses/${c.slug}`} className="font-semibold hover:text-primary">
                    {c.title}
                  </Link>
                  <div className="text-sm text-muted">{c.subtitle}</div>
                </div>
                <div className="font-bold text-primary">{formatPrice(c.price, c.currency)}</div>
                <RemoveButton courseId={c.id} />
              </li>
            ))}
          </ul>
          <div className="card h-fit p-5">
            <div className="flex justify-between text-sm text-muted">
              <span>{items.length} คอร์ส</span>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-semibold">รวม</span>
              <span className="text-2xl font-extrabold text-primary">{formatPrice(total)}</span>
            </div>
            <CheckoutButton label={total === 0 ? "สมัครเรียนทั้งหมด (ฟรี)" : "ชำระเงิน"} />
            <p className="mt-2 text-center text-[11px] text-muted">
              {total === 0 ? "คอร์สในตะกร้าเรียนได้ฟรี" : "ระบบชำระเงินกำลังจะเปิดให้บริการเร็วๆ นี้"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
