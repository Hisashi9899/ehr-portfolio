"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function PatientsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function AuditIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function CaseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  );
}

const NAV = [
  { href: "/", label: "患者一覧", Icon: PatientsIcon },
  { href: "/audit", label: "監査ログ", Icon: AuditIcon },
  { href: "/case", label: "事例", Icon: CaseIcon },
];

const TITLES: Record<string, string> = {
  "/": "患者一覧",
  "/audit": "監査ログ",
  "/case": "事例",
};

export default function AppShell({ role, children }: { role: string | null; children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/login") return <>{children}</>;

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const title = pathname.startsWith("/patients/") ? "患者カルテ" : TITLES[pathname] ?? "Rehab EHR";

  return (
    <div className="min-h-screen">
      {/* サイドバー */}
      <aside className="fixed inset-y-0 left-0 z-30 flex w-60 flex-col bg-brand-deep text-white">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-base font-black">
            R
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold leading-tight">Rehab EHR</div>
            <div className="text-[11px] text-white/50">回復期リハ病棟 · デモ</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive(href) ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon />
              {label}
            </Link>
          ))}
        </nav>

        <div className="space-y-1.5 border-t border-white/10 p-4 text-[11px] text-white/50">
          <div className="flex items-center justify-between">
            <span>ロール</span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-white/80">{role ?? "未ログイン"}</span>
          </div>
          <div>合成データ · 実在患者なし</div>
        </div>
      </aside>

      {/* メイン */}
      <div className="ml-60">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-surface px-6">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-faint">Rehab EHR</span>
            <span className="text-faint">/</span>
            <span className="font-bold text-ink">{title}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-warn-soft px-2.5 py-1 text-[11px] font-semibold text-warn">
              デモ · 合成データ
            </span>
            {role ? (
              <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand-strong">
                {role}
              </span>
            ) : (
              <Link href="/login" className="rounded-full bg-brand px-3 py-1 text-[11px] font-semibold text-white hover:bg-brand-strong">
                ログイン
              </Link>
            )}
          </div>
        </header>
        <main className="px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
