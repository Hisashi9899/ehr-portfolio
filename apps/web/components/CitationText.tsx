"use client";

import { useState } from "react";

export default function CitationText({ source, snippet }: { source: string; snippet: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="inline">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-xs font-medium text-brand-strong underline decoration-brand/40 underline-offset-2 hover:text-brand"
      >
        {source}
      </button>
      {open && (
        <span className="ml-1 rounded bg-brand-soft px-1.5 py-0.5 text-xs text-brand-deep">「{snippet}」</span>
      )}
    </span>
  );
}
