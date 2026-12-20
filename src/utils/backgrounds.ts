import snowyWinterBg from '../assets/images/snowy_winter_bg_1797759048254.jpg';
import mistyForestBg from '../assets/images/misty_forest_bg_1797771192270.jpg';
import auroraNightBg from '../assets/images/aurora_night_bg_1797771194252.jpg';
import rainyWindowBg from '../assets/images/rainy_window_bg_1797771192879.jpg';
import type { AppLanguage, BackgroundId } from '../types/study';

export interface BackgroundOption {
  id: BackgroundId;
  label: Record<AppLanguage, string>;
  image?: string;
  previewGradient: string;
}

export const BACKGROUNDS: BackgroundOption[] = [
  {
    id: 'snow',
    label: { tr: 'Karlı Dağlar', en: 'Snowy Alps' },
    image: snowyWinterBg,
    previewGradient: 'linear-gradient(135deg, #1d2c44 0%, #64748b 100%)',
  },
  {
    id: 'forest',
    label: { tr: 'Sisli Orman', en: 'Misty Forest' },
    image: mistyForestBg,
    previewGradient: 'linear-gradient(135deg, #0c1f1c 0%, #3b5559 100%)',
  },
  {
    id: 'aurora',
    label: { tr: 'Kuzey Işıkları', en: 'Northern Lights' },
    image: auroraNightBg,
    previewGradient: 'linear-gradient(135deg, #0b132b 0%, #10b981 100%)',
  },
  {
    id: 'rainy-window',
    label: { tr: 'Yağmurlu Pencere', en: 'Rainy Window' },
    image: rainyWindowBg,
    previewGradient: 'linear-gradient(135deg, #0f172a 0%, #b45309 100%)',
  },
  {
    id: 'minimal',
    label: { tr: 'Sade Tema', en: 'Minimal Solid' },
    previewGradient: 'linear-gradient(135deg, #0f0f0f 40%, #a855f7 100%)',
  },
];

export function getBackgroundById(id: string): BackgroundOption {
  return BACKGROUNDS.find((b) => b.id === id) ?? BACKGROUNDS[0];
}
