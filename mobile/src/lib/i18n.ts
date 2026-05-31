import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'

import th from '../locales/th.json'
import en from '../locales/en.json'
import ko from '../locales/ko.json'

const LANGUAGE_KEY = 'thaimoim_language'

export const SUPPORTED_LANGUAGES = ['th', 'en', 'ko'] as const
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]

export const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  th: 'ภาษาไทย',
  en: 'English',
  ko: '한국어',
}

const initI18n = async () => {
  const savedLang = await AsyncStorage.getItem(LANGUAGE_KEY)
  const defaultLang = (savedLang as SupportedLanguage) ?? 'ko'

  await i18n.use(initReactI18next).init({
    resources: { th: { translation: th }, en: { translation: en }, ko: { translation: ko } },
    lng: defaultLang,
    fallbackLng: 'ko',
    interpolation: { escapeValue: false },
  })
}

export const changeLanguage = async (lang: SupportedLanguage) => {
  await i18n.changeLanguage(lang)
  await AsyncStorage.setItem(LANGUAGE_KEY, lang)
}

initI18n()

export default i18n
