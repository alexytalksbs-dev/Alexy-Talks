import React from 'react';

export const CUSTOM_LOGO_STORAGE_KEY = 'alexy_talks_custom_logo_dataurl';

interface AlexyLogoProps {
  customLogoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export const AlexyLogo: React.FC<AlexyLogoProps> = ({
  customLogoUrl,
  size = 'md',
  showWordmark = true,
}) => {
  const iconSizes = {
    sm: 'w-9 h-9',
    md: 'w-11 h-11',
    lg: 'w-16 h-16',
  };

  const titleSizes = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-3xl',
  };

  return (
    <div className="flex items-center gap-3 select-none shrink-0">
      {customLogoUrl ? (
        <img
          src={customLogoUrl}
          alt="Alexy Talks"
          referrerPolicy="no-referrer"
          className={`${iconSizes[size]} rounded-xl object-contain bg-[#100C53] border border-[#F6C52A]/40 p-1`}
        />
      ) : (
        <div
          className={`${iconSizes[size]} rounded-xl bg-[#100C53] border border-[#F6C52A]/50 flex items-center justify-center shadow-lg shadow-black/25 shrink-0`}
        >
          <svg
            viewBox="0 0 48 48"
            className="w-7/10 h-7/10"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M8 14C8 10.6863 10.6863 8 14 8H34C37.3137 8 40 10.6863 40 14V27C40 30.3137 37.3137 33 34 33H22L13 40V33H14C10.6863 33 8 30.3137 8 27V14Z"
              stroke="#F6C52A"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M17.5 25.5L22.6 14.5H25.4L30.5 25.5M19.8 21.8H28.2"
              stroke="#F6C52A"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {showWordmark && (
        <span
          className={`font-display-italic ${titleSizes[size]} text-[#F6C52A] tracking-tight whitespace-nowrap`}
        >
          Alexy Talks
        </span>
      )}
    </div>
  );
};
