import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { getSession } from "@/lib/auth";

// โหลดฟอนต์จาก Google Fonts ตอน runtime (ไม่ดึงตอน build → build ไม่พังเมื่อเน็ต/Google มีปัญหา)
const FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;800&family=Noto+Sans+Thai:wght@400;500;600;700;800&display=swap";

export const metadata: Metadata = {
  title: { default: "Nihongo Go — เรียนภาษาญี่ปุ่น", template: "%s · Nihongo Go" },
  description: "เรียนภาษาญี่ปุ่นแบบสนุก ด้วยการ์ด เกม และแบบทดสอบ",
};

// สำหรับ guest: อ่าน theme จาก localStorage ก่อน paint (กันจอกระพริบ)
const themeScript = `(function(){try{var d=document.documentElement;if(d.dataset.user==='1')return;var t=JSON.parse(localStorage.getItem('theme')||'null');if(t){if(t.accent)d.dataset.accent=t.accent;if(t.mode)d.dataset.mode=t.mode;}}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await getSession();
  const theme = profile?.theme ?? { accent: "sakura", mode: "system" };

  return (
    <html
      lang="th"
      data-accent={theme.accent}
      data-mode={theme.mode}
      data-user={profile ? "1" : "0"}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={FONTS_URL} />
      </head>
      <body className="font-sans">
        <Navbar />
        <main>{children}</main>
        <footer className="container-x py-10 text-center text-xs text-muted">
          <span className="jp">頑張って！</span> · Nihongo Go © {new Date().getFullYear()} ·{" "}
          <a href="/privacy" className="hover:text-primary">ความเป็นส่วนตัว</a> ·{" "}
          <a href="/terms" className="hover:text-primary">ข้อกำหนด</a>
        </footer>
      </body>
    </html>
  );
}
