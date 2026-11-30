"use client";
import { useActionState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { updateProfile } from "@/lib/actions/profile";
import { ACCENTS, useTheme } from "@/components/theme-picker";
import type { Profile, ThemeMode } from "@/lib/types";
import { cn } from "@/lib/utils";

const MODES: { id: ThemeMode; label: string; icon: React.ReactNode }[] = [
  { id: "light", label: "สว่าง", icon: <Sun className="h-5 w-5" /> },
  { id: "dark", label: "มืด", icon: <Moon className="h-5 w-5" /> },
  { id: "system", label: "ตามระบบ", icon: <Monitor className="h-5 w-5" /> },
];

export function SettingsForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  const { theme, update } = useTheme(true, profile.theme);

  return (
    <div className="space-y-6">
      <form action={action} className="card space-y-4 p-6">
        <h2 className="text-lg font-bold">โปรไฟล์</h2>
        <div>
          <label className="label">อีเมล</label>
          <input className="input opacity-70" value={profile.email} disabled />
        </div>
        <div>
          <label className="label">ชื่อที่แสดง</label>
          <input className="input" name="display_name" defaultValue={profile.display_name ?? ""} required />
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-primary" disabled={pending}>
            บันทึก
          </button>
          {state?.ok && <span className="text-sm text-good">บันทึกแล้ว ✓</span>}
          {state?.error && <span className="text-sm text-bad">{state.error}</span>}
        </div>
      </form>

      <div className="card space-y-5 p-6">
        <h2 className="text-lg font-bold">ธีมของฉัน</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              onClick={() => update({ accent: a.id })}
              className={cn(
                "flex items-center gap-3 rounded-2xl border p-3 text-left text-sm font-medium transition cursor-pointer",
                theme.accent === a.id ? "border-primary bg-primary-soft ring-4 ring-primary-soft" : "border-border hover:bg-bg-2",
              )}
            >
              <span className="h-8 w-8 rounded-full shadow-inner" style={{ background: a.color }} />
              {a.name}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => update({ mode: m.id })}
              className={cn(
                "flex flex-col items-center gap-1 rounded-2xl border p-4 text-sm transition cursor-pointer",
                theme.mode === m.id ? "border-primary bg-primary-soft text-primary" : "border-border hover:bg-bg-2",
              )}
            >
              {m.icon}
              {m.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">ธีมจะบันทึกไว้กับบัญชีของคุณโดยอัตโนมัติ และใช้ได้กับทุกอุปกรณ์</p>
      </div>
    </div>
  );
}
