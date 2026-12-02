"use client";

import { useState } from "react";

export default function CitationText({ source, snippet }: { source: string; snippet: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="inline">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-xs text-accent underline underline-offset-2 hover:text-white"
      >
        {source}
      </button>
      {open && <span className="ml-1 rounded bg-white/10 px-1.5 py-0.5 text-xs text-muted">「{snippet}」</span>}
    </span>
  );
}
