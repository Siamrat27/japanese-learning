"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { registerWithPassword } from "@/lib/actions/auth";
import { GoogleButton } from "./google-button";
import { EMAIL_RE, MIN_PASSWORD } from "@/lib/validation";

function safeNext(n: string | null) {
  return n && n.startsWith("/") && !n.startsWith("//") ? n : "/";
}

const ERRORS: Record<string, string> = {
  disabled: "บัญชีนี้ถูกระงับ",
  link: "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
};

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const supabase = createClient();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState<"google" | "password" | null>(null);
  const [error, setError] = useState<string | null>(ERRORS[params.get("error") ?? ""] ?? null);

  async function loginGoogle() {
    setError(null);
    setLoading("google");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        queryParams: { prompt: "select_account" },
      },
    });
    // สำเร็จ → เบราว์เซอร์ถูกพาไปหน้า Google เอง
    if (error) {
      setLoading(null);
      setError(error.message);
    }
  }

  async function signIn() {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) {
      setLoading(null);
      setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
      return;
    }
    window.location.assign(next); // โหลดใหม่ทั้งหน้า ให้ทุกส่วนเห็น session
  }

  async function submitEmail(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!EMAIL_RE.test(email.trim())) return setError("รูปแบบอีเมลไม่ถูกต้อง เช่น name@example.com");

    if (mode === "register") {
      if (!name.trim()) return setError("กรุณาใส่ชื่อที่แสดง");
      if (password.length < MIN_PASSWORD) return setError(`รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD} ตัวอักษร`);
      if (password !== confirm) return setError("รหัสผ่านทั้งสองช่องไม่ตรงกัน");
      setLoading("password");
      const r = await registerWithPassword({ name, email, password });
      if (r.error) {
        setLoading(null);
        return setError(r.error);
      }
    } else {
      setLoading("password");
    }
    await signIn();
  }

  return (
    <div className="card anim-pop w-full max-w-md p-7 shadow-xl">
      <div className="mb-7 text-center">
        <div className="jp mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-primary text-2xl font-bold text-primary-fg shadow-lg">
          {mode === "login" ? "入" : "新"}
        </div>
        <h1 className="text-2xl font-extrabold">{mode === "login" ? "เข้าสู่ระบบ" : "สมัครสมาชิก"}</h1>
        <p className="mt-1 text-sm text-muted">
          {mode === "login" ? "ยินดีต้อนรับสู่ Nihongo Go · ようこそ" : "สมัครฟรี ด้วยบัญชี Google หรืออีเมล"}
        </p>
      </div>

      {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? (
        // Google Sign-In บนโดเมนเว็บเรา
        <GoogleButton mode={mode} next={next} onError={setError} />
      ) : (
        // fallback: OAuth redirect ผ่าน Supabase
        <button
          onClick={loginGoogle}
          disabled={loading !== null}
          className="btn w-full border border-border bg-card py-3 text-base shadow-sm hover:bg-bg-2"
        >
          <GoogleIcon />
          {loading === "google" ? "กำลังเปิดหน้า Google..." : mode === "login" ? "เข้าสู่ระบบด้วย Google" : "สมัครสมาชิกด้วย Google"}
        </button>
      )}

      <div className="my-5 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-border" /> หรือใช้อีเมล <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={submitEmail} noValidate className="space-y-3">
        {mode === "register" && (
          <input
            className="input"
            autoComplete="name"
            placeholder="ชื่อที่แสดง"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
        <input
          className="input"
          type="email"
          autoComplete="email"
          placeholder="อีเมล"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          className="input"
          type="password"
          autoComplete={mode === "register" ? "new-password" : "current-password"}
          placeholder={mode === "register" ? `รหัสผ่าน (อย่างน้อย ${MIN_PASSWORD} ตัว)` : "รหัสผ่าน"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {mode === "register" && (
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            placeholder="ยืนยันรหัสผ่าน"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        )}
        {error && <p className="anim-shake rounded-xl bg-bad/10 px-3 py-2 text-center text-sm text-bad">{error}</p>}
        <button className="btn-primary w-full" disabled={loading !== null}>
          {loading === "password"
            ? mode === "register"
              ? "กำลังสร้างบัญชี..."
              : "กำลังเข้าสู่ระบบ..."
            : mode === "register"
              ? "สมัครสมาชิก"
              : "เข้าสู่ระบบ"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {mode === "login" ? (
          <>
            ยังไม่มีบัญชี?{" "}
            <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-primary">
              สมัครสมาชิก
            </Link>
          </>
        ) : (
          <>
            มีบัญชีแล้ว?{" "}
            <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-primary">
              เข้าสู่ระบบ
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
