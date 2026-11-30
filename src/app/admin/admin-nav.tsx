"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, LayoutDashboard, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/courses", label: "คอร์ส", icon: BookOpen },
  { href: "/admin/users", label: "ผู้ใช้", icon: Users },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <aside className="md:sticky md:top-24 md:self-start">
      <div className="mb-3 hidden px-3 text-xs font-bold uppercase tracking-widest text-muted md:block">Admin</div>
      <nav className="flex gap-1 overflow-x-auto md:flex-col">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium transition",
                active ? "bg-primary text-primary-fg shadow-md" : "text-muted hover:bg-bg-2 hover:text-fg",
              )}
            >
              <Icon className="h-4 w-4" /> {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
