import React from 'react';

interface LogoProps {
  compact?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ compact = false, className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFD600] shadow-sm ring-1 ring-black/5">
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M7 20C7 14 11.5 9.5 17.5 9.5H20.5C24.5 9.5 27.8 12.1 28.9 15.8L30 20C30.3 21.1 29.5 22 28.4 22H8.4C7.6 22 7 21.2 7 20Z"
            fill="#171717"
          />
          <path
            d="M11.6 13.5C12.2 11.9 13.6 11 15.3 11H20.2C22 11 23.6 12.1 24.3 13.8L25 15.5H10.9L11.6 13.5Z"
            fill="#FFD600"
          />
          <circle cx="12.5" cy="22.8" r="3" fill="#171717" stroke="#FFD600" strokeWidth="1.5" />
          <circle cx="24" cy="22.8" r="3" fill="#171717" stroke="#FFD600" strokeWidth="1.5" />
          <path
            d="M16 18.2H20.5L18.4 20.1H21.2"
            stroke="#FFD600"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="flex items-baseline gap-1">
          <span className="text-lg font-extrabold tracking-tight text-[#171717] dark:text-white">
            UZ
          </span>
          <span className="rounded-md bg-[#FFD600] px-1.5 py-0.5 text-sm font-extrabold leading-none tracking-tight text-[#171717]">
            GO
          </span>
        </div>
      )}
    </div>
  );
};
