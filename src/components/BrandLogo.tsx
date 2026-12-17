import React, { useState } from 'react';
import appIconImg from '../assets/images/master_word_app_icon_1797523152850.jpg';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'sm', className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const dim =
    size === 'lg'
      ? 'w-24 h-24 rounded-[26px]'
      : size === 'md'
        ? 'w-14 h-14 rounded-2xl'
        : 'w-9 h-9 rounded-xl';

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-[#0E131B] ring-1 ring-amber-400/25 shadow-sm flex items-center justify-center ${dim} ${className}`}
    >
      {!imgFailed ? (
        <img
          src={appIconImg}
          alt="Master Word emblem"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover select-none pointer-events-none"
        />
      ) : (
        <svg viewBox="0 0 64 64" className="w-full h-full p-1.5" aria-hidden="true">
          <polygon
            points="32,6 58,32 32,58 6,32"
            fill="rgba(245,166,35,0.14)"
            stroke="#F5A623"
            strokeWidth="2.5"
          />
          <path
            d="M19 38 V24 L27 32 L32 23 L37 32 L45 24 V38"
            fill="none"
            stroke="#F5A623"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="37" r="3" fill="#10B981" />
        </svg>
      )}
    </div>
  );
};
