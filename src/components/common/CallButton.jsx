import React from 'react';
import { Phone, Copy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatPhoneDisplay, getTelHref } from '../../utils/phone';
import { useToast } from '../../contexts/ToastContext';

/**
 * Reusable CallButton implementing <a href="tel:+91XXXXXXXXXX">.
 * On desktop, also supports quick copy-to-clipboard fallback.
 * Never claims the call was placed automatically.
 */
export default function CallButton({
  phone,
  label,
  variant = 'primary',
  size = 'md',
  showNumber = false,
  className = ''
}) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const telHref = getTelHref(phone);
  const displayNum = formatPhoneDisplay(phone);

  if (!telHref) return null;

  const copyFallback = (e) => {
    e.stopPropagation();
    e.preventDefault();
    navigator.clipboard?.writeText(telHref.replace('tel:', '')).then(() => {
      showToast(`${t('common.copied')}: ${displayNum}`, 'info');
    });
  };

  const sizeClass =
    size === 'lg'
      ? 'px-5 py-3.5 text-base min-h-[52px]'
      : size === 'sm'
      ? 'px-2.5 py-1.5 text-xs min-h-[34px]'
      : 'px-3.5 py-2 text-sm min-h-[42px]';

  const variantClass =
    variant === 'secondary'
      ? 'bg-kp-soft text-kp-primary dark:text-kp-brand border border-kp-brand/30 hover:bg-kp-brand/15'
      : variant === 'ghost'
      ? 'text-kp-brand hover:bg-kp-soft'
      : 'bg-kp-brand text-white dark:text-[#0E1B13] hover:bg-kp-brandHover';

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <a
        href={telHref}
        onClick={(e) => e.stopPropagation()}
        title={`${t('common.dialerHint')} (${displayNum})`}
        className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] ${sizeClass} ${variantClass}`}
      >
        <Phone className={size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'} />
        <span>{label || t('common.callNow')}</span>
        {showNumber && <span className="opacity-90 font-normal hidden sm:inline">{displayNum}</span>}
      </a>
      {size !== 'lg' && (
        <button
          type="button"
          onClick={copyFallback}
          title={`${t('common.copyNumber')}: ${displayNum}`}
          aria-label={`${t('common.copyNumber')} ${displayNum}`}
          className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-kp-border text-kp-muted hover:text-kp-text hover:bg-kp-elevated transition"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
      )}
    </span>
  );
}
