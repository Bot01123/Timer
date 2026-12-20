import {
  CheckSquare,
  Coffee,
  Maximize2,
  Minimize2,
  Palette,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  AppSettings,
  PomodoroPhase,
  StudyTask,
  SubjectLabel,
  TimerMode,
} from '../types/study';
import { getLocalizedSubjectName, UI_TEXT } from '../utils/i18n';
import { formatTimerDisplay } from '../utils/timerLogic';
import { STUDY_QUOTES, STUDY_QUOTES_EN } from '../utils/themes';
import { TimerDigits } from './TimerDigits';

export type ActiveToolPanel = 'tasks' | 'sound' | 'room' | 'style' | null;

interface TimerStageProps {
  mode: TimerMode;
  onModeChange: (mode: TimerMode) => void;
  isRunning: boolean;
  displaySeconds: number;
  initialDurationSeconds: number;
  pomodoroPhase: PomodoroPhase;
  completedFocusCycles: number;
  laps: number[];
  isFullscreen: boolean;
  isMiniOpen: boolean;
  activeToolPanel: ActiveToolPanel;
  activeSoundCount: number;
  subjects: SubjectLabel[];
  activeSubject: SubjectLabel | undefined;
  activeTask: StudyTask | undefined;
  settings: AppSettings;
  onToggleRun: () => void;
  onReset: () => void;
  onFinishSave: () => void;
  onSkipPhase: () => void;
  onAddLap: () => void;
  onSelectPhase: (phase: PomodoroPhase) => void;
  onChangeTimerDuration: (seconds: number) => void;
  onSelectPomodoroPreset: (focusMinutes: number, shortBreakMinutes: number, longBreakMinutes: number) => void;
  onSelectSubject: (subjectId: string) => void;
  onAddSubject: (name: string) => void;
  quoteIndex: number;
  onToggleToolPanel: (panel: Exclude<ActiveToolPanel, null>) => void;
  onToggleMini: () => void;
  onToggleFullscreen: () => void;
}

const TIMER_PRESETS: Array<{ label: Record<'tr' | 'en', string>; seconds: number }> = [
  { label: { tr: '15 dk', en: '15m' }, seconds: 15 * 60 },
  { label: { tr: '25 dk', en: '25m' }, seconds: 25 * 60 },
  { label: { tr: '45 dk', en: '45m' }, seconds: 45 * 60 },
  { label: { tr: '1 sa', en: '1h' }, seconds: 60 * 60 },
  { label: { tr: '2 sa', en: '2h' }, seconds: 120 * 60 },
];

const POMO_PRESETS: Array<{ label: string; focus: number; shortBreak: number; longBreak: number }> = [
  { label: '25 / 5', focus: 25, shortBreak: 5, longBreak: 15 },
  { label: '50 / 10', focus: 50, shortBreak: 10, longBreak: 20 },
  { label: '90 / 20', focus: 90, shortBreak: 20, longBreak: 30 },
];

