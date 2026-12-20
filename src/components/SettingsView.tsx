import { Bell, Check, Download, Globe, Image, Layers, Palette, RotateCcw, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type {
  AmbientEffect,
  AppLanguage,
  AppSettings,
  BackgroundId,
  DigitSize,
  TimerStyleVariant,
} from '../types/study';
import { BACKGROUNDS } from '../utils/backgrounds';
import { AMBIENT_EFFECT_LABELS, getLocalizedThemeName, UI_TEXT } from '../utils/i18n';
import { THEMES } from '../utils/themes';

interface SettingsViewProps {
  settings: AppSettings;
  isMiniOpen: boolean;
  isNativeMac: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdatePomodoro: (patch: Partial<AppSettings['pomodoro']>) => void;
  onRequestNotifications: () => void;
  onTestNotification: () => void;
  onToggleMini: () => void;
  onExportBackup: () => void;
  onResetAllData: () => void;
}

export function SettingsView({
  settings,
  isMiniOpen,
  isNativeMac,
  notificationPermission,
  onUpdateSettings,
  onUpdatePomodoro,
  onRequestNotifications,
  onTestNotification,
  onToggleMini,
  onExportBackup,
  onResetAllData,
}: SettingsViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const lang = settings.language;
  const t = UI_TEXT[lang].settings;
  const d = UI_TEXT[lang].drawers;

  const notifStatusText =
    notificationPermission === 'granted'
      ? t.notifGranted
      : notificationPermission === 'denied'
        ? t.notifDenied
        : notificationPermission === 'unsupported'
          ? UI_TEXT[lang].toasts.notifUnsupported
          : t.notifDefault;

  return (
    <main className="relative z-10 mx-auto w-full max-w-4xl px-4 sm:px-8 pt-6 pb-24 st-fade-up space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">{t.title}</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--st-text-secondary)' }}>
          {t.subtitle}
        </p>
      </div>

      {/* Language */}
      <section
        className="rounded-2xl border backdrop-blur-md p-6 flex flex-wrap items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
      >
        <div className="flex items-start gap-3">
          <Globe className="h-5 w-5 mt-0.5 shrink-0" style={{ color: 'var(--st-accent)' }} />
          <div>
            <h2 className="font-display text-base font-semibold">{t.languageTitle}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--st-text-secondary)' }}>
              {t.languageDesc}
            </p>
          </div>
        </div>
        <div
          role="group"
          aria-label="Language"
          className="flex items-center gap-1 rounded-full border p-1"
          style={{ backgroundColor: 'var(--st-nav-bg)', borderColor: 'var(--st-border)' }}
        >
          {(
            [
              { id: 'tr', label: 'Türkçe' },
              { id: 'en', label: 'English' },
            ] as Array<{ id: AppLanguage; label: string }>
          ).map((opt) => {
            const active = lang === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdateSettings({ language: opt.id })}
                className="rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: active ? 'var(--st-btn-bg)' : 'transparent',
                  color: active ? 'var(--st-btn-text)' : 'var(--st-text-secondary)',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Background Picker */}
      <section
        className="rounded-2xl border backdrop-blur-md p-6 space-y-4"
        style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
      >
        <div className="flex items-start gap-3">
          <Image className="h-5 w-5 mt-0.5 shrink-0" style={{ color: 'var(--st-accent)' }} />
          <div>
            <h2 className="font-display text-base font-semibold">{t.backgroundTitle}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--st-text-secondary)' }}>
              {t.backgroundDesc}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {BACKGROUNDS.map((bg) => {
            const active = settings.backgroundId === bg.id;
            return (
              <button
                key={bg.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onUpdateSettings({
                    backgroundId: bg.id as BackgroundId,
                    ambientEffect:
                      bg.id === 'snow' || bg.id === 'aurora'
                        ? 'snow'
                        : bg.id === 'rainy-window'
                          ? 'rain-glass'
                          : bg.id === 'forest'
                            ? 'fireflies'
                            : 'none',
                  })
                }
                className="group relative overflow-hidden rounded-xl border text-left transition-all cursor-pointer"
                style={{
                  borderColor: active ? 'var(--st-accent)' : 'var(--st-border)',
                  boxShadow: active ? '0 0 0 1px var(--st-accent)' : 'none',
                }}
              >
                <div
                  className="h-20 w-full bg-cover bg-center"
                  style={{
                    backgroundImage: bg.image ? `url(${bg.image})` : bg.previewGradient,
                  }}
                />
                {active && (
                  <span
                    className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full shadow"
                    style={{ backgroundColor: 'var(--st-accent)', color: '#fff' }}
                  >
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                )}
                <div
                  className="px-2.5 py-2 text-xs font-medium truncate"
                  style={{ backgroundColor: 'var(--st-nav-bg)', color: 'var(--st-text-primary)' }}
                >
                  {bg.label[lang]}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Notifications & Power + Mini Timer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section
          className="rounded-2xl border backdrop-blur-md p-6 space-y-4"
          style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
        >
          <div className="flex items-center gap-2.5">
            <Bell className="h-4.5 w-4.5" style={{ color: 'var(--st-accent)' }} />
            <h2 className="font-display text-base font-semibold">{t.notificationsTitle}</h2>
          </div>

          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{t.notifLabel}</p>
                <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--st-text-secondary)' }}>
                  {notifStatusText}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {notificationPermission !== 'unsupported' && notificationPermission !== 'granted' && (
                <button
                  type="button"
                  onClick={onRequestNotifications}
                  className="rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--st-btn-bg)', color: 'var(--st-btn-text)' }}
                >
                  {t.notifBtnRequest}
                </button>
              )}
              {notificationPermission === 'granted' && (
                <>
                  <span
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium"
                    style={{ borderColor: 'var(--st-accent)', color: 'var(--st-text-primary)' }}
                  >
                    <Check className="h-3 w-3" style={{ color: 'var(--st-accent)' }} />
                    {t.notifBtnGranted}
                  </span>
                  <button
                    type="button"
                    onClick={onTestNotification}
                    className="rounded-full border px-3.5 py-1 text-xs font-medium cursor-pointer"
                    style={{ borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
                  >
                    {t.notifBtnTest}
                  </button>
                </>
              )}
            </div>

            <label className="flex items-center justify-between gap-3 pt-3 border-t cursor-pointer text-xs" style={{ borderColor: 'var(--st-border)' }}>
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--st-text-primary)' }}>{d.keepAwake}</p>
                <p className="mt-0.5" style={{ color: 'var(--st-text-muted)' }}>{t.keepAwakeDesc}</p>
              </div>
              <input
                type="checkbox"
                checked={settings.keepScreenAwake}
                onChange={(e) => onUpdateSettings({ keepScreenAwake: e.target.checked })}
                className="h-4 w-4 accent-purple-500 cursor-pointer shrink-0"
              />
            </label>
          </div>
        </section>

        <section
          className="rounded-2xl border backdrop-blur-md p-6 space-y-4 flex flex-col justify-between"
          style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
        >
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <Layers className="h-4.5 w-4.5" style={{ color: 'var(--st-accent)' }} />
              <h2 className="font-display text-base font-semibold">{t.miniTitle}</h2>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--st-text-secondary)' }}>
              {isNativeMac ? t.miniDescMac : t.miniDescWeb}
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleMini}
            className="self-start rounded-full px-5 py-2 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--st-btn-bg)', color: 'var(--st-btn-text)' }}
          >
            {isMiniOpen ? t.closeMini : t.openMini}
          </button>
        </section>
      </div>

      {/* Appearance */}
      <section
        className="rounded-2xl border backdrop-blur-md p-6 space-y-5"
        style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
      >
        <div className="flex items-center gap-2.5">
          <Palette className="h-4.5 w-4.5" style={{ color: 'var(--st-accent)' }} />
          <h2 className="font-display text-base font-semibold">{t.appearanceTitle}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <p className="text-xs font-medium" style={{ color: 'var(--st-text-secondary)' }}>{d.timerStyle}</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'classic', label: d.classic },
                  { id: 'flip', label: d.flip },
                  { id: 'studio', label: d.studio },
                ] as Array<{ id: TimerStyleVariant; label: string }>
              ).map((item) => {
                const active = settings.timerStyle === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onUpdateSettings({ timerStyle: item.id })}
                    className="rounded-xl border py-2.5 text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--st-surface-active)' : 'var(--st-nav-bg)',
                      borderColor: active ? 'var(--st-accent)' : 'var(--st-border)',
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-medium" style={{ color: 'var(--st-text-secondary)' }}>{d.digitSize}</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'small', label: d.small },
                  { id: 'medium', label: d.medium },
                  { id: 'large', label: d.large },
                ] as Array<{ id: DigitSize; label: string }>
              ).map((sz) => {
                const active = settings.digitSize === sz.id;
                return (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => onUpdateSettings({ digitSize: sz.id })}
                    className="rounded-xl border py-2.5 text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--st-surface-active)' : 'var(--st-nav-bg)',
                      borderColor: active ? 'var(--st-accent)' : 'var(--st-border)',
                    }}
                  >
                    {sz.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-medium" style={{ color: 'var(--st-text-secondary)' }}>{d.theme}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {THEMES.map((theme) => {
              const active = settings.themeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onUpdateSettings({ themeId: theme.id })}
                  className="flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--st-surface-active)' : 'var(--st-nav-bg)',
                    borderColor: active ? 'var(--st-accent)' : 'var(--st-border)',
                  }}
                >
                  <span
                    className="h-4.5 w-4.5 rounded-full shrink-0 border border-white/20"
                    style={{ background: theme.swatch }}
                  />
                  <span className="text-xs font-medium truncate">
                    {getLocalizedThemeName(theme.id, theme.name, lang)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-medium" style={{ color: 'var(--st-text-secondary)' }}>{d.ambientEffect}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(['none', 'snow', 'fireflies', 'rain-glass'] as AmbientEffect[]).map((fx) => {
              const active = settings.ambientEffect === fx;
              return (
                <button
                  key={fx}
                  type="button"
                  onClick={() => onUpdateSettings({ ambientEffect: fx })}
                  className="rounded-xl border py-2 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--st-surface-active)' : 'var(--st-nav-bg)',
                    borderColor: active ? 'var(--st-accent)' : 'var(--st-border)',
                  }}
                >
                  {AMBIENT_EFFECT_LABELS[fx][lang]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t" style={{ borderColor: 'var(--st-border)' }}>
          {[
            {
              label: d.clock24h,
              checked: settings.use24HourClock,
              onChange: (v: boolean) => onUpdateSettings({ use24HourClock: v }),
            },
            {
              label: d.clockSeconds,
              checked: settings.showSecondsInClock,
              onChange: (v: boolean) => onUpdateSettings({ showSecondsInClock: v }),
            },
            {
              label: d.showQuotes,
              checked: settings.showQuotes,
              onChange: (v: boolean) => onUpdateSettings({ showQuotes: v }),
            },
          ].map((toggle) => (
            <label
              key={toggle.label}
              className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs cursor-pointer"
              style={{ backgroundColor: 'var(--st-nav-bg)', borderColor: 'var(--st-border)' }}
            >
              <span style={{ color: 'var(--st-text-secondary)' }}>{toggle.label}</span>
              <input
                type="checkbox"
                checked={toggle.checked}
                onChange={(e) => toggle.onChange(e.target.checked)}
                className="h-4 w-4 accent-purple-500 cursor-pointer shrink-0"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Pomodoro & Goals */}
      <section
        className="rounded-2xl border backdrop-blur-md p-6 space-y-4"
        style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
      >
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="h-4.5 w-4.5" style={{ color: 'var(--st-accent)' }} />
          <h2 className="font-display text-base font-semibold">{t.pomoTitle}</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <label className="space-y-1 text-xs">
            <span style={{ color: 'var(--st-text-muted)' }}>{d.focusLabel}</span>
            <input
              type="number"
              min={1}
              max={180}
              value={settings.pomodoro.focusMinutes}
              onChange={(e) => onUpdatePomodoro({ focusMinutes: Math.max(1, Math.min(180, Number(e.target.value) || 25)) })}
              className="w-full rounded-xl border px-3 py-2 text-sm tabular-nums focus:outline-none"
              style={{ backgroundColor: 'var(--st-nav-bg)', borderColor: 'var(--st-border)' }}
            />
          </label>
          <label className="space-y-1 text-xs">
            <span style={{ color: 'var(--st-text-muted)' }}>{d.shortBreakLabel}</span>
            <input
              type="number"
              min={1}
              max={60}
              value={settings.pomodoro.shortBreakMinutes}
              onChange={(e) => onUpdatePomodoro({ shortBreakMinutes: Math.max(1, Math.min(60, Number(e.target.value) || 5)) })}
              className="w-full rounded-xl border px-3 py-2 text-sm tabular-nums focus:outline-none"
              style={{ backgroundColor: 'var(--st-nav-bg)', borderColor: 'var(--st-border)' }}
            />
          </label>
          <label className="space-y-1 text-xs">
            <span style={{ color: 'var(--st-text-muted)' }}>{d.longBreakLabel}</span>
            <input
              type="number"
              min={1}
              max={90}
              value={settings.pomodoro.longBreakMinutes}
              onChange={(e) => onUpdatePomodoro({ longBreakMinutes: Math.max(1, Math.min(90, Number(e.target.value) || 15)) })}
              className="w-full rounded-xl border px-3 py-2 text-sm tabular-nums focus:outline-none"
              style={{ backgroundColor: 'var(--st-nav-bg)', borderColor: 'var(--st-border)' }}
            />
          </label>
          <label className="space-y-1 text-xs">
            <span style={{ color: 'var(--st-text-muted)' }}>{d.dailyGoal}</span>
            <input
              type="number"
              min={15}
              max={720}
              value={settings.dailyGoalMinutes}
              onChange={(e) => onUpdateSettings({ dailyGoalMinutes: Math.max(15, Number(e.target.value) || 120) })}
              className="w-full rounded-xl border px-3 py-2 text-sm tabular-nums focus:outline-none"
              style={{ backgroundColor: 'var(--st-nav-bg)', borderColor: 'var(--st-border)' }}
            />
          </label>
          <label className="space-y-1 text-xs">
            <span style={{ color: 'var(--st-text-muted)' }}>{d.weeklyGoal}</span>
            <input
              type="number"
              min={1}
              max={100}
              value={settings.weeklyGoalHours}
              onChange={(e) => onUpdateSettings({ weeklyGoalHours: Math.max(1, Number(e.target.value) || 20) })}
              className="w-full rounded-xl border px-3 py-2 text-sm tabular-nums focus:outline-none"
              style={{ backgroundColor: 'var(--st-nav-bg)', borderColor: 'var(--st-border)' }}
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-6 pt-1 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.pomodoro.autoStartBreaks}
              onChange={(e) => onUpdatePomodoro({ autoStartBreaks: e.target.checked })}
              className="h-4 w-4 accent-purple-500 cursor-pointer"
            />
            <span style={{ color: 'var(--st-text-secondary)' }}>{d.autoBreak}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.pomodoro.autoStartFocus}
              onChange={(e) => onUpdatePomodoro({ autoStartFocus: e.target.checked })}
              className="h-4 w-4 accent-purple-500 cursor-pointer"
            />
            <span style={{ color: 'var(--st-text-secondary)' }}>{d.autoFocus}</span>
          </label>
        </div>
      </section>

      {/* Data Management */}
      <section
        className="rounded-2xl border backdrop-blur-md p-6 flex flex-wrap items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
      >
        <div>
          <h2 className="font-display text-base font-semibold">{t.dataTitle}</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--st-text-secondary)' }}>
            {t.dataDesc}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onExportBackup}
            className="flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium cursor-pointer"
            style={{ borderColor: 'var(--st-border)', color: 'var(--st-text-primary)', backgroundColor: 'var(--st-nav-bg)' }}
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.exportBackup}</span>
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-400">{t.resetConfirm}</span>
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                }}
                className="flex items-center gap-1 rounded-full bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{t.resetYes}</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer"
                style={{ borderColor: 'var(--st-border)' }}
              >
                {t.resetNo}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 rounded-full border border-rose-500/40 px-4 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t.resetAll}</span>
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
