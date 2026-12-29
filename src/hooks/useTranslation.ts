import { useApp } from '../context/AppContext';

export function useTranslation() {
  const { language, setLanguage, t } = useApp();
  return { language, setLanguage, t };
}
