import {
  Check,
  Download,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import type {
  AppSettings,
  AppView,
  StudyHabit,
  StudySession,
  StudyTask,
  SubjectLabel,
  TaskPriority,
} from '../types/study';
import {
  buildHourlyDistribution,
  buildLastNDaysBuckets,
  buildSubjectBreakdown,
  calculateHabitStreak,
  calculateStreakDays,
  formatDurationShort,
  getCurrentWeekDays,
  getPlantStage,
  sessionsToCSV,
  toLocalDateKey,
} from '../utils/timerLogic';
import { SUBJECT_COLORS } from '../utils/themes';
import { StudyPlantView } from './StudyPlantView';

interface ProgressViewsProps {
  view: Exclude<AppView, 'timer'>;
  onSelectView: (view: AppView) => void;
  subjects: SubjectLabel[];
  sessions: StudySession[];
  tasks: StudyTask[];
  habits: StudyHabit[];
  settings: AppSettings;
  onAddSession: (session: Omit<StudySession, 'id'>) => void;
  onDeleteSession: (id: string) => void;
  onAddTask: (title: string, subjectId: string, priority: TaskPriority, estimatedPomodoros: number, dueDate?: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onFocusTask: (task: StudyTask) => void;
  onAddHabit: (name: string, targetDaysPerWeek: number, color: string) => void;
  onToggleHabitDate: (habitId: string, dateKey: string) => void;
  onDeleteHabit: (habitId: string) => void;
  onAddSubject: (name: string, color: string, goalHoursPerWeek: number) => void;
  onUpdateSubjectGoal: (id: string, goalHoursPerWeek: number) => void;
  onDeleteSubject: (id: string) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

const SUB_TABS: Array<{ id: Exclude<AppView, 'timer'>; label: string }> = [
  { id: 'dashboard', label: 'Özet' },
  { id: 'analytics', label: 'Analitik' },
  { id: 'sessions', label: 'Oturumlar' },
  { id: 'planner', label: 'Planlayıcı' },
  { id: 'habits', label: 'Alışkanlıklar' },
  { id: 'labels', label: 'Dersler' },
  { id: 'plant', label: 'Çalışma Bitkisi' },
];

export function ProgressViews({
  view,
  onSelectView,
  subjects,
  sessions,
  tasks,
  habits,
  settings,
  onAddSession,
  onDeleteSession,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onFocusTask,
  onAddHabit,
  onToggleHabitDate,
  onDeleteHabit,
  onAddSubject,
  onUpdateSubjectGoal,
  onDeleteSubject,
  onUpdateSettings,
}: ProgressViewsProps) {
  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [sessionSearch, setSessionSearch] = useState('');
  const [sessionSubjectFilter, setSessionSubjectFilter] = useState<string>('all');
  const [manualMinutes, setManualMinutes] = useState('25');
  const [manualSubject, setManualSubject] = useState(subjects[0]?.id ?? 'matematik');
  const [manualNote, setManualNote] = useState('');

  const [taskFilter, setTaskFilter] = useState<'all' | 'active' | 'done'>('all');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState(subjects[0]?.id ?? 'matematik');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('medium');
  const [newTaskEst, setNewTaskEst] = useState('2');
  const [newTaskDue, setNewTaskDue] = useState(() => toLocalDateKey(new Date()));

  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitTarget, setNewHabitTarget] = useState('5');
  const [newHabitColor, setNewHabitColor] = useState(SUBJECT_COLORS[0]);

  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectColor, setNewSubjectColor] = useState(SUBJECT_COLORS[2]);
  const [newSubjectGoal, setNewSubjectGoal] = useState('4');

  const todayKey = toLocalDateKey(new Date());
  const weekBuckets = useMemo(() => buildLastNDaysBuckets(sessions, 7), [sessions]);
  const rangeBuckets = useMemo(() => buildLastNDaysBuckets(sessions, rangeDays), [sessions, rangeDays]);
  const hourly = useMemo(() => buildHourlyDistribution(sessions), [sessions]);
  const breakdown = useMemo(() => buildSubjectBreakdown(sessions, subjects), [sessions, subjects]);
  const streak = useMemo(() => calculateStreakDays(sessions), [sessions]);

  const todaySeconds = useMemo(
    () =>
      sessions
        .filter((s) => toLocalDateKey(new Date(s.completedAt)) === todayKey)
        .reduce((sum, s) => sum + s.durationSeconds, 0),
    [sessions, todayKey]
  );

  const weekSeconds = useMemo(
    () => weekBuckets.reduce((sum, b) => sum + b.totalSeconds, 0),
    [weekBuckets]
  );

  const lifetimeSeconds = useMemo(
    () => sessions.reduce((sum, s) => sum + s.durationSeconds, 0),
    [sessions]
  );

  const plantStage = useMemo(() => getPlantStage(lifetimeSeconds), [lifetimeSeconds]);
  const completedTasksCount = tasks.filter((t) => t.completed).length;

  const dailyPct = Math.min(100, Math.round((todaySeconds / Math.max(60, settings.dailyGoalMinutes * 60)) * 100));
  const weeklyPct = Math.min(100, Math.round((weekSeconds / Math.max(3600, settings.weeklyGoalHours * 3600)) * 100));

  const filteredSessions = useMemo(() => {
    const q = sessionSearch.trim().toLowerCase();
    return [...sessions]
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
      .filter((s) => {
        if (sessionSubjectFilter !== 'all' && s.subjectId !== sessionSubjectFilter) return false;
        if (!q) return true;
        const subj = subjects.find((x) => x.id === s.subjectId)?.name ?? '';
        return (
          subj.toLowerCase().includes(q) ||
          (s.taskTitle ?? '').toLowerCase().includes(q) ||
          (s.notes ?? '').toLowerCase().includes(q)
        );
      });
  }, [sessions, sessionSearch, sessionSubjectFilter, subjects]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (taskFilter === 'active') return !t.completed;
      if (taskFilter === 'done') return t.completed;
      return true;
    });
  }, [tasks, taskFilter]);

  const weekDays = useMemo(() => getCurrentWeekDays(), []);

  const handleExportCSV = () => {
    const csv = sessionsToCSV(filteredSessions, subjects);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `timer-oturumlar-${todayKey}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleManualSessionSubmit = (e: FormEvent) => {
    e.preventDefault();
    const mins = parseInt(manualMinutes, 10);
    if (!Number.isFinite(mins) || mins <= 0) return;
    onAddSession({
      subjectId: manualSubject || subjects[0]?.id || 'matematik',
      taskTitle: manualNote.trim() || undefined,
      mode: 'timer',
      durationSeconds: Math.min(720, mins) * 60,
      completedAt: new Date().toISOString(),
    });
    setManualNote('');
  };

  const handleTaskSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddTask(trimmed, newTaskSubject || subjects[0]?.id || 'matematik', newTaskPriority, Math.max(1, parseInt(newTaskEst, 10) || 1), newTaskDue || undefined);
    setNewTaskTitle('');
  };

  const handleHabitSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newHabitName.trim();
    if (!trimmed) return;
    onAddHabit(trimmed, Math.max(1, Math.min(7, parseInt(newHabitTarget, 10) || 5)), newHabitColor);
    setNewHabitName('');
  };

  const handleSubjectSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newSubjectName.trim();
    if (!trimmed) return;
    onAddSubject(trimmed, newSubjectColor, Math.max(1, Math.min(60, parseInt(newSubjectGoal, 10) || 4)));
    setNewSubjectName('');
  };

  const maxBucketMin = Math.max(30, ...rangeBuckets.map((b) => b.minutes));
  const maxWeekBucketMin = Math.max(30, ...weekBuckets.map((b) => b.minutes));
  const maxHourlyMin = Math.max(15, ...hourly);

  return (
    <main className="relative z-10 mx-auto w-full max-w-5xl px-4 sm:px-8 pt-6 pb-20">
      {/* Sub Navigation Tabs */}
      <div className="mb-6 flex items-center gap-1 overflow-x-auto border-b pb-3" style={{ borderColor: 'var(--st-border)' }}>
        {SUB_TABS.map((tab) => {
          const active = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectView(tab.id)}
              className="whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--st-surface-active)' : 'transparent',
                color: active ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* DASHBOARD */}
      {view === 'dashboard' && (
        <div className="st-fade-up space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Çalışma Özeti</h1>
              <p className="mt-1 text-sm" style={{ color: 'var(--st-text-secondary)' }}>
                Günlük ve haftalık odak ilerlemen yerel olarak cihazında saklanır.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectView('timer')}
              className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
              style={{ backgroundColor: 'var(--st-btn-bg)', color: 'var(--st-btn-text)' }}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Odak Başlat</span>
            </button>
          </div>

          {/* 4-column flat stat strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Bugün', value: formatDurationShort(todaySeconds), sub: `Hedef %${dailyPct} (${settings.dailyGoalMinutes} dk)` },
              { label: 'Son 7 Gün', value: formatDurationShort(weekSeconds), sub: `Haftalık %${weeklyPct} (${settings.weeklyGoalHours} sa)` },
              { label: 'Güncel Seri', value: `${streak} gün`, sub: 'Ardışık çalışma günü' },
              { label: 'Tamamlanan Görev', value: `${completedTasksCount} / ${tasks.length}`, sub: `${plantStage.title} aşaması` },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border backdrop-blur-md p-5"
                style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
              >
                <p className="text-xs font-medium" style={{ color: 'var(--st-text-muted)' }}>
                  {stat.label}
                </p>
                <p className="mt-2 font-display text-2xl font-semibold tracking-tight tabular-nums">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs tabular-nums" style={{ color: 'var(--st-text-secondary)' }}>
                  {stat.sub}
                </p>
              </div>
            ))}
          </div>

          {/* Charts split */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div
              className="lg:col-span-2 rounded-2xl border backdrop-blur-md p-6"
              style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-base font-semibold">Son 7 Günlük Çalışma</h2>
                <span className="text-xs tabular-nums" style={{ color: 'var(--st-text-muted)' }}>
                  Dakika bazında
                </span>
              </div>
              <div className="grid grid-cols-7 gap-3 items-end h-44">
                {weekBuckets.map((b) => {
                  const pct = Math.max(b.minutes > 0 ? 10 : 3, Math.round((b.minutes / maxWeekBucketMin) * 100));
                  return (
                    <div key={b.dateKey} className="flex flex-col items-center h-full justify-end gap-2">
                      <div className="w-full flex-1 flex flex-col justify-end items-center gap-1.5">
                        {b.minutes > 0 && (
                          <span className="text-[11px] font-mono tabular-nums" style={{ color: 'var(--st-text-secondary)' }}>
                            {b.minutes}d
                          </span>
                        )}
                        <div
                          className="w-full rounded-lg transition-all duration-300"
                          style={{
                            height: `${pct}%`,
                            background: b.dateKey === todayKey
                              ? 'linear-gradient(180deg, var(--st-accent) 0%, var(--st-accent-2) 100%)'
                              : b.minutes > 0
                                ? 'var(--st-surface-active)'
                                : 'var(--st-border)',
                          }}
                        />
                      </div>
                      <span
                        className="text-xs font-medium"
                        style={{ color: b.dateKey === todayKey ? 'var(--st-text-primary)' : 'var(--st-text-muted)' }}
                      >
                        {b.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              className="rounded-2xl border backdrop-blur-md p-6"
              style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
            >
              <h2 className="font-display text-base font-semibold mb-5">Ders Dağılımı</h2>
              {sessions.length === 0 ? (
                <p className="py-10 text-center text-xs leading-relaxed" style={{ color: 'var(--st-text-muted)' }}>
                  Henüz ders kaydı yok. İlk oturumunu tamamladığında dağılım burada görünecek.
                </p>
              ) : (
                <div className="space-y-4">
                  {breakdown
                    .filter((item) => item.totalSeconds > 0)
                    .slice(0, 6)
                    .map(({ subject, totalSeconds, percentage }) => (
                      <div key={subject.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-medium truncate">
                            <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: subject.color }} />
                            <span className="truncate">{subject.name}</span>
                          </span>
                          <span className="tabular-nums font-mono shrink-0" style={{ color: 'var(--st-text-secondary)' }}>
                            {formatDurationShort(totalSeconds)} · %{percentage}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--st-border)' }}>
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${percentage}%`, backgroundColor: subject.color }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Sessions Table */}
          <div className="rounded-2xl border backdrop-blur-md overflow-hidden" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
            <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'var(--st-border)' }}>
              <h2 className="font-display text-base font-semibold">Son Oturumlar</h2>
              <button
                type="button"
                onClick={() => onSelectView('sessions')}
                className="text-xs font-medium hover:underline cursor-pointer"
                style={{ color: 'var(--st-accent)' }}
              >
                Tümünü gör
              </button>
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--st-border)' }}>
              {sessions.length === 0 ? (
                <p className="p-8 text-center text-sm" style={{ color: 'var(--st-text-muted)' }}>
                  Henüz kaydedilmiş çalışma oturumu yok.
                </p>
              ) : (
                [...sessions]
                  .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
                  .slice(0, 5)
                  .map((s) => {
                    const subj = subjects.find((x) => x.id === s.subjectId);
                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-4 px-6 py-3.5 text-sm"
                        style={{ borderColor: 'var(--st-border)' }}
                      >
                        <div className="min-w-0">
                          <p className="font-medium truncate">{s.taskTitle || subj?.name || 'Odak oturumu'}</p>
                          <p className="text-xs mt-0.5 flex items-center gap-1.5" style={{ color: 'var(--st-text-muted)' }}>
                            <span>{subj?.name ?? 'Genel'}</span>
                            <span>·</span>
                            <span>{s.mode === 'pomodoro' ? 'Pomodoro' : s.mode === 'stopwatch' ? 'Kronometre' : 'Zamanlayıcı'}</span>
                            <span>·</span>
                            <span className="tabular-nums">
                              {new Date(s.completedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </p>
                        </div>
                        <span className="font-mono text-xs font-medium tabular-nums shrink-0" style={{ color: 'var(--st-text-primary)' }}>
                          {formatDurationShort(s.durationSeconds)}
                        </span>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ANALYTICS */}
      {view === 'analytics' && (
        <div className="st-fade-up space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Analitik</h1>
              <p className="mt-1 text-sm" style={{ color: 'var(--st-text-secondary)' }}>
                Zaman içindeki odak yoğunluğunu ve verimli saatlerini keşfet.
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-full border p-1" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
              {([7, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRangeDays(days)}
                  className="rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: rangeDays === days ? 'var(--st-surface-active)' : 'transparent',
                    color: rangeDays === days ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
                  }}
                >
                  Son {days} gün
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border backdrop-blur-md p-6" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
            <h2 className="font-display text-base font-semibold mb-6">Günlük Odak Grafiği ({rangeDays} gün)</h2>
            <div className="flex items-end gap-1.5 sm:gap-2.5 h-52">
              {rangeBuckets.map((b) => {
                const pct = Math.max(b.minutes > 0 ? 6 : 2, Math.round((b.minutes / maxBucketMin) * 100));
                return (
                  <div key={b.dateKey} className="flex-1 flex flex-col items-center justify-end gap-2 h-full" title={`${b.dateKey}: ${b.minutes} dk`}>
                    <div
                      className="w-full rounded-t-md transition-all"
                      style={{
                        height: `${pct}%`,
                        background: b.minutes > 0 ? 'linear-gradient(180deg, var(--st-accent) 0%, var(--st-accent-2) 100%)' : 'var(--st-border)',
                        opacity: b.minutes > 0 ? 0.92 : 0.45,
                      }}
                    />
                    {(rangeDays === 7 || Number(b.label) % 5 === 0 || b.dateKey === todayKey) && (
                      <span className="text-[10px] font-mono tabular-nums" style={{ color: 'var(--st-text-muted)' }}>
                        {b.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border backdrop-blur-md p-6" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
            <h2 className="font-display text-base font-semibold mb-6">Günün En Verimli Saatleri</h2>
            <div className="grid grid-cols-12 sm:grid-cols-24 gap-1 items-end h-36">
              {hourly.map((mins, hour) => {
                const pct = Math.max(mins > 0 ? 12 : 4, Math.round((mins / maxHourlyMin) * 100));
                return (
                  <div key={hour} className="flex flex-col items-center justify-end gap-1.5 h-full" title={`${String(hour).padStart(2, '0')}:00 — ${mins} dk`}>
                    <div
                      className="w-full rounded-sm"
                      style={{
                        height: `${pct}%`,
                        backgroundColor: mins > 0 ? 'var(--st-accent)' : 'var(--st-border)',
                        opacity: mins > 0 ? 0.85 : 0.35,
                      }}
                    />
                    {hour % 4 === 0 && (
                      <span className="text-[10px] font-mono tabular-nums" style={{ color: 'var(--st-text-muted)' }}>
                        {String(hour).padStart(2, '0')}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SESSIONS */}
      {view === 'sessions' && (
        <div className="st-fade-up space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Oturum Geçmişi</h1>
              <p className="mt-1 text-sm" style={{ color: 'var(--st-text-secondary)' }}>
                Toplam {filteredSessions.length} kayıt · {formatDurationShort(filteredSessions.reduce((a, b) => a + b.durationSeconds, 0))}
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
              style={{ borderColor: 'var(--st-border)', color: 'var(--st-text-primary)', backgroundColor: 'var(--st-surface)' }}
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV İndir</span>
            </button>
          </div>

          {/* Quick manual log */}
          <form
            onSubmit={handleManualSessionSubmit}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 rounded-2xl border backdrop-blur-md p-4"
            style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
          >
            <select
              value={manualSubject}
              onChange={(e) => setManualSubject(e.target.value)}
              aria-label="Kayıt dersi"
              className="sm:col-span-3 rounded-xl border px-3 py-2 text-xs focus:outline-none"
              style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <input
              type="text"
              value={manualNote}
              onChange={(e) => setManualNote(e.target.value)}
              placeholder="Çalışılan konu veya görev..."
              aria-label="Çalışılan konu"
              className="sm:col-span-5 rounded-xl border px-3 py-2 text-xs focus:outline-none"
              style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
            />
            <input
              type="number"
              min={1}
              max={720}
              value={manualMinutes}
              onChange={(e) => setManualMinutes(e.target.value)}
              aria-label="Süre (dakika)"
              placeholder="dk"
              className="sm:col-span-2 rounded-xl border px-3 py-2 text-xs tabular-nums focus:outline-none"
              style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
            />
            <button
              type="submit"
              className="sm:col-span-2 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--st-btn-bg)', color: 'var(--st-btn-text)' }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Ekle</span>
            </button>
          </form>

          {/* Search & filter */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'var(--st-text-muted)' }} />
              <input
                type="text"
                value={sessionSearch}
                onChange={(e) => setSessionSearch(e.target.value)}
                placeholder="Oturumlarda ara..."
                aria-label="Oturumlarda ara"
                className="w-full rounded-xl border pl-9 pr-3 py-2 text-xs focus:outline-none"
                style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
              />
            </div>
            <select
              value={sessionSubjectFilter}
              onChange={(e) => setSessionSubjectFilter(e.target.value)}
              aria-label="Derse göre filtrele"
              className="rounded-xl border px-3 py-2 text-xs focus:outline-none"
              style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
            >
              <option value="all" style={{ backgroundColor: '#18181b' }}>Tüm dersler</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id} style={{ backgroundColor: '#18181b' }}>{s.name}</option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl border backdrop-blur-md divide-y overflow-hidden" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
            {filteredSessions.length === 0 ? (
              <p className="p-10 text-center text-sm" style={{ color: 'var(--st-text-muted)' }}>
                Filtreye uygun oturum bulunamadı.
              </p>
            ) : (
              filteredSessions.map((s) => {
                const subj = subjects.find((x) => x.id === s.subjectId);
                return (
                  <div key={s.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm" style={{ borderColor: 'var(--st-border)' }}>
                    <div className="min-w-0">
                      <p className="font-medium truncate">{s.taskTitle || subj?.name || 'Odak oturumu'}</p>
                      <p className="text-xs mt-0.5 flex items-center gap-1.5" style={{ color: 'var(--st-text-muted)' }}>
                        <span>{subj?.name ?? 'Genel'}</span>
                        <span>·</span>
                        <span>{s.mode === 'pomodoro' ? 'Pomodoro' : s.mode === 'stopwatch' ? 'Kronometre' : 'Zamanlayıcı'}</span>
                        <span>·</span>
                        <span className="tabular-nums">{new Date(s.completedAt).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-xs tabular-nums font-medium">{formatDurationShort(s.durationSeconds)}</span>
                      <button
                        type="button"
                        onClick={() => onDeleteSession(s.id)}
                        aria-label="Oturumu sil"
                        className="p-1.5 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
                        style={{ color: 'var(--st-text-muted)' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* PLANNER */}
      {view === 'planner' && (
        <div className="st-fade-up space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Görev Planlayıcı</h1>
              <p className="mt-1 text-sm" style={{ color: 'var(--st-text-secondary)' }}>
                Her görevi tahmini Pomodoro sayısıyla planla ve doğrudan odak moduna geç.
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-full border p-1" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
              {(
                [
                  { id: 'all', label: 'Tümü' },
                  { id: 'active', label: 'Aktif' },
                  { id: 'done', label: 'Biten' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTaskFilter(f.id)}
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: taskFilter === f.id ? 'var(--st-surface-active)' : 'transparent',
                    color: taskFilter === f.id ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleTaskSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 rounded-2xl border backdrop-blur-md p-4" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Örn: Türev testinden 20 soru çöz"
              aria-label="Planlayıcı görev başlığı"
              className="sm:col-span-4 rounded-xl border px-3 py-2 text-xs focus:outline-none"
              style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
            />
            <select
              value={newTaskSubject}
              onChange={(e) => setNewTaskSubject(e.target.value)}
              aria-label="Görev dersi"
              className="sm:col-span-2 rounded-xl border px-2.5 py-2 text-xs focus:outline-none"
              style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
              aria-label="Öncelik"
              className="sm:col-span-2 rounded-xl border px-2.5 py-2 text-xs focus:outline-none"
              style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
            >
              <option value="high">Yüksek öncelik</option>
              <option value="medium">Orta öncelik</option>
              <option value="low">Düşük öncelik</option>
            </select>
            <input
              type="number"
              min={1}
              max={12}
              value={newTaskEst}
              onChange={(e) => setNewTaskEst(e.target.value)}
              aria-label="Tahmini Pomodoro"
              title="Tahmini Pomodoro"
              className="sm:col-span-1 rounded-xl border px-2.5 py-2 text-xs tabular-nums text-center focus:outline-none"
              style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
            />
            <input
              type="date"
              value={newTaskDue}
              onChange={(e) => setNewTaskDue(e.target.value)}
              aria-label="Bitiş tarihi"
              className="sm:col-span-2 rounded-xl border px-2.5 py-2 text-xs focus:outline-none"
              style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
            />
            <button
              type="submit"
              className="sm:col-span-1 flex items-center justify-center rounded-xl py-2 text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--st-btn-bg)', color: 'var(--st-btn-text)' }}
              aria-label="Planlayıcıya ekle"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <div className="rounded-2xl border backdrop-blur-md divide-y overflow-hidden" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
            {filteredTasks.length === 0 ? (
              <p className="p-10 text-center text-sm" style={{ color: 'var(--st-text-muted)' }}>
                Bu görünümde görev bulunmuyor.
              </p>
            ) : (
              filteredTasks.map((task) => {
                const subj = subjects.find((s) => s.id === task.subjectId);
                const priorityText = task.priority === 'high' ? 'Yüksek' : task.priority === 'medium' ? 'Orta' : 'Düşük';
                return (
                  <div key={task.id} className="flex items-center gap-3.5 px-5 py-3.5" style={{ borderColor: 'var(--st-border)' }}>
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      aria-label={`"${task.title}" durumunu değiştir`}
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border cursor-pointer"
                      style={{
                        borderColor: task.completed ? 'var(--st-accent)' : 'var(--st-border)',
                        backgroundColor: task.completed ? 'var(--st-accent)' : 'transparent',
                        color: '#fff',
                      }}
                    >
                      {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium truncate ${task.completed ? 'line-through opacity-50' : ''}`}>
                        {task.title}
                      </p>
                      <p className="text-xs mt-0.5 flex flex-wrap items-center gap-1.5 tabular-nums" style={{ color: 'var(--st-text-muted)' }}>
                        <span>{subj?.name ?? 'Genel'}</span>
                        <span>·</span>
                        <span>{priorityText}</span>
                        <span>·</span>
                        <span>{task.completedPomodoros}/{task.estimatedPomodoros} pomodoro</span>
                        {task.dueDate && (
                          <>
                            <span>·</span>
                            <span>{task.dueDate}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!task.completed && (
                        <button
                          type="button"
                          onClick={() => onFocusTask(task)}
                          className="flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer"
                          style={{ borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
                        >
                          <Play className="h-3 w-3 fill-current" />
                          <span>Odaklan</span>
                        </button>
                      )}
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
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* HABITS */}
      {view === 'habits' && (
        <div className="st-fade-up space-y-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Alışkanlıklar & Hedefler</h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--st-text-secondary)' }}>
              Bu hafta tamamladığın günleri işaretle ve serini canlı tut.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border backdrop-blur-md p-5 flex items-center justify-between gap-4" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--st-text-muted)' }}>Günlük Odak Hedefi (dk)</p>
                <p className="mt-1 text-sm font-medium tabular-nums">Bugün: {formatDurationShort(todaySeconds)} (%{dailyPct})</p>
              </div>
              <input
                type="number"
                min={15}
                max={720}
                value={settings.dailyGoalMinutes}
                aria-label="Günlük hedef dakika"
                onChange={(e) => onUpdateSettings({ dailyGoalMinutes: Math.max(15, Number(e.target.value) || 120) })}
                className="w-20 rounded-xl border px-3 py-2 text-sm tabular-nums text-center focus:outline-none"
                style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)' }}
              />
            </div>
            <div className="rounded-2xl border backdrop-blur-md p-5 flex items-center justify-between gap-4" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--st-text-muted)' }}>Haftalık Odak Hedefi (saat)</p>
                <p className="mt-1 text-sm font-medium tabular-nums">Bu hafta: {formatDurationShort(weekSeconds)} (%{weeklyPct})</p>
              </div>
              <input
                type="number"
                min={1}
                max={100}
                value={settings.weeklyGoalHours}
                aria-label="Haftalık hedef saat"
                onChange={(e) => onUpdateSettings({ weeklyGoalHours: Math.max(1, Number(e.target.value) || 20) })}
                className="w-20 rounded-xl border px-3 py-2 text-sm tabular-nums text-center focus:outline-none"
                style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)' }}
              />
            </div>
          </div>

          <form onSubmit={handleHabitSubmit} className="flex flex-wrap sm:flex-nowrap gap-2.5 rounded-2xl border backdrop-blur-md p-4" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
            <input
              type="text"
              value={newHabitName}
              onChange={(e) => setNewHabitName(e.target.value)}
              placeholder="Yeni çalışma alışkanlığı..."
              aria-label="Yeni alışkanlık adı"
              className="flex-1 min-w-[200px] rounded-xl border px-3.5 py-2 text-xs focus:outline-none"
              style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
            />
            <select
              value={newHabitTarget}
              onChange={(e) => setNewHabitTarget(e.target.value)}
              aria-label="Haftalık hedef gün"
              className="rounded-xl border px-3 py-2 text-xs focus:outline-none"
              style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
            >
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>{n} gün/hafta</option>
              ))}
            </select>
            <div className="flex items-center gap-1.5 px-1">
              {SUBJECT_COLORS.slice(0, 5).map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Renk ${c}`}
                  onClick={() => setNewHabitColor(c)}
                  className="h-5 w-5 rounded-full cursor-pointer transition-transform"
                  style={{
                    backgroundColor: c,
                    transform: newHabitColor === c ? 'scale(1.25)' : 'scale(1)',
                    outline: newHabitColor === c ? '2px solid var(--st-text-primary)' : 'none',
                    outlineOffset: '2px',
                  }}
                />
              ))}
            </div>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              style={{ backgroundColor: 'var(--st-btn-bg)', color: 'var(--st-btn-text)' }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Ekle</span>
            </button>
          </form>

          <div className="rounded-2xl border backdrop-blur-md overflow-x-auto" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
            <table className="w-full min-w-[640px] text-left border-collapse">
              <thead>
                <tr className="border-b text-xs" style={{ borderColor: 'var(--st-border)', color: 'var(--st-text-muted)' }}>
                  <th className="py-3.5 px-5 font-medium">Alışkanlık</th>
                  {weekDays.map((d) => (
                    <th key={d.dateKey} className="py-3.5 px-2 text-center font-medium">
                      <div style={{ color: d.isToday ? 'var(--st-text-primary)' : undefined }}>{d.label}</div>
                      <div className="font-mono text-[10px] tabular-nums">{d.dayNumber}</div>
                    </th>
                  ))}
                  <th className="py-3.5 px-4 text-right font-medium">Seri</th>
                  <th className="py-3.5 px-3" />
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--st-border)' }}>
                {habits.length === 0 ? (
                  <tr>
                    <td colSpan={weekDays.length + 3} className="py-10 text-center text-sm" style={{ color: 'var(--st-text-muted)' }}>
                      Henüz alışkanlık eklenmedi. Yukarıdan kendi alışkanlığını ekleyebilirsin.
                    </td>
                  </tr>
                ) : (
                  habits.map((habit) => {
                    const hStreak = calculateHabitStreak(habit.completedDates);
                    return (
                      <tr key={habit.id} style={{ borderColor: 'var(--st-border)' }}>
                      <td className="py-3.5 px-5 text-sm font-medium">
                        <div>{habit.name}</div>
                        <div className="text-xs font-normal mt-0.5 tabular-nums" style={{ color: 'var(--st-text-muted)' }}>
                          Haftada {habit.targetDaysPerWeek} gün hedef
                        </div>
                      </td>
                      {weekDays.map((d) => {
                        const done = habit.completedDates.includes(d.dateKey);
                        return (
                          <td key={d.dateKey} className="py-3.5 px-2 text-center">
                            <button
                              type="button"
                              aria-label={`${habit.name} - ${d.label} ${done ? 'tamamlandı' : 'tamamlanmadı'}`}
                              onClick={() => onToggleHabitDate(habit.id, d.dateKey)}
                              className="mx-auto flex h-7 w-7 items-center justify-center rounded-lg border transition-all cursor-pointer"
                              style={{
                                borderColor: done ? habit.color : 'var(--st-border)',
                                backgroundColor: done ? habit.color : 'transparent',
                                color: '#FFFFFF',
                              }}
                            >
                              {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-3.5 px-4 text-right text-xs font-mono tabular-nums" style={{ color: 'var(--st-text-secondary)' }}>
                        {hStreak} gün
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteHabit(habit.id)}
                          aria-label={`"${habit.name}" sil`}
                          className="p-1.5 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
                          style={{ color: 'var(--st-text-muted)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LABELS */}
      {view === 'labels' && (
        <div className="st-fade-up space-y-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Ders Etiketleri</h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--st-text-secondary)' }}>
              Çalışma oturumlarını derslere göre renklendirip haftalık hedef saatleri belirle.
            </p>
          </div>

          <form onSubmit={handleSubjectSubmit} className="flex flex-wrap sm:flex-nowrap gap-2.5 rounded-2xl border backdrop-blur-md p-4" style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}>
            <input
              type="text"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="Yeni ders adı..."
              aria-label="Yeni ders adı"
              className="flex-1 min-w-[180px] rounded-xl border px-3.5 py-2 text-xs focus:outline-none"
              style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
            />
            <input
              type="number"
              min={1}
              max={60}
              value={newSubjectGoal}
              onChange={(e) => setNewSubjectGoal(e.target.value)}
              aria-label="Haftalık hedef saat"
              className="w-24 rounded-xl border px-3 py-2 text-xs tabular-nums focus:outline-none"
              style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)', color: 'var(--st-text-primary)' }}
            />
            <div className="flex items-center gap-1.5 px-1">
              {SUBJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Ders rengi ${c}`}
                  onClick={() => setNewSubjectColor(c)}
                  className="h-5 w-5 rounded-full cursor-pointer"
                  style={{
                    backgroundColor: c,
                    outline: newSubjectColor === c ? '2px solid var(--st-text-primary)' : 'none',
                    outlineOffset: '2px',
                  }}
                />
              ))}
            </div>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              style={{ backgroundColor: 'var(--st-btn-bg)', color: 'var(--st-btn-text)' }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Ekle</span>
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {breakdown.map(({ subject, totalSeconds, sessionCount }) => (
              <div
                key={subject.id}
                className="flex items-center justify-between gap-4 rounded-2xl border backdrop-blur-md p-5"
                style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="h-3.5 w-3.5 rounded-full shrink-0" style={{ backgroundColor: subject.color }} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{subject.name}</p>
                    <p className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--st-text-muted)' }}>
                      {formatDurationShort(totalSeconds)} · {sessionCount} oturum
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <label className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--st-text-secondary)' }}>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={subject.goalHoursPerWeek}
                      aria-label={`${subject.name} haftalık hedef saat`}
                      onChange={(e) => onUpdateSubjectGoal(subject.id, Math.max(1, Number(e.target.value) || 1))}
                      className="w-14 rounded-lg border px-2 py-1 text-center text-xs tabular-nums focus:outline-none"
                      style={{ backgroundColor: 'var(--st-bg)', borderColor: 'var(--st-border)' }}
                    />
                    <span>sa/hf</span>
                  </label>
                  {subjects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteSubject(subject.id)}
                      aria-label={`"${subject.name}" dersini sil`}
                      className="p-1.5 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
                      style={{ color: 'var(--st-text-muted)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STUDY PLANT */}
      {view === 'plant' && (
        <StudyPlantView
          lifetimeSeconds={lifetimeSeconds}
          todaySeconds={todaySeconds}
          weekSeconds={weekSeconds}
          sessionCount={sessions.length}
          completedTasksCount={completedTasksCount}
          habitCheckCount={habits.reduce((sum, h) => sum + h.completedDates.length, 0)}
          streak={streak}
          topSubjectName={
            breakdown.length > 0 && breakdown[0].totalSeconds > 0
              ? breakdown[0].subject.name
              : undefined
          }
          stage={plantStage}
        />
      )}
    </main>
  );
}
