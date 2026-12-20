import type { ThemeDefinition } from '../types/study';

export const THEMES: ThemeDefinition[] = [
  {
    id: 'obsidian',
    name: 'Obsidian',
    background: '#0f0f0f',
    backgroundGradient: 'radial-gradient(ellipse 80% 55% at 50% -10%, rgba(168, 85, 247, 0.14), transparent 70%), radial-gradient(ellipse 60% 45% at 85% 95%, rgba(236, 72, 153, 0.08), transparent 65%)',
    surface: 'rgba(12, 16, 26, 0.58)',
    surfaceHover: 'rgba(20, 26, 40, 0.68)',
    surfaceActive: 'rgba(255, 255, 255, 0.16)',
    border: 'rgba(255, 255, 255, 0.14)',
    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(255, 255, 255, 0.80)',
    textMuted: 'rgba(255, 255, 255, 0.62)',
    primaryBtnBg: '#FFFFFF',
    primaryBtnText: '#0F0F0F',
    accent: '#A855F7',
    accentSecondary: '#EC4899',
    navBg: 'rgba(10, 14, 22, 0.72)',
    flipCardBg: 'rgba(18, 22, 32, 0.92)',
    flipCardTopBg: 'rgba(24, 29, 42, 0.94)',
    flipDivider: 'rgba(0, 0, 0, 0.65)',
    swatch: 'linear-gradient(135deg, #0f0f0f 40%, #a855f7 100%)',
  },
  {
    id: 'carbon',
    name: 'Saf Siyah (OLED)',
    background: '#000000',
    backgroundGradient: 'none',
    surface: 'rgba(255, 255, 255, 0.06)',
    surfaceHover: 'rgba(255, 255, 255, 0.1)',
    surfaceActive: 'rgba(255, 255, 255, 0.14)',
    border: 'rgba(255, 255, 255, 0.12)',
    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(255, 255, 255, 0.68)',
    textMuted: 'rgba(255, 255, 255, 0.42)',
    primaryBtnBg: '#FFFFFF',
    primaryBtnText: '#000000',
    accent: '#E4E4E7',
    accentSecondary: '#A1A1AA',
    navBg: 'rgba(0, 0, 0, 0.72)',
    flipCardBg: '#121212',
    flipCardTopBg: '#181818',
    flipDivider: 'rgba(0, 0, 0, 0.8)',
    swatch: 'linear-gradient(135deg, #000000 50%, #3f3f46 100%)',
  },
  {
    id: 'midnight',
    name: 'Gece Yarısı',
    background: '#080e1a',
    backgroundGradient: 'radial-gradient(ellipse 85% 60% at 50% -5%, rgba(56, 189, 248, 0.18), transparent 70%), radial-gradient(ellipse 50% 45% at 15% 90%, rgba(99, 102, 241, 0.14), transparent 65%)',
    surface: 'rgba(8, 14, 26, 0.62)',
    surfaceHover: 'rgba(14, 24, 44, 0.72)',
    surfaceActive: 'rgba(56, 189, 248, 0.24)',
    border: 'rgba(148, 163, 184, 0.20)',
    textPrimary: '#F8FAFC',
    textSecondary: 'rgba(226, 232, 240, 0.82)',
    textMuted: 'rgba(186, 204, 224, 0.68)',
    primaryBtnBg: '#F8FAFC',
    primaryBtnText: '#080E1A',
    accent: '#38BDF8',
    accentSecondary: '#6366F1',
    navBg: 'rgba(8, 14, 26, 0.68)',
    flipCardBg: '#111c30',
    flipCardTopBg: '#16243d',
    flipDivider: 'rgba(2, 6, 16, 0.65)',
    swatch: 'linear-gradient(135deg, #080e1a 35%, #38bdf8 100%)',
  },
  {
    id: 'twilight',
    name: 'Alacakaranlık',
    background: '#130c1f',
    backgroundGradient: 'radial-gradient(ellipse 80% 55% at 25% 10%, rgba(168, 85, 247, 0.22), transparent 65%), radial-gradient(ellipse 70% 50% at 80% 85%, rgba(236, 72, 153, 0.18), transparent 65%)',
    surface: 'rgba(255, 255, 255, 0.075)',
    surfaceHover: 'rgba(255, 255, 255, 0.12)',
    surfaceActive: 'rgba(236, 72, 153, 0.2)',
    border: 'rgba(216, 180, 254, 0.16)',
    textPrimary: '#FAF5FF',
    textSecondary: 'rgba(243, 232, 255, 0.75)',
    textMuted: 'rgba(216, 180, 254, 0.55)',
    primaryBtnBg: '#FAF5FF',
    primaryBtnText: '#130C1F',
    accent: '#C084FC',
    accentSecondary: '#F472B6',
    navBg: 'rgba(19, 12, 31, 0.68)',
    flipCardBg: '#201533',
    flipCardTopBg: '#281b40',
    flipDivider: 'rgba(10, 4, 20, 0.6)',
    swatch: 'linear-gradient(135deg, #2e1065 25%, #ec4899 100%)',
  },
  {
    id: 'forest',
    name: 'Zümrüt Orman',
    background: '#091412',
    backgroundGradient: 'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(16, 185, 129, 0.16), transparent 68%), radial-gradient(ellipse 60% 45% at 85% 90%, rgba(20, 184, 166, 0.1), transparent 65%)',
    surface: 'rgba(167, 243, 208, 0.07)',
    surfaceHover: 'rgba(167, 243, 208, 0.12)',
    surfaceActive: 'rgba(16, 185, 129, 0.2)',
    border: 'rgba(110, 231, 183, 0.15)',
    textPrimary: '#ECFDF5',
    textSecondary: 'rgba(209, 250, 229, 0.74)',
    textMuted: 'rgba(110, 231, 183, 0.52)',
    primaryBtnBg: '#ECFDF5',
    primaryBtnText: '#091412',
    accent: '#10B981',
    accentSecondary: '#2DD4BF',
    navBg: 'rgba(9, 20, 18, 0.68)',
    flipCardBg: '#102420',
    flipCardTopBg: '#152e29',
    flipDivider: 'rgba(3, 12, 10, 0.65)',
    swatch: 'linear-gradient(135deg, #091412 35%, #10b981 100%)',
  },
  {
    id: 'amber',
    name: 'Kızıl Kahve',
    background: '#16110e',
    backgroundGradient: 'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(245, 158, 11, 0.14), transparent 68%), radial-gradient(ellipse 60% 45% at 80% 92%, rgba(234, 88, 12, 0.1), transparent 65%)',
    surface: 'rgba(254, 243, 199, 0.07)',
    surfaceHover: 'rgba(254, 243, 199, 0.12)',
    surfaceActive: 'rgba(245, 158, 11, 0.18)',
    border: 'rgba(253, 230, 138, 0.14)',
    textPrimary: '#FFFBEB',
    textSecondary: 'rgba(254, 243, 199, 0.72)',
    textMuted: 'rgba(253, 230, 138, 0.48)',
    primaryBtnBg: '#FFFBEB',
    primaryBtnText: '#16110E',
    accent: '#F59E0B',
    accentSecondary: '#FB923C',
    navBg: 'rgba(22, 17, 14, 0.68)',
    flipCardBg: '#241b16',
    flipCardTopBg: '#2d221c',
    flipDivider: 'rgba(10, 6, 4, 0.65)',
    swatch: 'linear-gradient(135deg, #16110e 35%, #f59e0b 100%)',
  },
  {
    id: 'paper',
    name: 'Aydınlık Kâğıt',
    isLight: true,
    background: '#F4F4F6',
    backgroundGradient: 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(168, 85, 247, 0.09), transparent 70%), radial-gradient(ellipse 60% 45% at 90% 95%, rgba(56, 189, 248, 0.08), transparent 65%)',
    surface: 'rgba(15, 23, 42, 0.055)',
    surfaceHover: 'rgba(15, 23, 42, 0.095)',
    surfaceActive: 'rgba(15, 23, 42, 0.12)',
    border: 'rgba(15, 23, 42, 0.11)',
    textPrimary: '#111114',
    textSecondary: 'rgba(17, 17, 20, 0.68)',
    textMuted: 'rgba(17, 17, 20, 0.46)',
    primaryBtnBg: '#111114',
    primaryBtnText: '#FFFFFF',
    accent: '#9333EA',
    accentSecondary: '#DB2777',
    navBg: 'rgba(244, 244, 246, 0.78)',
    flipCardBg: '#FFFFFF',
    flipCardTopBg: '#F8F8FA',
    flipDivider: 'rgba(17, 17, 20, 0.14)',
    swatch: 'linear-gradient(135deg, #f4f4f6 45%, #9333ea 100%)',
  },
];

