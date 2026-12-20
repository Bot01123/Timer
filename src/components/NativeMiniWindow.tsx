import { Pause, Play, RotateCcw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import type { MiniTimerStatusPayload } from '../types/study';
import { UI_TEXT } from '../utils/i18n';

const DRAG_STYLE = { WebkitAppRegion: 'drag' } as CSSProperties;
const NO_DRAG_STYLE = { WebkitAppRegion: 'no-drag' } as CSSProperties;

export function NativeMiniWindow() {
  const [state, setState] = useState<MiniTimerStatusPayload>({
    formatted: '25:00',
    isRunning: false,
    modeLabel: 'Timer',
    subjectName: 'Matematik',
    subjectColor: '#A855F7',
    isClock: false,
    language: 'tr',
  });

  useEffect(() => {
    // Transparent canvas so rounded floating glass card renders cleanly on macOS Spaces
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    const desktop = window.studiesTimerDesktop;
    if (!desktop?.onMiniState) return;
    const unsubscribe = desktop.onMiniState((payload) => {
      if (payload && typeof payload === 'object') {
        setState((prev) => ({ ...prev, ...payload }));
      }
    });
    return () => {
      unsubscribe?.();
    };
  }, []);

  const lang = state.language === 'en' ? 'en' : 'tr';
  const t = UI_TEXT[lang].mini;

  const handleToggleRun = () => {
    window.studiesTimerDesktop?.sendCommand?.('toggle-run');
  };

  const handleReset = () => {
    window.studiesTimerDesktop?.sendCommand?.('reset');
  };

  const handleClose = () => {
    window.studiesTimerDesktop?.setMiniOpen?.(false);
  };

  return (
    <div
      style={DRAG_STYLE}
      className="h-screen w-screen flex flex-col justify-between rounded-2xl border border-white/15 bg-neutral-950/85 backdrop-blur-2xl px-4 py-3 text-white shadow-2xl select-none"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: state.subjectColor || '#A855F7' }}
          />
          <span className="truncate text-xs font-medium text-white/85">
            {state.subjectName}
          </span>
          <span className="shrink-0 text-[10px] text-white/45">
            · {state.modeLabel}
          </span>
        </div>
        <button
          type="button"
          style={NO_DRAG_STYLE}
          onClick={handleClose}
          aria-label={t.close}
          title={t.close}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white/60 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="font-display text-4xl font-semibold tracking-tight tabular-nums leading-none">
          {state.isClock ? '--:--' : state.formatted || '00:00'}
        </div>

        {!state.isClock && (
          <div className="flex items-center gap-1.5 shrink-0" style={NO_DRAG_STYLE}>
            <button
              type="button"
              onClick={handleToggleRun}
              aria-label={state.isRunning ? t.pause : t.start}
              title={state.isRunning ? t.pause : t.start}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-neutral-950 hover:bg-white/90 transition-colors cursor-pointer"
            >
              {state.isRunning ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label={t.reset}
              title={t.reset}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <p className="text-[10px] text-white/40 truncate">{t.allSpacesHint}</p>
    </div>
  );
}
