import type { Metadata } from "next";
import Link from "next/link";
import { getRole } from "@/lib/roles";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rehab EHR — デモ（合成データ）",
  description: "回復期リハビリテーション病棟向け電子カルテの参照実装。合成データのみ。",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const role = getRole();
  return (
    <html lang="ja">
      <body>
        <nav className="sticky top-0 z-20 border-b border-white/10 bg-deep/90 backdrop-blur">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-3">
            <Link href="/" className="text-sm font-bold tracking-widest text-accent">Rehab EHR</Link>
            <div className="flex items-center gap-4 text-sm text-muted">
              <Link href="/" className="hover:text-white">患者一覧</Link>
              <Link href="/case" className="hover:text-white">事例</Link>
              <Link href="/audit" className="hover:text-white">監査ログ</Link>
              {role ? (
                <span className="rounded-full border border-accent/40 px-3 py-0.5 text-[11px] text-accent">{role}</span>
              ) : (
                <Link href="/login" className="hover:text-white">ログイン</Link>
              )}
            </div>
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
