import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (!toasts.length) return null;

  const bgMap = {
    success: 'bg-[#AAB883] text-[#00311e]',
    error: 'bg-[#335441] text-[#fef7e5]',
    info: 'bg-[#00311e] text-[#fef7e5]',
  };

  const iconMap = {
    success: <CheckCircle2 className="h-4 w-4 shrink-0" />,
    error: <AlertCircle className="h-4 w-4 shrink-0" />,
    info: <Info className="h-4 w-4 shrink-0" />,
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-3 rounded-xl border-2 border-[#335441] p-3.5 nb-shadow ${
            bgMap[t.variant] || bgMap.info
          }`}
        >
          <div className="mt-0.5">{iconMap[t.variant] || iconMap.info}</div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-extrabold">{t.title}</p>
            {t.description && <p className="mt-0.5 text-xs font-medium opacity-90">{t.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="rounded-lg border-2 border-[#335441] bg-[#fef7e5] p-1 text-[#00311e] hover:bg-[#AAB883]"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
