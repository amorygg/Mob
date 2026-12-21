import en from './en.json';
import id from './id.json';
import { useGameStore } from '../store/gameStore';

export function useTranslation() {
  const lang = useGameStore((s) => s.lang);
  const dict = lang === 'id' ? id : en;
  return { t: dict, lang };
}
