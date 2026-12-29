import React from 'react';
import { RideCategory } from '../types';

interface CarIconProps {
  category: RideCategory;
  className?: string;
}

/**
 * Original stylized vector silhouettes for each UZ GO ride category.
 */
export const CarIcon: React.FC<CarIconProps> = ({ category, className = 'w-14 h-8' }) => {
  const palette: Record<RideCategory, { body: string; accent: string; window: string }> = {
    economy: { body: '#F4F4F5', accent: '#FFD600', window: '#171717' },
    comfort: { body: '#E5E7EB', accent: '#FFD600', window: '#111827' },
    business: { body: '#171717', accent: '#FFD600', window: '#525252' },
    xl: { body: '#27272A', accent: '#FFD600', window: '#71717A' },
    intercity: { body: '#2563EB', accent: '#FFD600', window: '#0F172A' },
  };
  const c = palette[category];

  if (category === 'xl') {
    return (
      <svg viewBox="0 0 80 42" fill="none" className={className} aria-hidden="true">
        <ellipse cx="40" cy="36" rx="34" ry="3.5" fill="rgba(0,0,0,0.12)" />
        <path
          d="M8 25V17.5C8 14.5 10.2 12 13.2 11.5L22 10L29 5H58C61.5 5 64.5 7 66 10.2L70 18.5C71.5 19.3 72.5 21 72.5 23V26.5C72.5 28.4 71 30 69 30H11.5C9.5 30 8 28.4 8 26.5Z"
          fill={c.body}
          stroke="#171717"
          strokeWidth="1.2"
        />
        <rect x="24" y="9" width="13" height="8" rx="2" fill={c.window} />
        <rect x="39" y="9" width="13" height="8" rx="2" fill={c.window} />
        <path d="M54 9H61.5L64.5 17H54V9Z" fill={c.window} />
        <rect x="11" y="21" width="58" height="2.4" rx="1.2" fill={c.accent} />
        <circle cx="22" cy="30" r="5.8" fill="#171717" />
        <circle cx="22" cy="30" r="2.3" fill="#D4D4D8" />
        <circle cx="58" cy="30" r="5.8" fill="#171717" />
        <circle cx="58" cy="30" r="2.3" fill="#D4D4D8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 42" fill="none" className={className} aria-hidden="true">
      <ellipse cx="40" cy="36" rx="33" ry="3.2" fill="rgba(0,0,0,0.12)" />
      <path
        d="M10 25C10 21.5 12 18.8 15.5 18L22.5 16.5L30.5 9.5C32.2 8 34.4 7.2 36.7 7.2H49C51.6 7.2 54 8.3 55.7 10.2L61.2 16.5L67.8 18.2C70.6 18.9 72.5 21.4 72.5 24.3V26.2C72.5 28.3 70.8 30 68.7 30H13.2C11.4 30 10 28.6 10 26.8V25Z"
        fill={c.body}
        stroke={category === 'business' ? '#FFD600' : '#171717'}
        strokeWidth="1.2"
      />
      <path d="M27.5 16.2L32.8 11C33.8 10.1 35 9.6 36.3 9.6H42.5V16.2H27.5Z" fill={c.window} />
      <path d="M44.8 9.6H49.2C50.7 9.6 52.1 10.2 53.1 11.4L57.5 16.2H44.8V9.6Z" fill={c.window} />
      <rect x="13" y="21" width="56" height="2.4" rx="1.2" fill={c.accent} />
      {category === 'intercity' && (
        <rect x="33" y="4.2" width="14" height="3.2" rx="1.6" fill="#FFD600" stroke="#171717" strokeWidth="0.9" />
      )}
      <circle cx="23.5" cy="30" r="5.6" fill="#171717" />
      <circle cx="23.5" cy="30" r="2.2" fill="#E5E7EB" />
      <circle cx="57.5" cy="30" r="5.6" fill="#171717" />
      <circle cx="57.5" cy="30" r="2.2" fill="#E5E7EB" />
    </svg>
  );
};
