export type TimerMode = 'timer' | 'clock' | 'pomodoro' | 'stopwatch';

export type TimerStyleVariant = 'classic' | 'flip' | 'studio';

export type DigitSize = 'small' | 'medium' | 'large';

export type AmbientEffect = 'none' | 'snow' | 'fireflies' | 'rain-glass';

export type AppLanguage = 'tr' | 'en';

export type BackgroundId = 'snow' | 'forest' | 'aurora' | 'rainy-window' | 'minimal';

export type PomodoroPhase = 'focus' | 'shortBreak' | 'longBreak';

export type AlarmSoundId = 'chime' | 'bell' | 'soft-pulse' | 'marimba' | 'none';

export type AmbientSoundId =
  | 'rain'
  | 'fireplace'
  | 'ocean'
  | 'forest'
  | 'brownNoise'
  | 'whiteNoise'
  | 'thunder'
  | 'wind'
  | 'cafe'
  | 'keyboard'
  | 'fan'
  | 'theta';

export type AppView =
  | 'timer'
  | 'dashboard'
  | 'analytics'
  | 'sessions'
  | 'planner'
  | 'habits'
  | 'labels'
  | 'plant'
  | 'settings';

export interface ThemeDefinition {
  id: string;
  name: string;
  isLight?: boolean;
  background: string;
  backgroundGradient: string;
  surface: string;
  surfaceHover: string;
  surfaceActive: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  primaryBtnBg: string;
  primaryBtnText: string;
  accent: string;
  accentSecondary: string;
  navBg: string;
  flipCardBg: string;
  flipCardTopBg: string;
  flipDivider: string;
  swatch: string;
}

export interface SubjectLabel {
  id: string;
  name: string;
  color: string;
  goalHoursPerWeek: number;
}

export interface StudySession {
  id: string;
  subjectId: string;
  taskTitle?: string;
  mode: Exclude<TimerMode, 'clock'>;
  durationSeconds: number;
  completedAt: string; // ISO string
  notes?: string;
}

export type TaskPriority = 'low' | 'medium' | 'high';

export interface StudyTask {
  id: string;
  title: string;
  subjectId: string;
  completed: boolean;
  priority: TaskPriority;
  estimatedPomodoros: number;
  completedPomodoros: number;
  dueDate?: string; // YYYY-MM-DD
  createdAt: string;
}

export interface StudyHabit {
  id: string;
  name: string;
  targetDaysPerWeek: number;
  color: string;
  completedDates: string[]; // YYYY-MM-DD
}

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
}

export interface AppSettings {
  language: AppLanguage;
  backgroundId: BackgroundId;
  themeId: string;
  timerStyle: TimerStyleVariant;
  digitSize: DigitSize;
  ambientEffect: AmbientEffect;
  use24HourClock: boolean;
  showSecondsInClock: boolean;
  showQuotes: boolean;
  alarmSound: AlarmSoundId;
  alarmVolume: number; // 0..1
  enableNotifications: boolean;
  keepScreenAwake: boolean;
  weeklyGoalHours: number;
  dailyGoalMinutes: number;
  pomodoro: PomodoroSettings;
  activeSubjectId: string;
  activeTaskId: string | null;
  ambientVolumes: Partial<Record<AmbientSoundId, number>>;
}

export interface PersistedState {
  subjects: SubjectLabel[];
  sessions: StudySession[];
  tasks: StudyTask[];
  habits: StudyHabit[];
  settings: AppSettings;
}

export interface MiniTimerStatusPayload {
  formatted: string;
  isRunning: boolean;
  modeLabel: string;
  subjectName: string;
  subjectColor: string;
  isClock: boolean;
  language?: AppLanguage;
}

export interface DesktopBridge {
  isNativeMac: boolean;
  isElectron?: boolean;
  updateStatus: (payload: MiniTimerStatusPayload) => void;
  setKeepAwake: (enabled: boolean) => void;
  toggleMini?: () => void;
  setMiniOpen?: (open: boolean) => void;
  sendCommand?: (command: 'toggle-run' | 'reset' | 'toggle-mini') => void;
  onCommand: (handler: (command: 'toggle-run' | 'reset' | 'toggle-mini') => void) => () => void;
  onMiniState?: (handler: (payload: MiniTimerStatusPayload) => void) => () => void;
  onMiniOpenChanged?: (handler: (isOpen: boolean) => void) => () => void;
}

declare global {
  interface Window {
    studiesTimerDesktop?: DesktopBridge;
  }
}
