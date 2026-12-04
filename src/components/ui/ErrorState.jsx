import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl border-2 border-[#335441] bg-[#AAB883] px-6 py-8 text-center text-[#00311e] nb-shadow"
      role="alert"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#335441] bg-[#00311e] text-[#fef7e5]">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-display mt-3 text-base font-extrabold text-[#335441]">{title}</h3>
      {message && <p className="mt-1 max-w-md text-xs font-medium text-[#335441]/80">{message}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="nb-btn mt-4 inline-flex items-center gap-1.5 bg-white px-4 py-2 text-xs font-bold text-[#335441]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}
