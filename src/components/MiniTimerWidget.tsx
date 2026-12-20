import { Pause, Play, RotateCcw, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { AppLanguage, TimerMode } from '../types/study';
import { UI_TEXT } from '../utils/i18n';
import { formatTimerDisplay } from '../utils/timerLogic';

interface MiniTimerWidgetProps {
  isOpen: boolean;
  mode: TimerMode;
  isRunning: boolean;
  displaySeconds: number;
  subjectName: string;
  subjectColor: string;
  language: AppLanguage;
  onToggleRun: () => void;
  onReset: () => void;
  onClose: () => void;
}

export function MiniTimerWidget({
  isOpen,
  mode,
  isRunning,
  displaySeconds,
  subjectName,
  subjectColor,
  language,
  onToggleRun,
  onReset,
  onClose,
}: MiniTimerWidgetProps) {
  const [pos, setPos] = useState({ x: 24, y: 84 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const t = UI_TEXT[language].mini;

  if (!isOpen) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPos({
      x: Math.max(8, Math.min(window.innerWidth - 230, dragRef.current.origX + dx)),
      y: Math.max(8, Math.min(window.innerHeight - 130, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div
      role="region"
      aria-label={t.label}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{
        left: pos.x,
        top: pos.y,
        backgroundColor: 'var(--st-nav-bg)',
        borderColor: 'var(--st-border)',
        color: 'var(--st-text-primary)',
        backdropFilter: 'blur(20px)',
      }}
      className="fixed z-40 w-[230px] rounded-2xl border p-4 shadow-2xl cursor-grab active:cursor-grabbing select-none"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs truncate" style={{ color: 'var(--st-text-secondary)' }}>
          <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: subjectColor }} />
          <span className="truncate">{subjectName}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="p-1 rounded-full cursor-pointer opacity-70 hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="font-display text-3xl font-semibold tabular-nums tracking-tight mb-3">
        {formatTimerDisplay(displaySeconds, mode === 'clock' || displaySeconds >= 3600)}
      </div>
      {mode !== 'clock' && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleRun}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--st-btn-bg)', color: 'var(--st-btn-text)' }}
          >
            {isRunning ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            <span>{isRunning ? t.pause : t.start}</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            aria-label={t.reset}
            className="flex h-7 w-7 items-center justify-center rounded-full border cursor-pointer"
            style={{ borderColor: 'var(--st-border)', color: 'var(--st-text-secondary)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
