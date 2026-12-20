import { Keyboard, X } from 'lucide-react';
import type { AppLanguage } from '../types/study';
import { UI_TEXT } from '../utils/i18n';

interface ShortcutsModalProps {
  isOpen: boolean;
  language: AppLanguage;
  onClose: () => void;
}

const SHORTCUTS_TR = [
  { key: 'Space', label: 'Başlat / Duraklat' },
  { key: 'R', label: 'Zamanlayıcıyı sıfırla' },
  { key: 'F', label: 'Tam ekran odak modu' },
  { key: 'M', label: 'Mini zamanlayıcı penceresi' },
  { key: 'S', label: 'Ortam sesleri mikseri' },
  { key: 'T', label: 'Odak görevleri paneli' },
  { key: '1 – 4', label: 'Zamanlayıcı / Saat / Pomodoro / Kronometre' },
  { key: '?', label: 'Bu kısayol penceresini aç / kapat' },
  { key: 'Esc', label: 'Açık paneli kapat' },
];

const SHORTCUTS_EN = [
  { key: 'Space', label: 'Start / Pause' },
  { key: 'R', label: 'Reset timer' },
  { key: 'F', label: 'Fullscreen focus mode' },
  { key: 'M', label: 'Mini floating timer' },
  { key: 'S', label: 'Ambient sound mixer' },
  { key: 'T', label: 'Focus tasks panel' },
  { key: '1 – 4', label: 'Timer / Clock / Pomodoro / Stopwatch' },
  { key: '?', label: 'Toggle this shortcuts modal' },
  { key: 'Esc', label: 'Close open panel' },
];

export function ShortcutsModal({ isOpen, language, onClose }: ShortcutsModalProps) {
  if (!isOpen) return null;
  const list = language === 'en' ? SHORTCUTS_EN : SHORTCUTS_TR;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={UI_TEXT[language].shortcutsTitle}
        onClick={(e) => e.stopPropagation()}
        className="st-fade-up w-full max-w-sm rounded-2xl border p-6 shadow-2xl space-y-4 backdrop-blur-xl"
        style={{ backgroundColor: 'var(--st-nav-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold flex items-center gap-2">
            <Keyboard className="h-4 w-4" style={{ color: 'var(--st-accent)' }} />
            {UI_TEXT[language].shortcutsTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={UI_TEXT[language].mini.close}
            className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
            style={{ backgroundColor: 'var(--st-surface)', color: 'var(--st-text-secondary)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--st-border)' }}>
          {list.map((sc) => (
            <div key={sc.key} className="flex items-center justify-between py-2.5 text-xs" style={{ borderColor: 'var(--st-border)' }}>
              <span style={{ color: 'var(--st-text-secondary)' }}>{sc.label}</span>
              <kbd
                className="rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium"
                style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
              >
                {sc.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
