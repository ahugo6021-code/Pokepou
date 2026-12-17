import React from 'react';

export const SkinTokenIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="skinTokenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#38bdf8" />
        <stop offset="50%" stopColor="#e879f9" />
        <stop offset="100%" stopColor="#facc15" />
      </linearGradient>
    </defs>
    <polygon
      points="12,2 15,8.5 22,9.3 17,14 18.3,21 12,17.5 5.7,21 7,14 2,9.3 9,8.5"
      fill="url(#skinTokenGrad)"
      stroke="#0f172a"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);