export function getThemeById(id: string): ThemeDefinition {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export const SUBJECT_COLORS = [
  '#A855F7',
  '#EC4899',
  '#38BDF8',
  '#10B981',
  '#F59E0B',
  '#F43F5E',
  '#6366F1',
  '#14B8A6',
];

export const STUDY_QUOTES: Array<{ text: string; author?: string }> = [
  { text: 'İlerlemenin sırrı başlamaktır.', author: 'Mark Twain' },
  { text: 'Küçük günlük disiplinler, zamanla olağanüstü sonuçlar doğurur.' },
  { text: 'Bir seferde yalnızca tek bir odak bloğuna sadık kal.' },
  { text: 'Sessizce çalış, sonuçlar senin yerine konuşsun.' },
  { text: 'Mükemmel anı bekleme; şu anki 25 dakika yeterlidir.' },
  { text: 'Derin odak, modern dünyanın süper gücüdür.' },
  { text: 'Her biten oturum, zihnini bir adım daha berraklaştırır.' },
  { text: 'Düzenli mola veren zihin, daha uzun süre keskin kalır.' },
  { text: 'Zor görünen konular, parçalandığında sadece alışkanlık meselesidir.' },
  { text: 'Bugün ektiğin odak dakikaları, yarınki başarının sessiz temelidir.' },
  { text: 'Disiplin, motivasyonun bittiği yerde devreye girer.' },
  { text: 'Kendine verdiğin sözleri tutmak en güçlü özgüven kaynağıdır.' },
  { text: 'Bir saatlik derin çalışma, dört saatlik dağınık çabadan değerlidir.' },
  { text: 'Sabırla tekrar edilen her bilgi kalıcı ustalığa dönüşür.' },
  { text: 'Dikkati korumak, zamanı korumaktır.' },
  { text: 'Yavaş ilerlemekten korkma; durmaktan kork.' },
  { text: 'Kar taneleri gibi küçük çabalar birikince dağı kaplar.' },
  { text: 'Başlamak işin yarısıdır; devam etmek ise ustalığın tamamı.' },
  { text: 'Odaklandığın her an, gelecekteki kendine bıraktığın bir hediyedir.' },
  { text: 'En uzun yolculuklar bile tek bir dikkatli adımla başlar.' },
];

export const STUDY_QUOTES_EN: Array<{ text: string; author?: string }> = [
  { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { text: 'Small daily disciplines compound into extraordinary results.' },
  { text: 'Commit to just one uninterrupted block of focus at a time.' },
  { text: 'Work quietly and let your results speak for themselves.' },
  { text: 'Do not wait for the perfect moment; these 25 minutes are enough.' },
  { text: 'Deep focus is the superpower of the modern world.' },
  { text: 'Every finished session sharpens your mind a little more.' },
  { text: 'A mind that rests regularly stays focused longer.' },
  { text: 'Hard topics become easy habits once you break them into blocks.' },
  { text: 'Focus minutes planted today become the quiet foundation of tomorrow.' },
  { text: 'Discipline takes over when motivation fades.' },
  { text: 'Keeping promises to yourself builds lasting confidence.' },
  { text: 'One hour of deep work beats four hours of scattered effort.' },
  { text: 'Patient repetition turns knowledge into mastery.' },
  { text: 'Guarding your attention means guarding your time.' },
  { text: 'Do not fear moving slowly; fear standing still.' },
  { text: 'Like snowflakes, small efforts gather to cover the mountain.' },
  { text: 'Starting is half the journey; continuing is mastery.' },
  { text: 'Every focused minute is a gift to your future self.' },
  { text: 'Even the longest journey begins with a single mindful step.' },
];

const LAST_QUOTE_KEY = 'timer_last_quote_idx_v1';

export function pickNextLaunchQuoteIndex(total: number, storage?: Pick<Storage, 'getItem' | 'setItem'>): number {
  if (total <= 1) return 0;
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  let lastIdx = -1;
  try {
    const raw = store?.getItem(LAST_QUOTE_KEY);
    if (raw !== null && raw !== undefined) {
      const parsed = parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed < total) {
        lastIdx = parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }

  const candidates: number[] = [];
  for (let i = 0; i < total; i += 1) {
    if (i !== lastIdx) candidates.push(i);
  }
  const nextIdx = candidates[Math.floor(Math.random() * candidates.length)];

  try {
    store?.setItem(LAST_QUOTE_KEY, String(nextIdx));
  } catch {
    // Ignore storage write errors
  }
  return nextIdx;
}