export function TimerStage({
  mode,
  onModeChange,
  isRunning,
  displaySeconds,
  initialDurationSeconds,
  pomodoroPhase,
  completedFocusCycles,
  laps,
  isFullscreen,
  isMiniOpen,
  activeToolPanel,
  activeSoundCount,
  subjects,
  activeSubject,
  activeTask,
  settings,
  onToggleRun,
  onReset,
  onFinishSave,
  onSkipPhase,
  onAddLap,
  onSelectPhase,
  onChangeTimerDuration,
  onSelectPomodoroPreset,
  onSelectSubject,
  onAddSubject,
  quoteIndex,
  onToggleToolPanel,
  onToggleMini,
  onToggleFullscreen,
}: TimerStageProps) {
  const [clockNow, setClockNow] = useState(() => new Date());
  const [isAddingSubject, setIsAddingSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');

  useEffect(() => {
    if (mode !== 'clock') return;
    const id = window.setInterval(() => setClockNow(new Date()), 500);
    return () => window.clearInterval(id);
  }, [mode]);

  const clockSeconds = useMemo(() => {
    let h = clockNow.getHours();
    if (!settings.use24HourClock) {
      h = h % 12 || 12;
    }
    return h * 3600 + clockNow.getMinutes() * 60 + clockNow.getSeconds();
  }, [clockNow, settings.use24HourClock]);

  const ampmLabel = useMemo(() => {
    if (mode !== 'clock' || settings.use24HourClock) return undefined;
    return clockNow.getHours() >= 12 ? 'ÖS' : 'ÖÖ';
  }, [mode, settings.use24HourClock, clockNow]);

  const progress = useMemo(() => {
    if (mode === 'clock') return (clockNow.getSeconds() % 60) / 60;
    if (mode === 'stopwatch') return (displaySeconds % 60) / 60;
    if (initialDurationSeconds <= 0) return 0;
    return Math.max(0, Math.min(1, 1 - displaySeconds / initialDurationSeconds));
  }, [mode, displaySeconds, initialDurationSeconds, clockNow]);

  const canEditDuration = mode === 'timer' && !isRunning && displaySeconds === initialDurationSeconds;
  const hasElapsedProgress =
    (mode === 'stopwatch' && displaySeconds > 0) ||
    ((mode === 'timer' || mode === 'pomodoro') && displaySeconds < initialDurationSeconds && displaySeconds > 0);

  const lang = settings.language;
  const st = UI_TEXT[lang].stage;
  const quoteList = lang === 'en' ? STUDY_QUOTES_EN : STUDY_QUOTES;
  const quote = quoteList[quoteIndex % quoteList.length];
  const dateString = clockNow.toLocaleDateString(lang === 'en' ? 'en-US' : 'tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const cycleIndex = completedFocusCycles % Math.max(1, settings.pomodoro.cyclesBeforeLongBreak);

  return (
    <section
      className={`relative z-10 flex w-full flex-col items-center justify-between px-4 sm:px-8 ${
        isFullscreen ? 'min-h-screen py-10' : 'min-h-[calc(100dvh-64px)] py-6 sm:py-8'
      }`}
    >
      {/* Top: Mode Switcher + optional subject / phase controls */}
      <div className="flex flex-col items-center gap-4 w-full max-w-2xl">
        <div
          role="group"
          aria-label="Zamanlayıcı modu"
          className="flex items-center gap-1 rounded-full p-1 border"
          style={{
            backgroundColor: 'var(--st-surface)',
            borderColor: 'var(--st-border)',
            backdropFilter: 'blur(16px)',
          }}
        >
          {(
            [
              { id: 'timer', label: UI_TEXT[lang].modes.timer },
              { id: 'clock', label: UI_TEXT[lang].modes.clock },
              { id: 'pomodoro', label: UI_TEXT[lang].modes.pomodoro },
              { id: 'stopwatch', label: UI_TEXT[lang].modes.stopwatch },
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onModeChange(item.id)}
                className="whitespace-nowrap shrink-0 rounded-full px-3.5 sm:px-4 py-1.5 text-[13px] font-medium transition-all duration-150 cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--st-surface-active)' : 'transparent',
                  color: active ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Pomodoro Phase Switcher */}
        {mode === 'pomodoro' && (
          <div className="flex items-center gap-5 text-[13px]">
            {(
              [
                { id: 'focus', label: UI_TEXT[lang].phases.focus },
                { id: 'shortBreak', label: UI_TEXT[lang].phases.shortBreak },
                { id: 'longBreak', label: UI_TEXT[lang].phases.longBreak },
              ] as const
            ).map((phase) => {
              const active = pomodoroPhase === phase.id;
              return (
                <button
                  key={phase.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectPhase(phase.id)}
                  className="whitespace-nowrap shrink-0 pb-1 font-medium transition-colors cursor-pointer border-b-2"
                  style={{
                    color: active ? 'var(--st-text-primary)' : 'var(--st-text-muted)',
                    borderColor: active ? 'var(--st-accent)' : 'transparent',
                  }}
                >
                  {phase.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Quiet subject & active task line (clean unboxed text per anti-slop rules) */}
        {mode !== 'clock' && !isFullscreen && (
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs" style={{ color: 'var(--st-text-secondary)' }}>
            <label htmlFor="active-subject-select" className="sr-only">
              Aktif ders
            </label>
            <div className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: activeSubject?.color ?? 'var(--st-accent)' }}
              />
              <select
                id="active-subject-select"
                value={activeSubject?.id ?? ''}
                onChange={(e) => onSelectSubject(e.target.value)}
                className="bg-transparent text-xs font-medium cursor-pointer focus:outline-none hover:opacity-80"
                style={{ color: 'var(--st-text-primary)' }}
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id} style={{ backgroundColor: '#18181b', color: '#fff' }}>
                    {getLocalizedSubjectName(sub, lang)}
                  </option>
                ))}
              </select>
              {isAddingSubject ? (
                <form
                  className="flex items-center gap-1 ml-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = newSubjectName.trim();
                    if (!trimmed) return;
                    onAddSubject(trimmed);
                    setNewSubjectName('');
                    setIsAddingSubject(false);
                  }}
                >
                  <input
                    type="text"
                    autoFocus
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setIsAddingSubject(false);
                        setNewSubjectName('');
                      }
                    }}
                    placeholder={st.subjectPlaceholder}
                    aria-label={st.subjectPlaceholder}
                    className="w-28 rounded-full border px-2.5 py-0.5 text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--st-nav-bg)',
                      borderColor: 'var(--st-border)',
                      color: 'var(--st-text-primary)',
                    }}
                  />
                  <button
                    type="submit"
                    className="rounded-full px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                    style={{ backgroundColor: 'var(--st-btn-bg)', color: 'var(--st-btn-text)' }}
                  >
                    {st.add}
                  </button>
                  <button
                    type="button"
                    aria-label={st.cancel}
                    onClick={() => {
                      setIsAddingSubject(false);
                      setNewSubjectName('');
                    }}
                    className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddingSubject(true)}
                  aria-label={lang === 'en' ? 'Add new subject' : 'Yeni ders ekle'}
                  title={lang === 'en' ? 'Add your own subject' : 'Kendi dersini ekle'}
                  className="inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[11px] font-medium opacity-80 hover:opacity-100 cursor-pointer transition-opacity"
                  style={{
                    backgroundColor: 'var(--st-surface)',
                    borderColor: 'var(--st-border)',
                    color: 'var(--st-text-secondary)',
                  }}
                >
                  <Plus className="h-2.5 w-2.5" />
                  <span>{st.addSubject}</span>
                </button>
              )}
            </div>
            {activeTask && (
              <>
                <span aria-hidden="true" style={{ color: 'var(--st-text-muted)' }}>·</span>
                <button
                  type="button"
                  onClick={() => onToggleToolPanel('tasks')}
                  className="max-w-[260px] truncate hover:underline cursor-pointer"
                  style={{ color: 'var(--st-text-secondary)' }}
                  title={activeTask.title}
                >
                  {activeTask.title}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Center: Massive Display Digits + Presets + Primary Action */}
      <div className="my-auto flex flex-col items-center justify-center gap-6 sm:gap-8 py-6 w-full">
        {mode === 'clock' && (
          <p className="text-sm sm:text-base font-medium tracking-wide capitalize" style={{ color: 'var(--st-text-secondary)' }}>
            {dateString}
          </p>
        )}

        {mode === 'timer' && !isRunning && canEditDuration && settings.timerStyle === 'classic' && (
          <span className="text-xs font-medium tracking-wide -mb-3" style={{ color: 'var(--st-text-muted)' }}>
            {st.adjustDuration}
          </span>
        )}

        <div data-testid="timer-display">
          <TimerDigits
            totalSeconds={mode === 'clock' ? clockSeconds : displaySeconds}
            styleVariant={settings.timerStyle}
            digitSize={settings.digitSize}
            progress={progress}
            editable={canEditDuration}
            forceShowHours={mode === 'clock' || (mode === 'timer' && initialDurationSeconds >= 3600)}
            isClockMode={mode === 'clock'}
            ampmLabel={ampmLabel}
            showSeconds={mode === 'clock' ? settings.showSecondsInClock : true}
            language={lang}
            onChangeDuration={onChangeTimerDuration}
          />
        </div>

        {/* Presets below digits */}
        {mode === 'timer' && !isRunning && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {TIMER_PRESETS.map((preset) => {
              const isActive = initialDurationSeconds === preset.seconds && displaySeconds === preset.seconds;
              const pLabel = preset.label[lang];
              return (
                <button
                  key={preset.seconds}
                  type="button"
                  onClick={() => onChangeTimerDuration(preset.seconds)}
                  className="whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium tabular-nums border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isActive ? 'var(--st-surface-active)' : 'var(--st-surface)',
                    borderColor: isActive ? 'var(--st-text-primary)' : 'var(--st-border)',
                    color: isActive ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
                  }}
                >
                  {pLabel}
                </button>
              );
            })}
          </div>
        )}

        {mode === 'pomodoro' && (
          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center gap-2 text-xs tabular-nums" style={{ color: 'var(--st-text-muted)' }}>
              <span>
                {st.cycle} {cycleIndex + 1} / {settings.pomodoro.cyclesBeforeLongBreak}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {st.doneToday} {completedFocusCycles} {st.completedSuffix}
              </span>
            </div>
            <div className="flex items-center gap-2" aria-label="Pomodoro döngü göstergesi">
              {Array.from({ length: settings.pomodoro.cyclesBeforeLongBreak }).map((_, idx) => (
                <span
                  key={idx}
                  className="h-1.5 w-7 rounded-full transition-colors"
                  style={{
                    backgroundColor:
                      idx < cycleIndex
                        ? 'var(--st-accent)'
                        : idx === cycleIndex && pomodoroPhase === 'focus'
                          ? 'var(--st-text-primary)'
                          : 'var(--st-surface-active)',
                  }}
                />
              ))}
            </div>
            {!isRunning && (
              <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
                {POMO_PRESETS.map((p) => {
                  const selected =
                    settings.pomodoro.focusMinutes === p.focus &&
                    settings.pomodoro.shortBreakMinutes === p.shortBreak;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => onSelectPomodoroPreset(p.focus, p.shortBreak, p.longBreak)}
                      className="whitespace-nowrap shrink-0 rounded-full border px-3.5 py-1 text-xs font-medium tabular-nums transition-colors cursor-pointer"
                      style={{
                        backgroundColor: selected ? 'var(--st-surface-active)' : 'var(--st-surface)',
                        borderColor: selected ? 'var(--st-text-primary)' : 'var(--st-border)',
                        color: selected ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
                      }}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Primary Action Buttons */}
        {mode !== 'clock' && (
          <div className="flex items-center justify-center gap-3 mt-1">
            {hasElapsedProgress && (
              <button
                type="button"
                onClick={onReset}
                aria-label={UI_TEXT[lang].mini.reset}
                title={`${UI_TEXT[lang].mini.reset} (R)`}
                className="flex h-12 w-12 items-center justify-center rounded-full border transition-transform active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: 'var(--st-surface)',
                  borderColor: 'var(--st-border)',
                  color: 'var(--st-text-secondary)',
                }}
              >
                <RotateCcw className="h-4.5 w-4.5" />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleRun}
              className="flex items-center justify-center gap-2.5 rounded-full px-9 py-3.5 text-[15px] font-semibold tracking-tight transition-all duration-150 hover:opacity-92 active:scale-[0.98] cursor-pointer shadow-lg whitespace-nowrap shrink-0"
              style={{
                backgroundColor: 'var(--st-btn-bg)',
                color: 'var(--st-btn-text)',
              }}
            >
              {isRunning ? (
                <>
                  <Pause className="h-4.5 w-4.5 fill-current" />
                  <span>{st.pause}</span>
                </>
              ) : (
                <>
                  <Play className="h-4.5 w-4.5 fill-current" />
                  <span>
                    {hasElapsedProgress
                      ? st.resume
                      : mode === 'pomodoro'
                        ? pomodoroPhase === 'focus'
                          ? st.startFocus
                          : st.startBreak
                        : mode === 'stopwatch'
                          ? st.startStopwatch
                          : st.startTimer}
                  </span>
                </>
              )}
            </button>

            {mode === 'stopwatch' && (isRunning || displaySeconds > 0) && (
              <>
                <button
                  type="button"
                  onClick={onAddLap}
                  aria-label="Tur kaydet"
                  className="flex h-12 items-center justify-center rounded-full border px-4 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: 'var(--st-surface)',
                    borderColor: 'var(--st-border)',
                    color: 'var(--st-text-primary)',
                  }}
                >
                  {st.lap}
                </button>
                <button
                  type="button"
                  onClick={onFinishSave}
                  aria-label={st.save}
                  title={st.save}
                  className="flex h-12 w-12 items-center justify-center rounded-full border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: 'var(--st-surface)',
                    borderColor: 'var(--st-border)',
                    color: 'var(--st-text-primary)',
                  }}
                >
                  <Square className="h-4 w-4 fill-current" />
                </button>
              </>
            )}

            {mode === 'pomodoro' && (isRunning || hasElapsedProgress) && (
              <button
                type="button"
                onClick={onSkipPhase}
                aria-label="Skip phase"
                title="Skip phase"
                className="flex h-12 w-12 items-center justify-center rounded-full border cursor-pointer transition-colors"
                style={{
                  backgroundColor: 'var(--st-surface)',
                  borderColor: 'var(--st-border)',
                  color: 'var(--st-text-secondary)',
                }}
              >
                <SkipForward className="h-4.5 w-4.5" />
              </button>
            )}

            {mode === 'timer' && hasElapsedProgress && !isRunning && (
              <button
                type="button"
                onClick={onFinishSave}
                className="flex h-12 items-center justify-center rounded-full border px-4 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: 'var(--st-surface)',
                  borderColor: 'var(--st-border)',
                  color: 'var(--st-text-primary)',
                }}
              >
                {st.save}
              </button>
            )}
          </div>
        )}

        {/* Stopwatch Laps */}
        {mode === 'stopwatch' && laps.length > 0 && (
          <div className="mt-2 w-full max-w-xs max-h-28 overflow-y-auto px-2">
            <div className="flex flex-col divide-y text-xs tabular-nums" style={{ borderColor: 'var(--st-border)' }}>
              {laps.slice(0, 6).map((lapSec, idx) => (
                <div
                  key={`${idx}-${lapSec}`}
                  className="flex items-center justify-between py-1.5"
                  style={{ color: 'var(--st-text-secondary)', borderColor: 'var(--st-border)' }}
                >
                  <span>{st.lap} {laps.length - idx}</span>
                  <span className="font-mono" style={{ color: 'var(--st-text-primary)' }}>
                    {formatTimerDisplay(lapSec, lapSec >= 3600)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Study Tools Dock & Quote */}
      <div className="flex flex-col items-center gap-4 w-full max-w-2xl">
        <div
          role="group"
          aria-label="Study tools"
          className="flex flex-wrap items-center justify-center gap-1 rounded-full border p-1.5"
          style={{
            backgroundColor: 'var(--st-surface)',
            borderColor: 'var(--st-border)',
            backdropFilter: 'blur(16px)',
          }}
        >
          <button
            type="button"
            aria-expanded={activeToolPanel === 'tasks'}
            onClick={() => onToggleToolPanel('tasks')}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            style={{
              backgroundColor: activeToolPanel === 'tasks' ? 'var(--st-surface-active)' : 'transparent',
              color: activeToolPanel === 'tasks' ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
            }}
          >
            <CheckSquare className="h-3.5 w-3.5" />
            <span>{st.tasks}</span>
          </button>

          <button
            type="button"
            aria-expanded={activeToolPanel === 'sound'}
            onClick={() => onToggleToolPanel('sound')}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            style={{
              backgroundColor:
                activeToolPanel === 'sound' || activeSoundCount > 0
                  ? 'var(--st-surface-active)'
                  : 'transparent',
              color:
                activeToolPanel === 'sound' || activeSoundCount > 0
                  ? 'var(--st-text-primary)'
                  : 'var(--st-text-secondary)',
            }}
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>{st.sound}{activeSoundCount > 0 ? ` (${activeSoundCount})` : ''}</span>
          </button>

          <button
            type="button"
            aria-expanded={activeToolPanel === 'room'}
            onClick={() => onToggleToolPanel('room')}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            style={{
              backgroundColor: activeToolPanel === 'room' ? 'var(--st-surface-active)' : 'transparent',
              color: activeToolPanel === 'room' ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
            }}
          >
            <Coffee className="h-3.5 w-3.5" />
            <span>{st.room}</span>
          </button>

          <button
            type="button"
            aria-expanded={activeToolPanel === 'style'}
            onClick={() => onToggleToolPanel('style')}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            style={{
              backgroundColor: activeToolPanel === 'style' ? 'var(--st-surface-active)' : 'transparent',
              color: activeToolPanel === 'style' ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
            }}
          >
            <Palette className="h-3.5 w-3.5" />
            <span>{st.style}</span>
          </button>

          <button
            type="button"
            aria-pressed={isMiniOpen}
            onClick={onToggleMini}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            style={{
              backgroundColor: isMiniOpen ? 'var(--st-surface-active)' : 'transparent',
              color: isMiniOpen ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
            }}
          >
            <PictureInPicture2 className="h-3.5 w-3.5" />
            <span>{st.mini}</span>
          </button>

          <button
            type="button"
            aria-pressed={isFullscreen}
            onClick={onToggleFullscreen}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            style={{
              backgroundColor: isFullscreen ? 'var(--st-surface-active)' : 'transparent',
              color: isFullscreen ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
            }}
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{isFullscreen ? st.exitFullscreen : st.fullscreen}</span>
          </button>
        </div>

        {settings.showQuotes && (
          <p
            className="flex items-center gap-2 text-center text-[13px] font-medium tracking-wide max-w-lg drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]"
            style={{ color: 'var(--st-text-secondary)' }}
          >
            <Sparkles className="h-3 w-3 shrink-0 opacity-80 hidden sm:inline" aria-hidden="true" />
            <span>
              “{quote.text}”{quote.author ? ` — ${quote.author}` : ''}
            </span>
          </p>
        )}
      </div>
    </section>
  );
}
