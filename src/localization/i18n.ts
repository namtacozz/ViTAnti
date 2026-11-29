import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import vi from './vi';
import en from './en';
import { mergeLocaleCatalog } from './locale-catalog';

import { DESKTOP_LANGUAGES } from '@/modules/app-shell/desktop-appearance';
import { LOCAL_STORAGE_KEYS } from '@/shared/constants';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    detection: {
      order: ['localStorage', 'navigator'],
      caches: [],
      lookupLocalStorage: LOCAL_STORAGE_KEYS.LANGUAGE,
    },
    supportedLngs: [...DESKTOP_LANGUAGES],
    load: 'currentOnly',
    resources: {
      en: {
        translation: en,
      },
      vi: {
        translation: mergeLocaleCatalog(en, vi),
      },
    },
  });
