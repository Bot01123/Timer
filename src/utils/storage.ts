import type {
  AppSettings,
  PersistedState,
  StudyHabit,
  StudySession,
  StudyTask,
  SubjectLabel,
} from '../types/study';

export const STORAGE_KEY = 'timer_mac_state_v2';
const LEGACY_STORAGE_KEY = 'studiestimer_mac_state_v1';

const LEGACY_SEED_TASK_IDS = new Set(['task-1', 'task-2', 'task-3', 'task-4']);
const LEGACY_SEED_HABIT_IDS = new Set(['habit-1', 'habit-2', 'habit-3']);

export const DEFAULT_SUBJECTS: SubjectLabel[] = [
  { id: 'matematik', name: 'Matematik', color: '#A855F7', goalHoursPerWeek: 6 },
  { id: 'fizik', name: 'Fizik', color: '#38BDF8', goalHoursPerWeek: 4 },
  { id: 'kimya', name: 'Kimya', color: '#10B981', goalHoursPerWeek: 3 },
  { id: 'biyoloji', name: 'Biyoloji', color: '#22C55E', goalHoursPerWeek: 3 },
  { id: 'edebiyat', name: 'Edebiyat', color: '#F59E0B', goalHoursPerWeek: 3 },
  { id: 'cografya', name: 'Coğrafya', color: '#F97316', goalHoursPerWeek: 2 },
  { id: 'tarih', name: 'Tarih', color: '#EF4444', goalHoursPerWeek: 2 },
  { id: 'ingilizce', name: 'İngilizce', color: '#EC4899', goalHoursPerWeek: 3 },
  { id: 'almanca', name: 'Almanca', color: '#6366F1', goalHoursPerWeek: 2 },
];

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'tr',
  backgroundId: 'snow',
  themeId: 'obsidian',
  timerStyle: 'classic',
  digitSize: 'large',
  ambientEffect: 'snow',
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
  activeSubjectId: 'matematik',
  activeTaskId: null,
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

export function createEmptyState(): PersistedState {
  return {
    subjects: DEFAULT_SUBJECTS.map((s) => ({ ...s })),
    sessions: [],
    tasks: [],
    habits: [],
    settings: {
      ...DEFAULT_SETTINGS,
      pomodoro: { ...DEFAULT_SETTINGS.pomodoro },
      ambientVolumes: { ...DEFAULT_SETTINGS.ambientVolumes },
    },
  };
}

function normalizeState(parsed: Partial<PersistedState>, filterLegacySeeds: boolean): PersistedState {
  const empty = createEmptyState();
  const subjects =
    Array.isArray(parsed.subjects) && parsed.subjects.length > 0
      ? filterLegacySeeds
        ? mergeSubjectsWithDefaults(parsed.subjects)
        : parsed.subjects
      : empty.subjects;

  const sessions: StudySession[] = Array.isArray(parsed.sessions)
    ? filterLegacySeeds
      ? parsed.sessions.filter((s) => s && typeof s.id === 'string' && !s.id.startsWith('seed-'))
      : parsed.sessions
    : [];

  const tasks: StudyTask[] = Array.isArray(parsed.tasks)
    ? filterLegacySeeds
      ? parsed.tasks.filter((t) => t && typeof t.id === 'string' && !LEGACY_SEED_TASK_IDS.has(t.id))
      : parsed.tasks
    : [];

  const habits: StudyHabit[] = Array.isArray(parsed.habits)
    ? filterLegacySeeds
      ? parsed.habits.filter((h) => h && typeof h.id === 'string' && !LEGACY_SEED_HABIT_IDS.has(h.id))
      : parsed.habits
    : [];

  const mergedSettings: AppSettings = {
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
  };

  if (!subjects.some((s) => s.id === mergedSettings.activeSubjectId)) {
    mergedSettings.activeSubjectId = subjects[0]?.id ?? DEFAULT_SUBJECTS[0].id;
  }
  if (mergedSettings.activeTaskId && !tasks.some((t) => t.id === mergedSettings.activeTaskId)) {
    mergedSettings.activeTaskId = null;
  }

  return {
    subjects,
    sessions,
    tasks,
    habits,
    settings: mergedSettings,
  };
}

function mergeSubjectsWithDefaults(existing: SubjectLabel[]): SubjectLabel[] {
  const byName = new Set(existing.map((s) => s.name.trim().toLocaleLowerCase('tr-TR')));
  const customOnly = existing.filter(
    (s) => !['math', 'cs', 'physics', 'english', 'literature'].includes(s.id)
  );
  const result = DEFAULT_SUBJECTS.map((s) => ({ ...s }));
  for (const c of customOnly) {
    if (!byName.has(c.name.trim().toLocaleLowerCase('tr-TR'))) continue;
    if (!result.some((r) => r.name.trim().toLocaleLowerCase('tr-TR') === c.name.trim().toLocaleLowerCase('tr-TR'))) {
      result.push(c);
    }
  }
  return result;
}

export function loadPersistedState(): PersistedState {
  if (typeof window === 'undefined') {
    return createEmptyState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return normalizeState(JSON.parse(raw) as Partial<PersistedState>, false);
    }

    // One-time migration from legacy v1 key while stripping all fake seed entries
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const migrated = normalizeState(JSON.parse(legacyRaw) as Partial<PersistedState>, true);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }

    return createEmptyState();
  } catch {
    return createEmptyState();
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
