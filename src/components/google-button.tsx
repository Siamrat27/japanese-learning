"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/* ------------------------------------------------------------------
   Google Sign-In ฝั่งหน้าเว็บ (Google Identity Services)
   → ได้ ID token แล้วส่งให้ Supabase ตรวจด้วย signInWithIdToken
   หน้าต่าง Google จะแสดงโดเมนเว็บเรา แทน <project>.supabase.co
   ------------------------------------------------------------------ */

type GsiButtonOptions = {
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "large" | "medium" | "small";
  text?: "signin_with" | "signup_with" | "continue_with";
  shape?: "pill" | "rectangular";
  width?: number;
  locale?: string;
  logo_alignment?: "left" | "center";
};
type GsiId = {
  initialize: (o: {
    client_id: string;
    callback: (r: { credential: string }) => void;
    nonce?: string;
    use_fedcm_for_button?: boolean;
    auto_select?: boolean;
  }) => void;
  renderButton: (el: HTMLElement, o: GsiButtonOptions) => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GsiId } };
  }
}

const SCRIPT_SRC = "https://accounts.google.com/gsi/client";
let scriptPromise: Promise<void> | null = null;
function loadGsi() {
  if (window.google?.accounts?.id) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error("load failed"));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

async function makeNonce() {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return { raw, hashed };
}

function isDark() {
  const mode = document.documentElement.dataset.mode;
  return mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
}

export function GoogleButton({
  mode,
  next,
  onError,
}: {
  mode: "login" | "register";
  next: string;
  onError: (msg: string | null) => void;
}) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const box = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "signing" | "failed">("loading");

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    const supabase = createClient();

    (async () => {
      try {
        await loadGsi();
        const nonce = await makeNonce();
        if (cancelled || !box.current || !window.google) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          nonce: nonce.hashed,
          use_fedcm_for_button: true,
          callback: async ({ credential }) => {
            setStatus("signing");
            onError(null);
            const { error } = await supabase.auth.signInWithIdToken({ provider: "google", token: credential, nonce: nonce.raw });
            if (error) {
              setStatus("ready");
              onError("เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
              return;
            }
            window.location.assign(next); // โหลดใหม่ทั้งหน้า ให้ทุกส่วนเห็น session
          },
        });

        const width = Math.max(200, Math.min(400, Math.floor(box.current.offsetWidth)));
        window.google.accounts.id.renderButton(box.current, {
          theme: isDark() ? "filled_black" : "outline",
          size: "large",
          shape: "pill",
          text: mode === "register" ? "signup_with" : "signin_with",
          logo_alignment: "center",
          locale: "th",
          width,
        });
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("failed");
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, mode, next]);

  if (!clientId) return null;

  return (
    <div className="relative min-h-11">
      <div ref={box} className="flex w-full justify-center [color-scheme:normal]" />
      {status === "loading" && <div className="absolute inset-0 animate-pulse rounded-full bg-bg-2" />}
      {status === "signing" && (
        <div className="absolute inset-0 grid place-items-center rounded-full bg-card/90 text-sm font-medium">กำลังเข้าสู่ระบบ...</div>
      )}
      {status === "failed" && (
        <p className="text-center text-sm text-bad">โหลดปุ่ม Google ไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง</p>
      )}
    </div>
  );
}
