import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

export default function TooltipInfo({ term, explanation }) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((v) => !v)}
        className="ml-1 inline-flex items-center text-slate-400 hover:text-cyan-600 focus:outline-none"
        aria-label={`Explain ${term}`}
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-40 mb-2 w-64 -translate-x-1/2 rounded-lg border border-slate-700 bg-slate-900 p-2.5 text-left text-[11px] leading-relaxed text-slate-100 shadow-lg"
        >
          <span className="block font-semibold text-cyan-300">{term}</span>
          <span className="mt-0.5 block text-slate-200">{explanation}</span>
        </span>
      )}
    </span>
  );
}
