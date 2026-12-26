import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useTranslation } from 'react-i18next';

export default function ThemeToggle() {
  const { preference, setPreference } = useTheme();
  const { t } = useTranslation();

  const cycle = () => {
    const order = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(preference) + 1) % order.length];
    setPreference(next);
  };

  const icon =
    preference === 'dark' ? <Moon className="w-4 h-4" /> :
    preference === 'light' ? <Sun className="w-4 h-4" /> :
    <Monitor className="w-4 h-4" />;

  return (
    <button
      type="button"
      onClick={cycle}
      title={`${t('common.theme')}: ${t(`common.${preference}`)}`}
      aria-label={`${t('common.theme')}: ${t(`common.${preference}`)}`}
      className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-kp-border bg-kp-surface text-kp-muted hover:text-kp-text hover:bg-kp-elevated transition"
    >
      {icon}
    </button>
  );
}
