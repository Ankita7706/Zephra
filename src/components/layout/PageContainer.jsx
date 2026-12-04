import React from 'react';
import { FlaskConical } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function PageContainer({ children }) {
  const { demoMode, selectedPlant } = useApp();

  return (
    <main className="nb-dots flex-1 overflow-y-auto px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {demoMode && (
          <div
            className="flex items-center gap-2 rounded-lg border border-[#335441]/30 bg-[#AAB883]/30 px-3.5 py-1.5 text-[11px] font-bold text-[#00311e]"
            role="status"
          >
            <FlaskConical className="h-3.5 w-3.5 shrink-0 text-[#00311e]" aria-hidden="true" />
            <span>Demo Mode • {selectedPlant.shortName} (synthetic data, no live hardware)</span>
          </div>
        )}
        {children}
      </div>
    </main>
  );
}
