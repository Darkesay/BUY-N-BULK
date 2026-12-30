import React from 'react';

interface BrandLogoProps {
  variant?: 'dark-bg' | 'light-bg' | 'monochrome-dark' | 'monochrome-light' | 'icon-only';
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandIcon({
  mode = 'color-light',
  className = 'w-9 h-9',
}: {
  mode?: 'color-light' | 'color-dark' | 'mono-dark' | 'mono-light';
  className?: string;
}) {
  const isMonoDark = mode === 'mono-dark';
  const isMonoLight = mode === 'mono-light';
  const isDarkBg = mode === 'color-dark';

  const frameColor = isMonoLight
    ? '#FFFFFF'
    : isMonoDark
      ? '#18231D'
      : isDarkBg
        ? '#FFFFFF'
        : '#123B2A';
  const leafDark = isMonoLight ? '#FFFFFF' : isMonoDark ? '#18231D' : '#2F8F4E';
  const leafLight = isMonoLight ? '#E5E7EB' : isMonoDark ? '#3F4B44' : '#65C466';
  const fieldGold = isMonoLight ? '#FFFFFF' : isMonoDark ? '#18231D' : '#F4B400';
  const fieldGreen = isMonoLight ? '#D1D5DB' : isMonoDark ? '#3F4B44' : '#2F8F4E';

  return (
    <svg
      viewBox="0 0 64 58"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left leaf */}
      <path d="M31 20C29.5 11.5 23 5.5 15.5 4.5C15.5 12 21 19 31 20Z" fill={leafDark} />
      {/* Right leaf */}
      <path d="M32.5 19.5C35.2 11.2 42 6.8 49.5 7.2C48 14.5 41.8 19.2 32.5 19.5Z" fill={leafLight} />
      {/* Inner farmland hills */}
      <path d="M18.5 24.5L51.5 24.5L47.5 36.5L22.5 36.5L18.5 24.5Z" fill={fieldGold} />
      <path
        d="M20.5 30.8C27.5 27.6 37 27.2 49.6 30.8L47.5 36.5H22.5L20.5 30.8Z"
        fill={fieldGreen}
      />
      <path
        d="M21.8 33.8C29.5 31.4 39.2 31.2 48.4 33.8L47.5 36.5H22.5L21.8 33.8Z"
        fill={isDarkBg ? '#123B2A' : isMonoLight ? '#123B2A' : '#123B2A'}
        fillOpacity={isMonoDark || isMonoLight ? '0.2' : '0.45'}
      />
      {/* Cart frame */}
      <path
        d="M5 10H12.5L19.5 38H48.5L54.5 20.5H15.5"
        stroke={frameColor}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 44H47"
        stroke={frameColor}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Wheels */}
      <circle cx="24" cy="50.5" r="4.6" fill={frameColor} />
      <circle cx="44" cy="50.5" r="4.6" fill={frameColor} />
      <circle
        cx="24"
        cy="50.5"
        r="1.9"
        fill={isDarkBg || isMonoLight ? '#123B2A' : '#FFFFFF'}
      />
      <circle
        cx="44"
        cy="50.5"
        r="1.9"
        fill={isDarkBg || isMonoLight ? '#123B2A' : '#FFFFFF'}
      />
    </svg>
  );
}

export function BrandLogo({
  variant = 'light-bg',
  showTagline = false,
  size = 'md',
  className = '',
}: BrandLogoProps) {
  if (variant === 'icon-only') {
    const iconSize = size === 'lg' ? 'w-14 h-12' : size === 'sm' ? 'w-8 h-7' : 'w-10 h-9';
    return <BrandIcon mode="color-light" className={iconSize} />;
  }

  const isDarkBg = variant === 'dark-bg';
  const isMonoDark = variant === 'monochrome-dark';
  const isMonoLight = variant === 'monochrome-light';

  const iconMode = isMonoLight
    ? 'mono-light'
    : isMonoDark
      ? 'mono-dark'
      : isDarkBg
        ? 'color-dark'
        : 'color-light';

  const textColor = isDarkBg || isMonoLight ? 'text-white' : 'text-[#123B2A]';
  const nBg = isMonoLight
    ? 'bg-white text-[#123B2A]'
    : isMonoDark
      ? 'bg-[#18231D] text-white'
      : 'bg-[#F4B400] text-[#123B2A]';
  const taglineColor = isDarkBg || isMonoLight ? 'text-white/80' : 'text-[#52635A]';

  const iconClass = size === 'lg' ? 'w-16 h-14' : size === 'sm' ? 'w-9 h-8' : 'w-11 h-10';
  const wordSize = size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-base' : 'text-xl';
  const nSize = size === 'lg' ? 'text-lg px-2 py-0.5' : size === 'sm' ? 'text-[10px] px-1' : 'text-xs px-1.5 py-0.5';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <BrandIcon mode={iconMode} className={`${iconClass} shrink-0`} />
      <span className="inline-flex flex-col leading-none">
        <span
          className={`inline-flex items-center gap-1.5 font-extrabold tracking-tight ${wordSize} ${textColor}`}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <span>BUY</span>
          <span className={`inline-flex items-center justify-center rounded-[5px] font-extrabold leading-none ${nSize} ${nBg}`}>
            N
          </span>
          <span>BULK</span>
        </span>
        {showTagline && (
          <span className={`mt-1 text-[11px] font-medium tracking-normal ${taglineColor}`}>
            Buy together. Pay less. Waste nothing.
          </span>
        )}
      </span>
    </span>
  );
}
