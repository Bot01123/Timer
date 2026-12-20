import { useEffect, useRef, useState } from 'react';
import type { AppLanguage, DigitSize, TimerStyleVariant } from '../types/study';
import { UI_TEXT } from '../utils/i18n';
import { pad2, splitSeconds } from '../utils/timerLogic';

interface FlipCardProps {
  value: string;
  sizeClass: string;
  boxClass: string;
  label?: string;
}

function FlipUnit({ value, sizeClass, boxClass, label }: FlipCardProps) {
  const prevRef = useRef(value);
  const [animKey, setAnimKey] = useState(0);
  const [prevValue, setPrevValue] = useState(value);

  useEffect(() => {
    if (prevRef.current !== value) {
      setPrevValue(prevRef.current);
      prevRef.current = value;
      setAnimKey((k) => k + 1);
    }
  }, [value]);

  const isFlipping = prevValue !== value;

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div
        className={`flip-perspective relative overflow-hidden rounded-2xl border select-none ${boxClass}`}
        style={{
          backgroundColor: 'var(--st-flip-bg)',
          borderColor: 'var(--st-border)',
          boxShadow: '0 12px 32px rgba(0,0,0,0.28)',
        }}
      >
        {/* Static top half showing new value */}
        <div
          className="absolute inset-x-0 top-0 h-1/2 overflow-hidden"
          style={{ backgroundColor: 'var(--st-flip-top)' }}
        >
          <div className="flex h-[200%] w-full items-center justify-center">
            <span
              className={`font-display font-semibold tracking-tight tabular-nums leading-none ${sizeClass}`}
              style={{ color: 'var(--st-text-primary)' }}
            >
              {value}
            </span>
          </div>
        </div>

        {/* Static bottom half showing previous value while flipping, else new value */}
        <div className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden">
          <div className="flex h-[200%] w-full -translate-y-1/2 items-center justify-center">
            <span
              className={`font-display font-semibold tracking-tight tabular-nums leading-none ${sizeClass}`}
              style={{ color: 'var(--st-text-primary)' }}
            >
              {isFlipping ? prevValue : value}
            </span>
          </div>
        </div>

        {/* Animated top folding leaf */}
        {isFlipping && (
          <div
            key={`top-${animKey}`}
            className="flip-top-anim absolute inset-x-0 top-0 h-1/2 overflow-hidden"
            style={{ backgroundColor: 'var(--st-flip-top)', backfaceVisibility: 'hidden' }}
          >
            <div className="flex h-[200%] w-full items-center justify-center">
              <span
                className={`font-display font-semibold tracking-tight tabular-nums leading-none ${sizeClass}`}
                style={{ color: 'var(--st-text-primary)' }}
              >
                {prevValue}
              </span>
            </div>
          </div>
        )}

        {/* Animated bottom unfolding leaf */}
        {isFlipping && (
          <div
            key={`bot-${animKey}`}
            className="flip-bottom-anim absolute inset-x-0 bottom-0 h-1/2 overflow-hidden"
            style={{ backgroundColor: 'var(--st-flip-bg)', backfaceVisibility: 'hidden' }}
          >
            <div className="flex h-[200%] w-full -translate-y-1/2 items-center justify-center">
              <span
                className={`font-display font-semibold tracking-tight tabular-nums leading-none ${sizeClass}`}
                style={{ color: 'var(--st-text-primary)' }}
              >
                {value}
              </span>
            </div>
          </div>
        )}

        {/* Center split hinge line */}
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 z-10"
          style={{ backgroundColor: 'var(--st-flip-divider)' }}
        />
      </div>
      {label && (
        <span className="text-xs font-medium tracking-wide" style={{ color: 'var(--st-text-muted)' }}>
          {label}
        </span>
      )}
    </div>
  );
}

interface TimerDigitsProps {
  totalSeconds: number;
  styleVariant: TimerStyleVariant;
  digitSize: DigitSize;
  progress: number; // 0..1
  editable?: boolean;
  forceShowHours?: boolean;
  isClockMode?: boolean;
  ampmLabel?: string;
  showSeconds?: boolean;
  language?: AppLanguage;
  onChangeDuration?: (seconds: number) => void;
}

