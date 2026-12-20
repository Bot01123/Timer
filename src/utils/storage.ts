import type {
  AppSettings,
  PersistedState,
  StudyHabit,
  StudySession,
  StudyTask,
  SubjectLabel,
} from '../types/study';
import { toLocalDateKey } from './timerLogic';

export const STORAGE_KEY = 'studiestimer_mac_state_v1';

export const DEFAULT_SUBJECTS: SubjectLabel[] = [
  { id: 'math', name: 'Matematik', color: '#A855F7', goalHoursPerWeek: 6 },
  { id: 'cs', name: 'Yazılım', color: '#EC4899', goalHoursPerWeek: 5 },
  { id: 'physics', name: 'Fizik', color: '#38BDF8', goalHoursPerWeek: 4 },
  { id: 'english', name: 'İngilizce', color: '#10B981', goalHoursPerWeek: 3 },
  { id: 'literature', name: 'Edebiyat & Okuma', color: '#F59E0B', goalHoursPerWeek: 2 },
];

export const DEFAULT_SETTINGS: AppSettings = {
  themeId: 'obsidian',
  timerStyle: 'classic',
  digitSize: 'large',
  ambientEffect: 'none',
  use24HourClock: true,
  showSecondsInClock: true,
  showQuotes: true,
  alarmSound: 'chime',
  alarmVolume: 0.65,
  enableNotifications: false,
  keepScreenAwake: false,
  weeklyGoalHours: 20,
  dailyGoalMinutes: 180,
  pomodoro: {
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    cyclesBeforeLongBreak: 4,
    autoStartBreaks: false,
    autoStartFocus: false,
  },
  activeSubjectId: 'math',
  activeTaskId: 'task-1',
  ambientVolumes: {
    rain: 0,
    fireplace: 0,
    ocean: 0,
    forest: 0,
    brownNoise: 0,
    whiteNoise: 0,
    thunder: 0,
    wind: 0,
    cafe: 0,
    keyboard: 0,
    fan: 0,
    theta: 0,
  },
};

function makeDaysAgoIso(daysAgo: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function makeDateKeyAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return toLocalDateKey(d);
}

