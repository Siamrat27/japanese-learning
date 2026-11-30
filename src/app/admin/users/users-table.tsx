"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Search, Trash2 } from "lucide-react";
import { deleteUser, setUserActive, setUserRole } from "@/lib/actions/admin";
import type { Profile, Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { levelOf } from "@/lib/level";

export function UsersTable({ users, enrollCounts, meId }: { users: Profile[]; enrollCounts: Record<string, number>; meId: string }) {
  const [q, setQ] = useState("");
  const [role, setRole] = useState<Role | "all">("all");
  const [pending, start] = useTransition();

  const list = users.filter(
    (u) =>
      (role === "all" || u.role === role) &&
      (!q || `${u.email} ${u.display_name ?? ""}`.toLowerCase().includes(q.toLowerCase())),
  );

  const run = (fn: () => Promise<{ error?: string } | void>) =>
    start(async () => {
      const r = await fn();
      if (r && r.error) alert(r.error);
    });

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-col gap-2 border-b border-border p-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input !pl-9" placeholder="ค้นหาอีเมล / ชื่อ" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input sm:!w-40" value={role} onChange={(e) => setRole(e.target.value as Role | "all")}>
          <option value="all">ทุก role</option>
          <option value="admin">admin</option>
          <option value="user">user</option>
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className={cn("w-full text-sm", pending && "opacity-60")}>
          <thead className="text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="p-3">ผู้ใช้</th>
              <th className="p-3">Role</th>
              <th className="p-3 text-center">Level</th>
              <th className="p-3 text-center">คอร์ส</th>
              <th className="p-3">สถานะ</th>
              <th className="p-3">สมัครเมื่อ</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {list.map((u) => {
              const me = u.id === meId;
              return (
                <tr key={u.id} className="hover:bg-bg-2/50">
                  <td className="p-3">
                    <Link href={`/admin/users/${u.id}`} className="font-semibold hover:text-primary">
                      {u.display_name ?? "—"} {me && <span className="chip ml-1">คุณ</span>}
                    </Link>
                    <div className="text-xs text-muted">{u.email}</div>
                  </td>
                  <td className="p-3">
                    <select
                      disabled={me}
                      value={u.role}
                      onChange={(e) => run(() => setUserRole(u.id, e.target.value as Role))}
                      className="rounded-lg border border-border bg-card px-2 py-1 text-xs"
                    >
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="p-3 text-center">
                    <span className="font-bold">Lv.{levelOf(u.xp ?? 0).level}</span>
                    <span className="block text-[11px] text-muted">{u.xp ?? 0} XP</span>
                  </td>
                  <td className="p-3 text-center">{enrollCounts[u.id] ?? 0}</td>
                  <td className="p-3">
                    <button
                      disabled={me}
                      onClick={() => run(() => setUserActive(u.id, !u.is_active))}
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-semibold cursor-pointer disabled:cursor-default",
                        u.is_active ? "bg-good/15 text-good" : "bg-bad/15 text-bad",
                      )}
                    >
                      {u.is_active ? "ใช้งาน" : "ระงับ"}
                    </button>
                  </td>
                  <td className="p-3 text-xs text-muted">{new Date(u.created_at).toLocaleDateString("th-TH")}</td>
                  <td className="p-3 text-right">
                    {!me && (
                      <button
                        onClick={() => confirm(`ลบผู้ใช้ ${u.email}? ข้อมูลการเรียนทั้งหมดจะถูกลบ`) && run(() => deleteUser(u.id))}
                        className="btn-ghost btn-sm text-bad"
                        aria-label="ลบผู้ใช้"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {list.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted">
                  ไม่พบผู้ใช้
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
