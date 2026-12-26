import React from 'react';
import { useTranslation } from 'react-i18next';
import { BRAND } from '../../lib/brand';

export default function BrandLogo({ size = 'md', showTagline = false, showBusiness = false }) {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const dim = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className={`${dim} rounded-xl bg-[#173F2A] dark:bg-[#203027] border border-kp-border/40 flex items-center justify-center shrink-0 shadow-soft`}>
        {/* Agricultural navigation mark: crop field furrows + directional compass leaf */}
        <svg viewBox="0 0 40 40" className="w-[72%] h-[72%]" fill="none" aria-hidden="true">
          <path d="M6 28C11 19 18 13 33 10C30 22 24 28 14 31L6 28Z" fill="#A3D977" />
          <path d="M9 27C15 21 22 17 29 14" stroke="#173F2A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12 31C18 27 24 25 32 25" stroke="#67C587" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M27 8L34 10L31 16" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="leading-tight">
        <div className="font-display font-extrabold tracking-tight text-kp-primary dark:text-kp-text flex items-baseline gap-1.5">
          <span className={size === 'lg' ? 'text-xl' : 'text-base'}>{BRAND.productName}</span>
          {showBusiness && (
            <span className="hidden sm:inline text-[11px] font-medium text-kp-muted">
              {isHi ? BRAND.businessNameHi : BRAND.businessName}
            </span>
          )}
        </div>
        {showTagline && (
          <p className="text-[11px] text-kp-muted font-medium">
            {isHi ? BRAND.taglineHi : BRAND.tagline}
          </p>
        )}
      </div>
    </div>
  );
}
