import Link from "next/link";

export default function CasePage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/" className="text-xs font-semibold text-brand-strong underline underline-offset-2">← デモへ</Link>

      <div className="mt-4">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-strong">Case Study</p>
        <h1 className="mt-2 text-2xl font-bold text-ink">朝の1〜2時間を、10分の確認に。</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          回復期リハ病棟の朝の情報収集と、看護記録の下書きを自動化する参照実装です。
        </p>
      </div>

      <section className="mt-6 rounded-xl border border-line bg-surface p-6 shadow-card">
        <h2 className="text-sm font-bold text-muted">BEFORE — 6:30 の前残業</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          オーダー、申し送りノート、リハビリパス、カルテ。同じ患者の情報が4つの媒体に分かれ、
          看護師は1〜2時間かけて今日の予定と注意点を手でまとめていました。
        </p>
      </section>

      <section className="mt-4 rounded-xl border border-brand/30 bg-brand-soft/40 p-6 shadow-card">
        <h2 className="text-sm font-bold text-brand-strong">AFTER — 1画面で自動収集・自動下書き</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink">
          必要な情報を自動で収集し、根拠つきで要約。注意フラグ、今日のスケジュール、Drに聞くこと、
          看護記録（SOAP）の下書きまで1画面に。記録は自動で書き換えず、人が確認して署名します。
        </p>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-bold text-ink">これは一例です</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          全ての施設に最適な電子カルテは存在しません。これは「朝の情報収集」という痛みに
          フォーカスした参照実装（合成データ）です。実際の開発では、現場を見て、その施設の形に作ります。
        </p>
      </section>
    </div>
  );
}
