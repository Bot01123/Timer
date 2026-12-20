import {
  Bell,
  Check,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  AlarmSoundId,
  AmbientEffect,
  AmbientSoundId,
  AppSettings,
  DigitSize,
  StudyTask,
  SubjectLabel,
  TimerStyleVariant,
} from '../types/study';
import { ALARM_SOUNDS, AMBIENT_SOUNDS, audioEngine } from '../utils/audioEngine';
import { THEMES } from '../utils/themes';
import type { ActiveToolPanel } from './TimerStage';

interface ToolDrawersProps {
  panel: ActiveToolPanel;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdatePomodoro: (patch: Partial<AppSettings['pomodoro']>) => void;
  onSetAmbientVolume: (id: AmbientSoundId, volume: number) => void;
  onStopAllSounds: () => void;
  tasks: StudyTask[];
  subjects: SubjectLabel[];
  onAddTask: (title: string, subjectId: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onSelectActiveTask: (id: string | null) => void;
  onRequestNotificationPermission: () => void;
}

export function ToolDrawers({
  panel,
  onClose,
  settings,
  onUpdateSettings,
  onUpdatePomodoro,
  onSetAmbientVolume,
  onStopAllSounds,
  tasks,
  subjects,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onSelectActiveTask,
  onRequestNotificationPermission,
}: ToolDrawersProps) {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState(settings.activeSubjectId);

  if (!panel) return null;

  const handleTaskSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddTask(trimmed, newTaskSubject || subjects[0]?.id || 'matematik');
    setNewTaskTitle('');
  };

