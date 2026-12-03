import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#00311e]/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className={`w-full ${maxWidth} rounded-2xl border-2 border-[#335441] bg-white nb-shadow-lg`}>
        <div className="flex items-start justify-between gap-4 rounded-t-[14px] border-b-2 border-[#335441] bg-[#00311e] px-5 py-4 text-[#fef7e5]">
          <div>
            <h2 id="modal-title" className="font-display text-lg font-extrabold text-[#fef7e5]">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs font-bold text-[#AAB883]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="nb-btn flex h-8 w-8 items-center justify-center bg-[#fef7e5] text-[#00311e]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
