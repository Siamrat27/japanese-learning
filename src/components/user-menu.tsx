"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookOpen, LogOut, Settings, Shield } from "lucide-react";
import { LevelBadge, LevelBar } from "./level";
import { levelOf } from "@/lib/level";

export function UserMenu({
  name,
  email,
  avatarUrl,
  xp,
  isAdmin,
}: {
  name: string;
  email: string;
  avatarUrl: string | null;
  xp: number;
  isAdmin: boolean;
}) {
  const level = levelOf(xp).level;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="relative cursor-pointer" aria-label={`เมนูผู้ใช้ · Level ${level}`}>
        <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-primary to-primary-2 font-bold text-primary-fg shadow-md ring-2 ring-primary-soft">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            name.slice(0, 1).toUpperCase()
          )}
        </span>
        <LevelBadge level={level} className="absolute -bottom-1 -right-1" />
      </button>
      {open && (
        <div className="card anim-pop absolute right-0 mt-2 w-64 overflow-hidden p-1.5 shadow-xl">
          <div className="px-3 py-2">
            <div className="truncate text-sm font-semibold">{name}</div>
            <div className="truncate text-xs text-muted">{email}</div>
            <div className="mt-3">
              <LevelBar xp={xp} compact />
              <div className="mt-1 text-[11px] text-muted">สะสมทั้งหมด {xp} XP</div>
            </div>
          </div>
          <hr className="my-1 border-border" />
          <MenuLink href="/my-courses" icon={<BookOpen className="h-4 w-4" />} onClick={() => setOpen(false)}>
            คอร์สของฉัน
          </MenuLink>
          <MenuLink href="/settings" icon={<Settings className="h-4 w-4" />} onClick={() => setOpen(false)}>
            ตั้งค่าและธีม
          </MenuLink>
          {isAdmin && (
            <MenuLink href="/admin" icon={<Shield className="h-4 w-4" />} onClick={() => setOpen(false)}>
              Admin
            </MenuLink>
          )}
          <form action="/auth/signout" method="post">
            <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-bad hover:bg-bg-2 cursor-pointer">
              <LogOut className="h-4 w-4" /> ออกจากระบบ
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function MenuLink({
  href,
  icon,
  children,
  onClick,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <Link href={href} onClick={onClick} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-bg-2">
      {icon} {children}
    </Link>
  );
}