  const titles: Record<Exclude<ActiveToolPanel, null>, string> = {
    tasks: 'Odak Görevleri',
    sound: 'Ortam Sesleri & Alarm',
    style: 'Görünüm & Tema',
    room: 'Odak Odası Ayarları',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-end p-3 sm:p-5 bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={titles[panel]}
        onClick={(e) => e.stopPropagation()}
        className="st-fade-up flex max-h-[82vh] w-full sm:w-[400px] flex-col rounded-2xl border overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--st-bg)',
          borderColor: 'var(--st-border)',
          color: 'var(--st-text-primary)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b shrink-0"
          style={{ borderColor: 'var(--st-border)' }}
        >
          <h2 className="font-display text-base font-semibold tracking-tight">{titles[panel]}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Paneli kapat"
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer"
            style={{ backgroundColor: 'var(--st-surface)', color: 'var(--st-text-secondary)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {panel === 'tasks' && (
            <>
              <form onSubmit={handleTaskSubmit} className="space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Yeni görev ekle..."
                    aria-label="Yeni görev"
                    className="flex-1 rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none"
                    style={{
                      backgroundColor: 'var(--st-surface)',
                      borderColor: 'var(--st-border)',
                      color: 'var(--st-text-primary)',
                    }}
                  />
                  <button
                    type="submit"
                    aria-label="Görev ekle"
                    className="flex h-[42px] w-[42px] items-center justify-center rounded-xl shrink-0 cursor-pointer transition-opacity hover:opacity-90"
                    style={{ backgroundColor: 'var(--st-btn-bg)', color: 'var(--st-btn-text)' }}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <select
                  value={newTaskSubject}
                  onChange={(e) => setNewTaskSubject(e.target.value)}
                  aria-label="Görev dersi"
                  className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--st-surface)',
                    borderColor: 'var(--st-border)',
                    color: 'var(--st-text-secondary)',
                  }}
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id} style={{ backgroundColor: '#18181b', color: '#fff' }}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </form>

              <div className="divide-y" style={{ borderColor: 'var(--st-border)' }}>
                {tasks.length === 0 ? (
                  <p className="py-8 text-center text-sm" style={{ color: 'var(--st-text-muted)' }}>
                    Henüz görev yok. Yukarıdan ilk hedefini ekle.
                  </p>
                ) : (
                  tasks.map((task) => {
                    const subj = subjects.find((s) => s.id === task.subjectId);
                    const isActive = settings.activeTaskId === task.id;
                    return (
                      <div
                        key={task.id}
                        className="flex items-start gap-3 py-3 group"
                        style={{ borderColor: 'var(--st-border)' }}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          aria-label={task.completed ? `"${task.title}" tamamlandı işaretini kaldır` : `"${task.title}" tamamlandı`}
                          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer"
                          style={{
                            borderColor: task.completed ? 'var(--st-accent)' : 'var(--st-border)',
                            backgroundColor: task.completed ? 'var(--st-accent)' : 'transparent',
                            color: '#FFFFFF',
                          }}
                        >
                          {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectActiveTask(isActive ? null : task.id)}
                          className="flex-1 text-left cursor-pointer"
                        >
                          <p
                            className={`text-sm leading-snug ${task.completed ? 'line-through opacity-50' : ''}`}
                            style={{ color: isActive ? 'var(--st-accent)' : 'var(--st-text-primary)' }}
                          >
                            {task.title}
                          </p>
                          <p className="mt-1 text-xs flex items-center gap-1.5" style={{ color: 'var(--st-text-muted)' }}>
                            <span>{subj?.name ?? 'Genel'}</span>
                            {isActive && (
                              <>
                                <span>·</span>
                                <span style={{ color: 'var(--st-accent)' }}>Aktif odak</span>
                              </>
                            )}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={`"${task.title}" sil`}
                          className="p-1.5 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
                          style={{ color: 'var(--st-text-muted)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}

          {panel === 'sound' && (
            <>
              <div className="flex items-center justify-between">
                <p className="text-xs" style={{ color: 'var(--st-text-secondary)' }}>
                  Çevrimdışı sentezlenen sesleri karıştırabilirsin
                </p>
                <button
                  type="button"
                  onClick={onStopAllSounds}
                  className="flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium cursor-pointer"
                  style={{ borderColor: 'var(--st-border)', color: 'var(--st-text-secondary)' }}
                >
                  <VolumeX className="h-3 w-3" />
                  <span>Sustur</span>
                </button>
              </div>

              <div className="space-y-3.5">
                {AMBIENT_SOUNDS.map((sound) => {
                  const vol = settings.ambientVolumes[sound.id] ?? 0;
                  const active = vol > 0;
                  return (
                    <div key={sound.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <button
                          type="button"
                          onClick={() => onSetAmbientVolume(sound.id, active ? 0 : 0.45)}
                          className="flex items-center gap-2 font-medium cursor-pointer"
                          style={{ color: active ? 'var(--st-text-primary)' : 'var(--st-text-secondary)' }}
                        >
                          <Volume2 className="h-3.5 w-3.5" style={{ color: active ? 'var(--st-accent)' : 'var(--st-text-muted)' }} />
                          <span>{sound.label}</span>
                        </button>
                        <span className="tabular-nums font-mono" style={{ color: 'var(--st-text-muted)' }}>
                          {Math.round(vol * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={vol}
                        aria-label={`${sound.label} ses seviyesi`}
                        onChange={(e) => onSetAmbientVolume(sound.id, parseFloat(e.target.value))}
                        className="st-slider"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t space-y-3" style={{ borderColor: 'var(--st-border)' }}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium flex items-center gap-2">
                    <Bell className="h-4 w-4" style={{ color: 'var(--st-accent)' }} />
                    Süre Sonu Alarmı
                  </span>
                  <button
                    type="button"
                    onClick={() => audioEngine.playAlarm(settings.alarmSound, settings.alarmVolume)}
                    className="rounded-full border px-3 py-1 text-xs font-medium cursor-pointer"
                    style={{ borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
                  >
                    Dene
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {ALARM_SOUNDS.map((alarm) => {
                    const active = settings.alarmSound === alarm.id;
                    return (
                      <button
                        key={alarm.id}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ alarmSound: alarm.id as AlarmSoundId });
                          audioEngine.playAlarm(alarm.id as AlarmSoundId, settings.alarmVolume);
                        }}
                        className="rounded-xl border px-3 py-2 text-xs font-medium text-left transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--st-surface-active)' : 'var(--st-surface)',
                          borderColor: active ? 'var(--st-accent)' : 'var(--st-border)',
                          color: active ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
                        }}
                      >
                        {alarm.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span style={{ color: 'var(--st-text-secondary)' }}>Alarm seviyesi</span>
                  <span className="tabular-nums font-mono" style={{ color: 'var(--st-text-muted)' }}>
                    {Math.round(settings.alarmVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={settings.alarmVolume}
                  aria-label="Alarm ses seviyesi"
                  onChange={(e) => onUpdateSettings({ alarmVolume: parseFloat(e.target.value) })}
                  className="st-slider"
                />
              </div>
            </>
          )}

          {panel === 'style' && (
            <>
              {/* Digit Style */}
              <div className="space-y-2.5">
                <p className="text-xs font-medium" style={{ color: 'var(--st-text-secondary)' }}>
                  Zamanlayıcı Stili
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'classic', label: 'Klasik', preview: '25:00' },
                      { id: 'flip', label: 'Flip Saat', preview: '25 | 00' },
                      { id: 'studio', label: 'Stüdyo', preview: '◯ 25' },
                    ] as Array<{ id: TimerStyleVariant; label: string; preview: string }>
                  ).map((item) => {
                    const active = settings.timerStyle === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onUpdateSettings({ timerStyle: item.id })}
                        className="flex flex-col items-center gap-1 rounded-xl border p-3 transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--st-surface-active)' : 'var(--st-surface)',
                          borderColor: active ? 'var(--st-accent)' : 'var(--st-border)',
                        }}
                      >
                        <span className="font-display text-sm font-semibold tabular-nums">{item.preview}</span>
                        <span className="text-xs" style={{ color: 'var(--st-text-secondary)' }}>
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Digit Size */}
              <div className="space-y-2.5">
                <p className="text-xs font-medium" style={{ color: 'var(--st-text-secondary)' }}>
                  Rakam Boyutu
                </p>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl p-1 border" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
                  {(
                    [
                      { id: 'small', label: 'Küçük' },
                      { id: 'medium', label: 'Orta' },
                      { id: 'large', label: 'Büyük' },
                    ] as Array<{ id: DigitSize; label: string }>
                  ).map((sz) => {
                    const active = settings.digitSize === sz.id;
                    return (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() => onUpdateSettings({ digitSize: sz.id })}
                        className="rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--st-surface-active)' : 'transparent',
                          color: active ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
                        }}
                      >
                        {sz.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Themes */}
              <div className="space-y-2.5">
                <p className="text-xs font-medium" style={{ color: 'var(--st-text-secondary)' }}>
                  Renk Teması
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {THEMES.map((theme) => {
                    const active = settings.themeId === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => onUpdateSettings({ themeId: theme.id })}
                        className="flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--st-surface-active)' : 'var(--st-surface)',
                          borderColor: active ? 'var(--st-accent)' : 'var(--st-border)',
                        }}
                      >
                        <span
                          className="h-5 w-5 rounded-full shrink-0 border border-white/20"
                          style={{ background: theme.swatch }}
                        />
                        <span className="text-xs font-medium truncate">{theme.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ambient Effect */}
              <div className="space-y-2.5">
                <p className="text-xs font-medium" style={{ color: 'var(--st-text-secondary)' }}>
                  Köşe Atmosferi
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'none', label: 'Kapalı' },
                      { id: 'snow', label: 'Kar Yağışı' },
                      { id: 'fireflies', label: 'Işık Parçacıkları' },
                      { id: 'rain-glass', label: 'Yağmur Damlaları' },
                    ] as Array<{ id: AmbientEffect; label: string }>
                  ).map((fx) => {
                    const active = settings.ambientEffect === fx.id;
                    return (
                      <button
                        key={fx.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ambientEffect: fx.id })}
                        className="rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--st-surface-active)' : 'var(--st-surface)',
                          borderColor: active ? 'var(--st-accent)' : 'var(--st-border)',
                        }}
                      >
                        {fx.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Display Toggles */}
              <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--st-border)' }}>
                {[
                  {
                    label: '24 saat formatı (Saat modu)',
                    checked: settings.use24HourClock,
                    onChange: (v: boolean) => onUpdateSettings({ use24HourClock: v }),
                  },
                  {
                    label: 'Saat modunda saniyeleri göster',
                    checked: settings.showSecondsInClock,
                    onChange: (v: boolean) => onUpdateSettings({ showSecondsInClock: v }),
                  },
                  {
                    label: 'Motivasyon sözlerini göster',
                    checked: settings.showQuotes,
                    onChange: (v: boolean) => onUpdateSettings({ showQuotes: v }),
                  },
                ].map((toggle) => (
                  <label key={toggle.label} className="flex items-center justify-between gap-3 cursor-pointer text-xs">
                    <span style={{ color: 'var(--st-text-secondary)' }}>{toggle.label}</span>
                    <input
                      type="checkbox"
                      checked={toggle.checked}
                      onChange={(e) => toggle.onChange(e.target.checked)}
                      className="h-4 w-4 accent-purple-500 cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </>
          )}

          {panel === 'room' && (
            <>
              <div className="space-y-3">
                <p className="text-xs font-medium" style={{ color: 'var(--st-text-secondary)' }}>
                  Pomodoro Aralıkları (dakika)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: '25/5', focus: 25, short: 5, long: 15 },
                    { label: '50/10', focus: 50, short: 10, long: 20 },
                    { label: '90/20', focus: 90, short: 20, long: 30 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        onUpdatePomodoro({
                          focusMinutes: preset.focus,
                          shortBreakMinutes: preset.short,
                          longBreakMinutes: preset.long,
                        })
                      }
                      className="rounded-xl border py-2 text-xs font-medium tabular-nums cursor-pointer"
                      style={{
                        backgroundColor:
                          settings.pomodoro.focusMinutes === preset.focus ? 'var(--st-surface-active)' : 'var(--st-surface)',
                        borderColor:
                          settings.pomodoro.focusMinutes === preset.focus ? 'var(--st-accent)' : 'var(--st-border)',
                      }}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <label className="space-y-1 text-xs">
                    <span style={{ color: 'var(--st-text-muted)' }}>Odak</span>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={settings.pomodoro.focusMinutes}
                      onChange={(e) => onUpdatePomodoro({ focusMinutes: Math.max(1, Math.min(180, Number(e.target.value) || 25)) })}
                      className="w-full rounded-xl border px-3 py-2 tabular-nums text-sm focus:outline-none"
                      style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span style={{ color: 'var(--st-text-muted)' }}>Kısa mola</span>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={settings.pomodoro.shortBreakMinutes}
                      onChange={(e) => onUpdatePomodoro({ shortBreakMinutes: Math.max(1, Math.min(60, Number(e.target.value) || 5)) })}
                      className="w-full rounded-xl border px-3 py-2 tabular-nums text-sm focus:outline-none"
                      style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span style={{ color: 'var(--st-text-muted)' }}>Uzun mola</span>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={settings.pomodoro.longBreakMinutes}
                      onChange={(e) => onUpdatePomodoro({ longBreakMinutes: Math.max(1, Math.min(90, Number(e.target.value) || 15)) })}
                      className="w-full rounded-xl border px-3 py-2 tabular-nums text-sm focus:outline-none"
                      style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--st-border)' }}>
                <p className="text-xs font-medium" style={{ color: 'var(--st-text-secondary)' }}>
                  MacBook Air M1 Odak Ayarları
                </p>
                <label className="flex items-center justify-between gap-3 cursor-pointer text-xs">
                  <span style={{ color: 'var(--st-text-secondary)' }}>Ekranı açık tut (Wake Lock)</span>
                  <input
                    type="checkbox"
                    checked={settings.keepScreenAwake}
                    onChange={(e) => onUpdateSettings({ keepScreenAwake: e.target.checked })}
                    className="h-4 w-4 accent-purple-500 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 cursor-pointer text-xs">
                  <span style={{ color: 'var(--st-text-secondary)' }}>Mola otomatik başlasın</span>
                  <input
                    type="checkbox"
                    checked={settings.pomodoro.autoStartBreaks}
                    onChange={(e) => onUpdatePomodoro({ autoStartBreaks: e.target.checked })}
                    className="h-4 w-4 accent-purple-500 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 cursor-pointer text-xs">
                  <span style={{ color: 'var(--st-text-secondary)' }}>Odak otomatik başlasın</span>
                  <input
                    type="checkbox"
                    checked={settings.pomodoro.autoStartFocus}
                    onChange={(e) => onUpdatePomodoro({ autoStartFocus: e.target.checked })}
                    className="h-4 w-4 accent-purple-500 cursor-pointer"
                  />
                </label>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs" style={{ color: 'var(--st-text-secondary)' }}>
                    macOS masaüstü bildirimi
                  </span>
                  <button
                    type="button"
                    onClick={onRequestNotificationPermission}
                    className="rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer"
                    style={{ borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
                  >
                    {settings.enableNotifications ? 'Aktif' : 'İzin Ver'}
                  </button>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--st-border)' }}>
                <p className="text-xs font-medium" style={{ color: 'var(--st-text-secondary)' }}>
                  Hedefler
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1 text-xs">
                    <span style={{ color: 'var(--st-text-muted)' }}>Günlük (dk)</span>
                    <input
                      type="number"
                      min={15}
                      max={720}
                      value={settings.dailyGoalMinutes}
                      onChange={(e) => onUpdateSettings({ dailyGoalMinutes: Math.max(15, Number(e.target.value) || 120) })}
                      className="w-full rounded-xl border px-3 py-2 tabular-nums text-sm focus:outline-none"
                      style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span style={{ color: 'var(--st-text-muted)' }}>Haftalık (saat)</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={settings.weeklyGoalHours}
                      onChange={(e) => onUpdateSettings({ weeklyGoalHours: Math.max(1, Number(e.target.value) || 20) })}
                      className="w-full rounded-xl border px-3 py-2 tabular-nums text-sm focus:outline-none"
                      style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
                    />
                  </label>
                </div>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
