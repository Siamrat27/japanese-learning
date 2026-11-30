import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ThemePicker } from "./theme-picker";
import { UserMenu } from "./user-menu";
import { NavLinks } from "./nav-links";

export async function Navbar() {
  const { user, profile } = await getSession();

  let cartCount = 0;
  if (user) {
    const supabase = await createClient();
    // นับเฉพาะคอร์สที่ยังเปิดอยู่ (inner join → RLS ซ่อนคอร์สที่ปิดเผยแพร่) ให้ตรงกับหน้าตะกร้า
    const { count } = await supabase
      .from("cart_items")
      .select("course_id, courses!inner(id)", { count: "exact", head: true })
      .eq("user_id", user.id);
    cartCount = count ?? 0;
  }

  const links = [
    { href: "/", label: "คอร์สทั้งหมด" },
    ...(user ? [{ href: "/my-courses", label: "คอร์สของฉัน" }] : []),
    ...(profile?.role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-bg/80 backdrop-blur-xl">
      <div className="container-x flex h-16 items-center gap-4">
        <Link href="/" className="flex items-center gap-2 font-extrabold tracking-tight">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-lg text-primary-fg shadow-md jp">
            あ
          </span>
          <span className="hidden sm:inline">
            Nihongo <span className="gradient-text">Go</span>
          </span>
        </Link>

        <NavLinks links={links} />

        <div className="ml-auto flex items-center gap-2">
          <ThemePicker loggedIn={!!user} initial={profile?.theme} />
          {user ? (
            <>
              <Link href="/cart" className="btn-ghost relative !px-2.5" aria-label="ตะกร้า">
                <ShoppingCart className="h-4 w-4" />
                {cartCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-fg">
                    {cartCount}
                  </span>
                )}
              </Link>
              <UserMenu
                name={profile?.display_name ?? user.email ?? "User"}
                email={user.email ?? ""}
                avatarUrl={profile?.avatar_url ?? null}
                xp={profile?.xp ?? 0}
                isAdmin={profile?.role === "admin"}
              />
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost">
                เข้าสู่ระบบ
              </Link>
              <Link href="/register" className="btn-primary hidden sm:inline-flex">
                สมัครสมาชิก
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
