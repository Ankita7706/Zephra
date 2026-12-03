import React from 'react';
import { FlaskConical } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function PageContainer({ children }) {
  const { demoMode, selectedPlant } = useApp();

  return (
    <main className="nb-dots flex-1 overflow-y-auto px-4 py-5 sm:px-6">
      <div className="mx-auto max-w-7xl space-y-5">
        {demoMode && (
          <div
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#335441] bg-[#00311e] px-4 py-2.5 text-xs font-medium text-[#335441] nb-shadow"
            role="status"
          >
            <div className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 shrink-0 text-[#335441]" aria-hidden="true" />
              <span>
                <strong className="font-extrabold">Demo Mode Active:</strong> Displaying clearly labelled{' '}
                <strong className="font-bold">Demo Data</strong> and{' '}
                <strong className="font-bold">Illustrative Estimates</strong> for{' '}
                <span className="font-bold underline">{selectedPlant.name}</span>. No live hardware telemetry is connected.
              </span>
            </div>
          </div>
        )}
        {children}
      </div>
    </main>
  );
}
