import React from 'react';
import { useTranslation } from 'react-i18next';
import { BRAND } from '../../lib/brand';

export default function BrandLogo({
  size = 'md',
  showTagline = false,
  showBusiness = false,
  variant = 'default'
}) {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const isLight = variant === 'light';
  const dim = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-11 h-11' : 'w-10 h-10';

  return (
    <div className="inline-flex items-center gap-2.5 select-none min-w-0">
      <div
        className={`${dim} rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
          isLight
            ? 'bg-white/15 border border-white/25'
            : 'bg-[#059669] dark:bg-[#10B981]'
        }`}
      >
        {/* Agricultural navigation mark: crop field furrows + directional compass leaf */}
        <svg viewBox="0 0 40 40" className="w-[68%] h-[68%]" fill="none" aria-hidden="true">
          <path d="M6 28C11 19 18 13 33 10C30 22 24 28 14 31L6 28Z" fill={isLight ? '#A7F3D0' : '#FFFFFF'} />
          <path d="M9 27C15 21 22 17 29 14" stroke={isLight ? '#064E3B' : '#059669'} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M12 31C18 27 24 25 32 25" stroke={isLight ? '#6EE7B7' : '#D1FAE5'} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M27 8L34 10L31 16" stroke={isLight ? '#FFFFFF' : '#FFFFFF'} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="leading-tight min-w-0">
        <div
          className={`font-display font-extrabold tracking-tight flex items-baseline gap-1.5 ${
            isLight ? 'text-white' : 'text-kp-text'
          }`}
        >
          <span className={size === 'lg' ? 'text-xl' : 'text-base'}>{BRAND.productName}</span>
          {showBusiness && (
            <span
              className={`hidden sm:inline text-[11px] font-medium truncate ${
                isLight ? 'text-emerald-100' : 'text-kp-muted'
              }`}
            >
              {isHi ? BRAND.businessNameHi : BRAND.businessName}
            </span>
          )}
        </div>
        {showTagline && (
          <p
            className={`text-[10.5px] font-medium truncate ${
              isLight ? 'text-emerald-100/85' : 'text-kp-muted'
            }`}
          >
            {isHi ? BRAND.taglineHi : BRAND.tagline}
          </p>
        )}
      </div>
    </div>
  );
}
