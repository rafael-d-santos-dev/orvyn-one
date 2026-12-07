import React from 'react';

export interface OrvynBrandMarkProps {
  className?: string;
}

/**
 * Custom ORVYN split-ring emblem matching the laser-etched medallion on the ORVYN ONE earcup.
 */
export const OrvynBrandMark: React.FC<OrvynBrandMarkProps> = ({ className = 'h-5 w-5' }) => {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8.9 7.8A10.5 10.5 0 0 1 23.1 7.8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M23.1 24.2A10.5 10.5 0 0 1 8.9 24.2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="2.1" fill="#e11d2a" />
    </svg>
  );
};

export default OrvynBrandMark;
