import React from 'react';

interface AwasrLogoProps {
  variant?: 'icon' | 'compact' | 'full' | 'light';
  className?: string;
}

export const AwasrLogo: React.FC<AwasrLogoProps> = ({ variant = 'compact', className = '' }) => {
  if (variant === 'icon') {
    return (
      <div className={`inline-flex shrink-0 items-center rounded-xl bg-white/85 px-2 py-1 shadow-2xs border border-white/90 ${className}`}>
        <img
          src="/awasr-logo.png"
          alt="AWASR"
          className="h-4.5 w-auto object-contain"
        />
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className={`inline-flex items-center gap-2 ${className}`}>
        <img
          src="/awasr-logo.png"
          alt="AWASR"
          className="h-6.5 w-auto object-contain"
        />
        <span className="rounded-md bg-[#74158C]/10 px-1.5 py-0.5 text-[9px] font-extrabold tracking-[0.14em] text-[#74158C] uppercase">
          Field GIS
        </span>
      </div>
    );
  }

  if (variant === 'light') {
    return (
      <div className={`inline-flex items-center gap-3 ${className}`}>
        <div className="rounded-xl bg-white/95 px-3 py-1.5 shadow-sm">
          <img
            src="/awasr-logo.png"
            alt="AWASR"
            className="h-7 w-auto object-contain"
          />
        </div>
        <span className="text-[10.5px] font-bold tracking-[0.18em] uppercase text-[#5EEAD4]">
          Field GIS • Oman
        </span>
      </div>
    );
  }

  return (
    <div className={`inline-flex flex-col items-start gap-1 ${className}`}>
      <img
        src="/awasr-logo.png"
        alt="AWASR Oman"
        className="h-9 w-auto object-contain"
      />
      <div className="text-[10.5px] font-bold tracking-[0.18em] uppercase text-[#009CA6]">
        Field GIS • Oman
      </div>
    </div>
  );
};
