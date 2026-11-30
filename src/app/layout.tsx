import type { Metadata } from "next";
import { Noto_Sans_JP, Noto_Sans_Thai } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { getSession } from "@/lib/auth";

const thai = Noto_Sans_Thai({ subsets: ["thai", "latin"], variable: "--font-noto-thai", weight: ["400", "500", "600", "700", "800"] });
const jp = Noto_Sans_JP({ subsets: ["latin"], variable: "--font-noto-jp", weight: ["400", "500", "700", "800"], preload: false });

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
      className={`${thai.variable} ${jp.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans">
        <Navbar />
        <main>{children}</main>
        <footer className="container-x py-10 text-center text-xs text-muted">
          <span className="jp">頑張って！</span> · Nihongo Go © {new Date().getFullYear()}
        </footer>
      </body>
    </html>
  );
}