export function TimerDigits({
  totalSeconds,
  styleVariant,
  digitSize,
  progress,
  editable = false,
  forceShowHours = false,
  isClockMode = false,
  ampmLabel,
  showSeconds = true,
  language = 'tr',
  onChangeDuration,
}: TimerDigitsProps) {
  const { hours, minutes, seconds } = splitSeconds(totalSeconds);
  const showHours = forceShowHours || hours > 0 || editable;
  const st = UI_TEXT[language].stage;

  const classicFontSize =
    digitSize === 'small'
      ? 'clamp(3.2rem, 8.5vw, 6.2rem)'
      : digitSize === 'medium'
        ? 'clamp(3.8rem, 11.5vw, 8.4rem)'
        : 'clamp(4.4rem, min(15.5vw, 24vh), 10.75rem)';

  const flipTextClass =
    digitSize === 'small'
      ? 'text-[3.4rem] sm:text-[4.6rem] md:text-[5.5rem]'
      : digitSize === 'medium'
        ? 'text-[3.8rem] sm:text-[5.6rem] md:text-[7rem]'
        : 'text-[4.2rem] sm:text-[6.6rem] md:text-[8.4rem]';

  const flipBoxClass =
    digitSize === 'small'
      ? 'w-[5.2rem] h-[6.2rem] sm:w-[7rem] sm:h-[8.2rem] md:w-[8.4rem] md:h-[9.8rem]'
      : digitSize === 'medium'
        ? 'w-[5.8rem] h-[7rem] sm:w-[8.4rem] sm:h-[9.8rem] md:w-[10.8rem] md:h-[12.2rem]'
        : 'w-[6.4rem] h-[7.6rem] sm:w-[9.8rem] sm:h-[11.4rem] md:w-[12.6rem] md:h-[14.2rem]';

  const updatePart = (part: 'h' | 'm' | 's', raw: string) => {
    if (!onChangeDuration) return;
    const cleaned = raw.replace(/\D/g, '').slice(0, 2);
    const num = cleaned === '' ? 0 : parseInt(cleaned, 10);
    const nextH = part === 'h' ? Math.min(23, num) : hours;
    const nextM = part === 'm' ? Math.min(59, num) : minutes;
    const nextS = part === 's' ? Math.min(59, num) : seconds;
    onChangeDuration(nextH * 3600 + nextM * 60 + nextS);
  };

  if (styleVariant === 'flip') {
    const units: Array<{ value: string; label?: string }> = [];
    if (showHours) units.push({ value: pad2(hours), label: isClockMode ? undefined : st.hours });
    units.push({ value: pad2(minutes), label: isClockMode ? undefined : st.minutes });
    if (showSeconds) units.push({ value: pad2(seconds), label: isClockMode ? undefined : st.seconds });

    return (
      <div className="flex flex-col items-center">
        <div className="flex items-center justify-center gap-2.5 sm:gap-4">
          {units.map((u, idx) => (
            <div key={idx} className="flex items-center gap-2.5 sm:gap-4">
              <FlipUnit
                value={u.value}
                sizeClass={flipTextClass}
                boxClass={flipBoxClass}
                label={u.label}
              />
              {idx < units.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`font-display font-medium select-none -mt-6 ${isClockMode ? 'mt-0' : ''} text-3xl sm:text-5xl opacity-35`}
                >
                  :
                </span>
              )}
            </div>
          ))}
          {ampmLabel && (
            <span
              className="self-end mb-3 ml-1 text-sm sm:text-lg font-medium tracking-wide"
              style={{ color: 'var(--st-text-muted)' }}
            >
              {ampmLabel}
            </span>
          )}
        </div>
        {editable && (
          <div className="mt-4 flex items-center gap-3 text-xs" style={{ color: 'var(--st-text-muted)' }}>
            <span>
              {language === 'en'
                ? 'Choose a preset below or switch to Classic style to type a custom duration'
                : 'Süre ayarlamak için aşağıdan hazır değer seçin veya Klasik stilde doğrudan yazın'}
            </span>
          </div>
        )}
      </div>
    );
  }

  const displayContent = (
    <div className="flex flex-col items-center">
      {editable ? (
        <div className="flex flex-col items-center">
          <div className="flex items-center justify-center gap-1 sm:gap-2">
            <div className="flex flex-col items-center">
              <input
                type="text"
                inputMode="numeric"
                aria-label={st.hours}
                value={pad2(hours)}
                onChange={(e) => updatePart('h', e.target.value)}
                className="w-[1.8em] bg-transparent text-center font-display font-medium tracking-[-0.04em] tabular-nums leading-none focus:outline-none focus:opacity-90 rounded-2xl transition-colors hover:bg-white/[0.04] focus:bg-white/[0.06]"
                style={{ fontSize: classicFontSize, color: 'var(--st-text-primary)' }}
              />
              <span className="mt-2 text-xs font-medium" style={{ color: 'var(--st-text-muted)' }}>
                {st.hours}
              </span>
            </div>
            <span
              aria-hidden="true"
              className="-mt-6 font-display font-light opacity-35 select-none"
              style={{ fontSize: `calc(${classicFontSize} * 0.78)` }}
            >
              :
            </span>
            <div className="flex flex-col items-center">
              <input
                type="text"
                inputMode="numeric"
                aria-label={st.minutes}
                value={pad2(minutes)}
                onChange={(e) => updatePart('m', e.target.value)}
                className="w-[1.8em] bg-transparent text-center font-display font-medium tracking-[-0.04em] tabular-nums leading-none focus:outline-none focus:opacity-90 rounded-2xl transition-colors hover:bg-white/[0.04] focus:bg-white/[0.06]"
                style={{ fontSize: classicFontSize, color: 'var(--st-text-primary)' }}
              />
              <span className="mt-2 text-xs font-medium" style={{ color: 'var(--st-text-muted)' }}>
                {st.minutes}
              </span>
            </div>
            <span
              aria-hidden="true"
              className="-mt-6 font-display font-light opacity-35 select-none"
              style={{ fontSize: `calc(${classicFontSize} * 0.78)` }}
            >
              :
            </span>
            <div className="flex flex-col items-center">
              <input
                type="text"
                inputMode="numeric"
                aria-label={st.seconds}
                value={pad2(seconds)}
                onChange={(e) => updatePart('s', e.target.value)}
                className="w-[1.8em] bg-transparent text-center font-display font-medium tracking-[-0.04em] tabular-nums leading-none focus:outline-none focus:opacity-90 rounded-2xl transition-colors hover:bg-white/[0.04] focus:bg-white/[0.06]"
                style={{ fontSize: classicFontSize, color: 'var(--st-text-primary)' }}
              />
              <span className="mt-2 text-xs font-medium" style={{ color: 'var(--st-text-muted)' }}>
                {st.seconds}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-baseline justify-center gap-2 select-none">
          <span
            className="font-display font-medium tracking-[-0.04em] tabular-nums leading-none"
            style={{
              fontSize: styleVariant === 'studio' ? `calc(${classicFontSize} * 0.72)` : classicFontSize,
              color: 'var(--st-text-primary)',
            }}
          >
            {showHours ? `${pad2(hours)}:` : ''}
            {pad2(minutes)}
            {showSeconds ? `:${pad2(seconds)}` : ''}
          </span>
          {ampmLabel && (
            <span
              className="text-lg sm:text-2xl font-medium"
              style={{ color: 'var(--st-text-muted)' }}
            >
              {ampmLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (styleVariant === 'studio') {
    const sizePx = digitSize === 'small' ? 270 : digitSize === 'medium' ? 320 : 370;
    const strokeWidth = 5;
    const radius = (sizePx - strokeWidth * 2) / 2;
    const circumference = 2 * Math.PI * radius;
    const safeProgress = Math.max(0, Math.min(1, progress));
    const dashOffset = circumference * (1 - safeProgress);

    return (
      <div
        className="relative flex items-center justify-center"
        style={{ width: sizePx, height: sizePx, maxWidth: '88vw', maxHeight: '88vw' }}
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          viewBox={`0 0 ${sizePx} ${sizePx}`}
          aria-hidden="true"
        >
          <circle
            cx={sizePx / 2}
            cy={sizePx / 2}
            r={radius}
            fill="none"
            stroke="var(--st-border)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={sizePx / 2}
            cy={sizePx / 2}
            r={radius}
            fill="none"
            stroke="url(#stStudioRing)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 0.35s ease-out' }}
          />
          <defs>
            <linearGradient id="stStudioRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--st-accent)" />
              <stop offset="100%" stopColor="var(--st-accent-2)" />
            </linearGradient>
          </defs>
        </svg>
        <div className="z-10 flex flex-col items-center px-4">
          {editable ? (
            <div className="flex items-center justify-center gap-1 tabular-nums font-display font-medium text-5xl sm:text-6xl">
              <input
                type="text"
                inputMode="numeric"
                aria-label={st.hours}
                value={pad2(hours)}
                onChange={(e) => updatePart('h', e.target.value)}
                className="w-[1.6em] bg-transparent text-center focus:outline-none rounded-lg hover:bg-white/[0.05]"
              />
              <span className="opacity-35">:</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label={st.minutes}
                value={pad2(minutes)}
                onChange={(e) => updatePart('m', e.target.value)}
                className="w-[1.6em] bg-transparent text-center focus:outline-none rounded-lg hover:bg-white/[0.05]"
              />
              <span className="opacity-35">:</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label={st.seconds}
                value={pad2(seconds)}
                onChange={(e) => updatePart('s', e.target.value)}
                className="w-[1.6em] bg-transparent text-center focus:outline-none rounded-lg hover:bg-white/[0.05]"
              />
            </div>
          ) : (
            displayContent
          )}
        </div>
      </div>
    );
  }

  return displayContent;
}
