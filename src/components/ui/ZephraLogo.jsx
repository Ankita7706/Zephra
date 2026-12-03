import React from 'react';

/**
 * Custom Zephra vector mark: Pine (#00311e) square with #AAB883 acoustic-wave arcs & #fef7e5 Z-bolt.
 */
export default function ZephraLogo({ size = 40, showText = false, theme = 'dark' }) {
  const textColor = theme === 'dark' ? 'text-[#fef7e5]' : 'text-[#00311e]';
  const subColor = theme === 'dark' ? 'text-[#AAB883]' : 'text-[#335441]';

  return (
    <div className="inline-flex items-center gap-3">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 rounded-lg border-2 border-[#00311e] bg-[#00311e]"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="6" fill="#00311e" />
        {/* Acoustic wave arcs in #AAB883 sage */}
        <path
          d="M10.5 27C7.8 23.2 7.8 16.8 10.5 13"
          stroke="#AAB883"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M29.5 13C32.2 16.8 32.2 23.2 29.5 27"
          stroke="#AAB883"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* High-contrast #fef7e5 Z-bolt */}
        <path
          d="M15.5 13.5H24.5L16.5 20H24.5L15.5 27"
          stroke="#fef7e5"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showText && (
        <div>
          <span className={`font-display block text-lg font-extrabold tracking-tight leading-none ${textColor}`}>
            ZEPHRA
          </span>
          <span className={`mt-0.5 block text-[11px] font-bold tracking-wide ${subColor}`}>
            Detect the invisible.
          </span>
        </div>
      )}
    </div>
  );
}
