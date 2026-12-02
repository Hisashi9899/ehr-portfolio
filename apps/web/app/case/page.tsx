import Link from "next/link";

export default function CasePage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <Link href="/" className="text-xs text-muted underline underline-offset-4">← デモへ</Link>
      <p className="mt-6 text-xs uppercase tracking-[0.24em] text-accent">Case Study</p>
      <h1 className="mt-2 text-2xl font-bold">朝の1〜2時間を、10分の確認に。</h1>

      <section className="mt-8 rounded-xl border border-white/10 bg-panel p-6">
        <h2 className="text-sm font-bold text-muted">BEFORE — 6:30</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          オーダー、申し送りノート、リハビリパス、カルテ。同じ患者の情報が4つの媒体に分かれ、
          看護師は前残業で1〜2時間かけて今日の予定と注意点を手でまとめていました。
        </p>
      </section>

      <section className="mt-4 rounded-xl border border-accent/30 bg-panel p-6">
        <h2 className="text-sm font-bold text-accent">AFTER — 1画面</h2>
        <p className="mt-2 text-sm leading-relaxed">
          必要な情報を自動で収集し、根拠つきで要約。注意フラグ、今日のスケジュール、Drに聞くこと、
          看護記録の下書きまで1画面に。記録は自動で書き換えず、人が確認して署名します。
        </p>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-bold uppercase tracking-widest text-accent">これは一例です</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          全ての施設に最適な電子カルテは存在しません。これは「朝の情報収集」という痛みに
          フォーカスした参照実装（合成データ）です。実際の開発では、現場を見て、その施設の形に作ります。
        </p>
      </section>
    </main>
  );
}