export function createSeedState(): PersistedState {
  const sessions: StudySession[] = [
    { id: 'seed-1', subjectId: 'math', taskTitle: 'Türev ve integral soru çözümü', mode: 'pomodoro', durationSeconds: 3000, completedAt: makeDaysAgoIso(0, 10, 15) },
    { id: 'seed-2', subjectId: 'cs', taskTitle: 'Algoritma karmaşıklık notları', mode: 'timer', durationSeconds: 2700, completedAt: makeDaysAgoIso(0, 14, 0) },
    { id: 'seed-3', subjectId: 'physics', taskTitle: 'Elektromanyetizma özet çıkarımı', mode: 'pomodoro', durationSeconds: 1500, completedAt: makeDaysAgoIso(1, 11, 30) },
    { id: 'seed-4', subjectId: 'math', taskTitle: 'Limit test serisi 2', mode: 'pomodoro', durationSeconds: 3000, completedAt: makeDaysAgoIso(1, 16, 45) },
    { id: 'seed-5', subjectId: 'english', taskTitle: 'Akademik okuma & kelime kartları', mode: 'stopwatch', durationSeconds: 2100, completedAt: makeDaysAgoIso(2, 9, 20) },
    { id: 'seed-6', subjectId: 'cs', taskTitle: 'TypeScript tip sistemi pratiği', mode: 'timer', durationSeconds: 4500, completedAt: makeDaysAgoIso(2, 19, 10) },
    { id: 'seed-7', subjectId: 'literature', taskTitle: 'Bölüm 4 analiz okuma', mode: 'timer', durationSeconds: 2400, completedAt: makeDaysAgoIso(3, 20, 0) },
    { id: 'seed-8', subjectId: 'physics', taskTitle: 'Optik deneme soruları', mode: 'pomodoro', durationSeconds: 3000, completedAt: makeDaysAgoIso(4, 15, 0) },
    { id: 'seed-9', subjectId: 'math', taskTitle: 'Matris ve determinant tekrar', mode: 'pomodoro', durationSeconds: 3600, completedAt: makeDaysAgoIso(5, 13, 30) },
    { id: 'seed-10', subjectId: 'english', taskTitle: 'Dinleme pratiği (podcast)', mode: 'stopwatch', durationSeconds: 1800, completedAt: makeDaysAgoIso(6, 18, 0) },
    { id: 'seed-11', subjectId: 'cs', taskTitle: 'Veri yapıları ağaç dolaşımı', mode: 'timer', durationSeconds: 5400, completedAt: makeDaysAgoIso(8, 11, 0) },
  ];

  const tasks: StudyTask[] = [
    {
      id: 'task-1',
      title: 'Türev uygulama testinden 20 soru çöz',
      subjectId: 'math',
      completed: false,
      priority: 'high',
      estimatedPomodoros: 3,
      completedPomodoros: 1,
      dueDate: makeDateKeyAgo(0),
      createdAt: makeDaysAgoIso(0, 8, 30),
    },
    {
      id: 'task-2',
      title: 'Graf algoritmaları özetini tamamla',
      subjectId: 'cs',
      completed: false,
      priority: 'medium',
      estimatedPomodoros: 2,
      completedPomodoros: 1,
      dueDate: makeDateKeyAgo(-1),
      createdAt: makeDaysAgoIso(1, 10, 0),
    },
    {
      id: 'task-3',
      title: 'İngilizce 30 yeni kelime tekrar et',
      subjectId: 'english',
      completed: false,
      priority: 'low',
      estimatedPomodoros: 1,
      completedPomodoros: 0,
      dueDate: makeDateKeyAgo(0),
      createdAt: makeDaysAgoIso(0, 9, 0),
    },
    {
      id: 'task-4',
      title: 'Elektrik alan deneme analizini bitir',
      subjectId: 'physics',
      completed: true,
      priority: 'medium',
      estimatedPomodoros: 2,
      completedPomodoros: 2,
      dueDate: makeDateKeyAgo(1),
      createdAt: makeDaysAgoIso(2, 14, 0),
    },
  ];

  const habits: StudyHabit[] = [
    {
      id: 'habit-1',
      name: 'Sabah ilk 25 dk telefonsuz odak',
      targetDaysPerWeek: 6,
      color: '#A855F7',
      completedDates: [makeDateKeyAgo(0), makeDateKeyAgo(1), makeDateKeyAgo(2), makeDateKeyAgo(3), makeDateKeyAgo(5)],
    },
    {
      id: 'habit-2',
      name: 'Günde 20 sayfa teknik / ders okuma',
      targetDaysPerWeek: 5,
      color: '#38BDF8',
      completedDates: [makeDateKeyAgo(0), makeDateKeyAgo(1), makeDateKeyAgo(4), makeDateKeyAgo(6)],
    },
    {
      id: 'habit-3',
      name: 'Akşam 10 dk gün sonu tekrar notu',
      targetDaysPerWeek: 5,
      color: '#10B981',
      completedDates: [makeDateKeyAgo(1), makeDateKeyAgo(2), makeDateKeyAgo(3)],
    },
  ];

  return {
    subjects: DEFAULT_SUBJECTS,
    sessions,
    tasks,
    habits,
    settings: DEFAULT_SETTINGS,
  };
}

export function loadPersistedState(): PersistedState {
  if (typeof window === 'undefined') {
    return createSeedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedState();
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const seed = createSeedState();
    return {
      subjects: Array.isArray(parsed.subjects) && parsed.subjects.length > 0 ? parsed.subjects : seed.subjects,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : seed.sessions,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : seed.tasks,
      habits: Array.isArray(parsed.habits) ? parsed.habits : seed.habits,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
        pomodoro: {
          ...DEFAULT_SETTINGS.pomodoro,
          ...(parsed.settings?.pomodoro ?? {}),
        },
        ambientVolumes: {
          ...DEFAULT_SETTINGS.ambientVolumes,
          ...(parsed.settings?.ambientVolumes ?? {}),
        },
      },
    };
  } catch {
    return createSeedState();
  }
}

export function savePersistedState(state: PersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
