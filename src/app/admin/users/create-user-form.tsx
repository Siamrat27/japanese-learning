"use client";
import { useActionState, useEffect, useRef } from "react";
import { UserPlus } from "lucide-react";
import { createUser } from "@/lib/actions/admin";

export function CreateUserForm() {
  const [state, action, pending] = useActionState(createUser, undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label className="label">อีเมล</label>
        <input className="input" name="email" type="email" required placeholder="new.user@example.com" />
      </div>
      <div className="flex-1">
        <label className="label">ชื่อ</label>
        <input className="input" name="display_name" />
      </div>
      <div>
        <label className="label">Role</label>
        <select className="input" name="role" defaultValue="user">
          <option value="user">user</option>
          <option value="admin">admin</option>
        </select>
      </div>
      <button className="btn-primary" disabled={pending}>
        <UserPlus className="h-4 w-4" /> เพิ่มผู้ใช้
      </button>
      {state?.error && <span className="text-sm text-bad">{state.error}</span>}
      {state?.ok && <span className="text-sm text-good">เพิ่มแล้ว ✓</span>}
    </form>
  );
}
