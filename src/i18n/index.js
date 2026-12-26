import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import hi from './locales/hi';
import en from './locales/en';

const savedLang = (() => {
  try {
    const val = localStorage.getItem('kp_lang');
    return val === 'en' || val === 'hi' ? val : 'hi';
  } catch {
    return 'hi';
  }
})();

i18n.use(initReactI18next).init({
  resources: {
    hi: { translation: hi },
    en: { translation: en }
  },
  lng: savedLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false
  }
});

i18n.on('languageChanged', (lng) => {
  try {
    localStorage.setItem('kp_lang', lng);
    document.documentElement.lang = lng;
  } catch {}
});

export default i18n;
