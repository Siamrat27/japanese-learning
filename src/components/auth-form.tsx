"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Step = "email" | "otp" | "password";
const OTP_LEN = 6;

function safeNext(n: string | null) {
  return n && n.startsWith("/") && !n.startsWith("//") ? n : "/";
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const supabase = createClient();

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState<string[]>(Array(OTP_LEN).fill(""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    params.get("error") === "disabled"
      ? "บัญชีนี้ถูกระงับ"
      : params.get("error") === "link"
        ? "ลิงก์หมดอายุหรือเปิดคนละเบราว์เซอร์ — กรุณาขอรหัสใหม่แล้วกรอกรหัส 6 หลักแทน"
        : null,
  );
  const [cooldown, setCooldown] = useState(0);
  const [success, setSuccess] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const verifying = useRef(false); // กันส่งรหัสเดิมไปตรวจซ้ำ (รหัสใช้ได้ครั้งเดียว)
  const finished = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // login สำเร็จ → โหลดหน้าใหม่ทั้งหน้า ให้ server components / navbar เห็น session ทันที
  const done = () => {
    if (finished.current) return;
    finished.current = true;
    setSuccess(true);
    setError(null);
    window.location.assign(next);
  };

  // ถ้า user กดลิงก์ในอีเมลจากแท็บอื่น (เบราว์เซอร์เดียวกัน) → แท็บนี้ login ตามอัตโนมัติ
  useEffect(() => {
    if (step !== "otp") return;
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") done();
    });
    const onFocus = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) done();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      sub.subscription.unsubscribe();
      window.removeEventListener("focus", onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  async function sendOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        shouldCreateUser: mode === "register",
        data: mode === "register" ? { display_name: name.trim() } : undefined,
        emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    setLoading(false);
    if (error) {
      setError(
        /signups not allowed|not found/i.test(error.message)
          ? "ไม่พบบัญชีนี้ — กรุณาสมัครสมาชิกก่อน"
          : error.message,
      );
      return;
    }
    setStep("otp");
    setCooldown(60);
    setTimeout(() => inputs.current[0]?.focus(), 50);
  }

  async function verify(token: string) {
    if (verifying.current || finished.current) return;
    verifying.current = true;
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token, type: "email" });
    if (!error) return done();

    // รหัสอาจถูกใช้ไปแล้วโดย request ก่อนหน้าที่สำเร็จ → ถ้ามี session อยู่แล้วถือว่าสำเร็จ
    const { data } = await supabase.auth.getSession();
    if (data.session) return done();

    verifying.current = false;
    setLoading(false);
    setError("รหัส OTP ไม่ถูกต้องหรือหมดอายุ — ตรวจสอบว่าใช้รหัสจากอีเมลฉบับล่าสุด");
    setCode(Array(OTP_LEN).fill(""));
    setTimeout(() => inputs.current[0]?.focus(), 50); // รอ re-render ให้ input หาย disabled ก่อน
  }

  async function loginPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) {
      setLoading(false);
      return setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
    }
    done();
  }

  function onCodeChange(i: number, v: string) {
    const digits = v.replace(/\D/g, "");
    if (!digits) {
      const c = [...code];
      c[i] = "";
      setCode(c);
      return;
    }
    const c = [...code];
    for (let k = 0; k < digits.length && i + k < OTP_LEN; k++) c[i + k] = digits[k];
    setCode(c);
    const nextIdx = Math.min(i + digits.length, OTP_LEN - 1);
    inputs.current[nextIdx]?.focus();
    if (c.every(Boolean)) verify(c.join(""));
  }

  return (
    <div className="card w-full max-w-md p-7 shadow-xl anim-pop">
      <div className="mb-6 text-center">
        <div className="jp mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-primary text-2xl font-bold text-primary-fg shadow-lg">
          {mode === "login" ? "入" : "新"}
        </div>
        <h1 className="text-2xl font-extrabold">{mode === "login" ? "เข้าสู่ระบบ" : "สมัครสมาชิก"}</h1>
        <p className="mt-1 text-sm text-muted">
          {step === "otp"
            ? `ส่งอีเมลไปที่ ${email} แล้ว — กรอกรหัส ${OTP_LEN} หลัก หรือกดลิงก์ในอีเมล (เปิดในเบราว์เซอร์นี้)`
            : step === "password"
              ? "เข้าสู่ระบบด้วยรหัสผ่าน"
              : "ใช้อีเมล รับรหัส OTP — ไม่ต้องจำรหัสผ่าน"}
        </p>
      </div>

      {step === "email" && (
        <form onSubmit={sendOtp} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="label">ชื่อที่แสดง</label>
              <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น Haru" />
            </div>
          )}
          <div>
            <label className="label">อีเมล</label>
            <input
              className="input"
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <button className="btn-primary w-full" disabled={loading}>
            <Mail className="h-4 w-4" /> {loading ? "กำลังส่ง..." : "ส่งรหัส OTP"}
          </button>
          {mode === "login" && (
            <button type="button" onClick={() => setStep("password")} className="btn-ghost w-full">
              <KeyRound className="h-4 w-4" /> ใช้รหัสผ่านแทน
            </button>
          )}
        </form>
      )}

      {step === "otp" && (
        <div className="space-y-5">
          <div className="flex justify-center gap-2">
            {code.map((d, i) => (
              <input
                key={i}
                ref={(el) => {
                  inputs.current[i] = el;
                }}
                value={d}
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                maxLength={OTP_LEN}
                disabled={loading || success}
                onChange={(e) => onCodeChange(i, d && e.target.value.startsWith(d) ? e.target.value.slice(d.length) : e.target.value)}
                onPaste={(e) => {
                  e.preventDefault();
                  onCodeChange(0, e.clipboardData.getData("text"));
                }}
                onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && inputs.current[i - 1]?.focus()}
                className="h-14 w-11 rounded-xl border border-border bg-card text-center text-2xl font-bold outline-none transition focus:border-primary focus:ring-4 focus:ring-primary-soft disabled:opacity-60 sm:w-12"
              />
            ))}
          </div>
          <button
            className="btn-primary w-full"
            disabled={loading || success || code.some((c) => !c)}
            onClick={() => verify(code.join(""))}
          >
            {success ? "✓ สำเร็จ — กำลังเข้าสู่ระบบ..." : loading ? "กำลังตรวจสอบ..." : "ยืนยัน"}
          </button>
          <div className="flex items-center justify-between text-sm">
            <button onClick={() => setStep("email")} className="inline-flex items-center gap-1 text-muted hover:text-fg cursor-pointer">
              <ArrowLeft className="h-4 w-4" /> เปลี่ยนอีเมล
            </button>
            <button
              disabled={cooldown > 0 || loading}
              onClick={() => sendOtp()}
              className="font-semibold text-primary disabled:text-muted cursor-pointer"
            >
              {cooldown > 0 ? `ส่งใหม่ใน ${cooldown}s` : "ส่งรหัสใหม่"}
            </button>
          </div>
        </div>
      )}

      {step === "password" && (
        <form onSubmit={loginPassword} className="space-y-4">
          <div>
            <label className="label">อีเมล</label>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label">รหัสผ่าน</label>
            <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button className="btn-primary w-full" disabled={loading}>
            {loading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
          </button>
          <button type="button" onClick={() => setStep("email")} className="btn-ghost w-full">
            <Mail className="h-4 w-4" /> ใช้ OTP ทางอีเมล
          </button>
        </form>
      )}

      {error && <p className="mt-4 rounded-xl bg-bad/10 px-3 py-2 text-center text-sm text-bad anim-shake">{error}</p>}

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
