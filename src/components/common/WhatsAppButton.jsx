import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getWhatsAppHref } from '../../utils/phone';

export default function WhatsAppButton({ phone, message = '', label, size = 'md', className = '' }) {
  const { t } = useTranslation();
  const href = getWhatsAppHref(phone, message);
  if (!href) return null;

  const sizeClass =
    size === 'lg'
      ? 'px-5 py-3.5 text-base min-h-[52px]'
      : size === 'sm'
      ? 'px-2.5 py-1.5 text-xs min-h-[34px]'
      : 'px-3.5 py-2 text-sm min-h-[42px]';

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold border border-[#25D366]/40 bg-[#25D366]/10 text-[#128C43] dark:text-[#4ADE80] hover:bg-[#25D366]/20 transition active:scale-[0.98] ${sizeClass} ${className}`}
    >
      <MessageCircle className={size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'} />
      <span>{label || t('common.whatsapp')}</span>
    </a>
  );
}
