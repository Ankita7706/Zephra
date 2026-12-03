import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingState({ message = 'Loading telemetry...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-500" role="status" aria-live="polite">
      <Loader2 className="h-6 w-6 animate-spin text-cyan-600" aria-hidden="true" />
      <p className="mt-2.5 text-xs font-medium">{message}</p>
    </div>
  );
}
