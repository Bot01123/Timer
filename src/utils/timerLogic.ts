import type { PomodoroPhase, PomodoroSettings, StudySession, SubjectLabel } from '../types/study';

export function pad2(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

export function splitSeconds(totalSeconds: number): {
  hours: number;
  minutes: number;
  seconds: number;
} {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return { hours, minutes, seconds };
}

export function formatTimerDisplay(totalSeconds: number, forceHours = false): string {
  const { hours, minutes, seconds } = splitSeconds(totalSeconds);
  if (forceHours || hours > 0) {
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

export function formatDurationShort(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (hours > 0 && minutes > 0) {
    return `${hours} sa ${minutes} dk`;
  }
  if (hours > 0) {
    return `${hours} sa`;
  }
  if (minutes > 0) {
    return `${minutes} dk`;
  }
  return `${safe} sn`;
}

export function clampDurationInput(hours: number, minutes: number, seconds: number): number {
  const h = Math.max(0, Math.min(24, Number.isFinite(hours) ? Math.floor(hours) : 0));
  const m = Math.max(0, Math.min(59, Number.isFinite(minutes) ? Math.floor(minutes) : 0));
  const s = Math.max(0, Math.min(59, Number.isFinite(seconds) ? Math.floor(seconds) : 0));
  const total = h * 3600 + m * 60 + s;
  return Math.min(24 * 3600, total);
}

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

export function getNextPomodoroTransition(
  currentPhase: PomodoroPhase,
  completedFocusCycles: number,
  settings: PomodoroSettings
): { nextPhase: PomodoroPhase; nextCompletedCycles: number; durationSeconds: number } {
  if (currentPhase === 'focus') {
    const nextCycles = completedFocusCycles + 1;
    const isLongBreak = nextCycles % Math.max(1, settings.cyclesBeforeLongBreak) === 0;
    return {
      nextPhase: isLongBreak ? 'longBreak' : 'shortBreak',
      nextCompletedCycles: nextCycles,
      durationSeconds: (isLongBreak ? settings.longBreakMinutes : settings.shortBreakMinutes) * 60,
    };
  }
  return {
    nextPhase: 'focus',
    nextCompletedCycles: completedFocusCycles,
    durationSeconds: settings.focusMinutes * 60,
  };
}

export function getPomodoroDurationSeconds(
  phase: PomodoroPhase,
  settings: PomodoroSettings
): number {
  if (phase === 'focus') return settings.focusMinutes * 60;
  if (phase === 'shortBreak') return settings.shortBreakMinutes * 60;
  return settings.longBreakMinutes * 60;
}

export function calculateStreakDays(sessions: StudySession[], referenceDate: Date = new Date()): number {
  if (sessions.length === 0) return 0;
  const activeDates = new Set<string>();
  for (const session of sessions) {
    if (session.durationSeconds >= 60) {
      activeDates.add(toLocalDateKey(new Date(session.completedAt)));
    }
  }
  if (activeDates.size === 0) return 0;

  const cursor = new Date(referenceDate);
  cursor.setHours(12, 0, 0, 0);

  // If today has no session yet, allow streak ending yesterday
  if (!activeDates.has(toLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeDates.has(toLocalDateKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (activeDates.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function calculateHabitStreak(completedDates: string[], referenceDate: Date = new Date()): number {
  const dateSet = new Set(completedDates);
  const cursor = new Date(referenceDate);
  cursor.setHours(12, 0, 0, 0);
  if (!dateSet.has(toLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!dateSet.has(toLocalDateKey(cursor))) {
      return 0;
    }
  }
  let streak = 0;
  while (dateSet.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export interface DailyBucket {
  dateKey: string;
  label: string;
  totalSeconds: number;
  minutes: number;
}

const TURKISH_WEEKDAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

export function buildLastNDaysBuckets(
  sessions: StudySession[],
  days: number,
  referenceDate: Date = new Date()
): DailyBucket[] {
  const totalsByDay = new Map<string, number>();
  for (const session of sessions) {
    const key = toLocalDateKey(new Date(session.completedAt));
    totalsByDay.set(key, (totalsByDay.get(key) ?? 0) + session.durationSeconds);
  }

  const buckets: DailyBucket[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(referenceDate);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = toLocalDateKey(d);
    const totalSeconds = totalsByDay.get(key) ?? 0;
    const label =
      days <= 7
        ? TURKISH_WEEKDAYS_SHORT[d.getDay()]
        : `${d.getDate()}`;
    buckets.push({
      dateKey: key,
      label,
      totalSeconds,
      minutes: Math.round(totalSeconds / 60),
    });
  }
  return buckets;
}

export function buildSubjectBreakdown(
  sessions: StudySession[],
  subjects: SubjectLabel[]
): Array<{ subject: SubjectLabel; totalSeconds: number; percentage: number; sessionCount: number }> {
  const map = new Map<string, { totalSeconds: number; count: number }>();
  let grandTotal = 0;

  for (const session of sessions) {
    const current = map.get(session.subjectId) ?? { totalSeconds: 0, count: 0 };
    current.totalSeconds += session.durationSeconds;
    current.count += 1;
    map.set(session.subjectId, current);
    grandTotal += session.durationSeconds;
  }

  return subjects
    .map((subject) => {
      const entry = map.get(subject.id) ?? { totalSeconds: 0, count: 0 };
      return {
        subject,
        totalSeconds: entry.totalSeconds,
        percentage: grandTotal > 0 ? Math.round((entry.totalSeconds / grandTotal) * 100) : 0,
        sessionCount: entry.count,
      };
    })
    .sort((a, b) => b.totalSeconds - a.totalSeconds);
}

export function buildHourlyDistribution(sessions: StudySession[]): number[] {
  const hours = Array.from({ length: 24 }, () => 0);
  for (const session of sessions) {
    const d = new Date(session.completedAt);
    const hour = d.getHours();
    if (hour >= 0 && hour < 24) {
      hours[hour] += Math.round(session.durationSeconds / 60);
    }
  }
  return hours;
}

export interface PlantStage {
  stage: number;
  title: string;
  description: string;
  minHours: number;
  nextHours: number | null;
  progressPercent: number;
}

const PLANT_STAGES: Array<{ stage: number; title: string; description: string; minHours: number }> = [
  { stage: 1, title: 'Tohum', description: 'İlk odak blokların toprağı besliyor.', minHours: 0 },
  { stage: 2, title: 'Filiz', description: 'İlk yaprakların gün ışığına ulaştı.', minHours: 2 },
  { stage: 3, title: 'Genç Fidan', description: 'Düzenli çalışma alışkanlığı kök salıyor.', minHours: 8 },
  { stage: 4, title: 'Yapraklı Bitki', description: 'Derin odaklanma rutinin güçleniyor.', minHours: 20 },
  { stage: 5, title: 'Çiçeklenen Bitki', description: 'Emeğin tomurcuk verip çiçek açtı.', minHours: 45 },
  { stage: 6, title: 'Ulu Ağaç', description: 'Zaman içinde biriken disiplin bir ormana dönüştü.', minHours: 90 },
];

export function getPlantStage(totalStudySeconds: number): PlantStage {
  const totalHours = Math.max(0, totalStudySeconds / 3600);
  let active = PLANT_STAGES[0];
  let nextStage: (typeof PLANT_STAGES)[number] | null = PLANT_STAGES[1];

  for (let i = 0; i < PLANT_STAGES.length; i += 1) {
    if (totalHours >= PLANT_STAGES[i].minHours) {
      active = PLANT_STAGES[i];
      nextStage = PLANT_STAGES[i + 1] ?? null;
    }
  }

  const progressPercent = nextStage
    ? Math.min(
        100,
        Math.round(((totalHours - active.minHours) / (nextStage.minHours - active.minHours)) * 100)
      )
    : 100;

  return {
    stage: active.stage,
    title: active.title,
    description: active.description,
    minHours: active.minHours,
    nextHours: nextStage ? nextStage.minHours : null,
    progressPercent,
  };
}

export function getCurrentWeekDays(referenceDate: Date = new Date()): Array<{
  dateKey: string;
  label: string;
  dayNumber: number;
  isToday: boolean;
}> {
  const todayKey = toLocalDateKey(referenceDate);
  const current = new Date(referenceDate);
  current.setHours(12, 0, 0, 0);
  // Start week on Monday (Pzt)
  const dayOfWeek = current.getDay();
  const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  current.setDate(current.getDate() + offsetToMonday);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(current);
    d.setDate(current.getDate() + i);
    const dateKey = toLocalDateKey(d);
    return {
      dateKey,
      label: TURKISH_WEEKDAYS_SHORT[d.getDay()],
      dayNumber: d.getDate(),
      isToday: dateKey === todayKey,
    };
  });
}

export function sessionsToCSV(sessions: StudySession[], subjects: SubjectLabel[]): string {
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = ['Tarih', 'Ders', 'Görev', 'Mod', 'Süre (dk)', 'Not'].join(',');
  const rows = sessions.map((s) => {
    const date = new Date(s.completedAt).toLocaleString('tr-TR');
    const subjectName = subjectMap.get(s.subjectId) ?? 'Genel';
    const modeName = s.mode === 'pomodoro' ? 'Pomodoro' : s.mode === 'stopwatch' ? 'Kronometre' : 'Zamanlayıcı';
    const minutes = (s.durationSeconds / 60).toFixed(1);
    return [
      escape(date),
      escape(subjectName),
      escape(s.taskTitle ?? ''),
      escape(modeName),
      minutes,
      escape(s.notes ?? ''),
    ].join(',');
  });
  return [header, ...rows].join('\n');
}
