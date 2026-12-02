import type { Metadata } from "next";
import { getRole } from "@/lib/roles";
import AppShell from "@/components/AppShell";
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
        <AppShell role={role}>{children}</AppShell>
      </body>
    </html>
  );
}
