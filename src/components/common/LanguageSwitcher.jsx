import React from 'react';
import { useTranslation } from 'react-i18next';

export default function LanguageSwitcher({ compact = false }) {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'hi';

  const setLang = (code) => {
    i18n.changeLanguage(code);
  };

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className="inline-flex items-center rounded-xl border border-kp-border bg-kp-elevated p-0.5 text-xs font-semibold"
    >
      <button
        type="button"
        onClick={() => setLang('hi')}
        className={`rounded-lg transition ${compact ? 'px-2 py-1' : 'px-2.5 py-1.5'} ${
          lang === 'hi'
            ? 'bg-kp-brand text-white dark:text-[#0E1B13] shadow-sm'
            : 'text-kp-muted hover:text-kp-text'
        }`}
      >
        हिन्दी
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`rounded-lg transition ${compact ? 'px-2 py-1' : 'px-2.5 py-1.5'} ${
          lang === 'en'
            ? 'bg-kp-brand text-white dark:text-[#0E1B13] shadow-sm'
            : 'text-kp-muted hover:text-kp-text'
        }`}
      >
        English
      </button>
    </div>
  );
}
