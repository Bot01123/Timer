import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { AmbientCanvas } from './components/AmbientCanvas';
import { ShortcutsModal } from './components/MacOSModals';
import { MiniTimerWidget } from './components/MiniTimerWidget';
import { NativeMiniWindow } from './components/NativeMiniWindow';
import { ProgressViews } from './components/ProgressViews';
import { SettingsView } from './components/SettingsView';
import { TimerStage, type ActiveToolPanel } from './components/TimerStage';
import { ToolDrawers } from './components/ToolDrawers';
import type {
  AmbientSoundId,
  AppSettings,
  AppView,
  PersistedState,
  PomodoroPhase,
  StudySession,
  StudyTask,
  TaskPriority,
  TimerMode,
} from './types/study';
import { audioEngine } from './utils/audioEngine';
import { getBackgroundById } from './utils/backgrounds';
import { getLocalizedSubjectName, UI_TEXT } from './utils/i18n';
import { createEmptyState, loadPersistedState, savePersistedState } from './utils/storage';
import { getThemeById, pickNextLaunchQuoteIndex, STUDY_QUOTES, SUBJECT_COLORS } from './utils/themes';
import {
  clampDurationInput,
  formatTimerDisplay,
  getNextPomodoroTransition,
  getPomodoroDurationSeconds,
  toLocalDateKey,
} from './utils/timerLogic';

// Select one fresh quote per app launch (guaranteed different from the previous launch)
let cachedLaunchQuoteIndex: number | null = null;
function getLaunchQuoteIndex(): number {
  if (cachedLaunchQuoteIndex === null) {
    cachedLaunchQuoteIndex = pickNextLaunchQuoteIndex(STUDY_QUOTES.length);
  }
  return cachedLaunchQuoteIndex;
}

function getInitialNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export default function App() {
  const isMiniMode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('mini') === '1';

  if (isMiniMode) {
    return <NativeMiniWindow />;
  }

  return <MainApp />;
}

function MainApp() {
  const [store, setStore] = useState<PersistedState>(() => loadPersistedState());
  const [launchQuoteIndex] = useState<number>(() => getLaunchQuoteIndex());
  const [view, setView] = useState<AppView>('timer');
  const [mode, setMode] = useState<TimerMode>('timer');

  // Drift-free timer state
  const [timerInitialSec, setTimerInitialSec] = useState(25 * 60);
  const [timerRemainingSec, setTimerRemainingSec] = useState(25 * 60);
  const [pomodoroPhase, setPomodoroPhase] = useState<PomodoroPhase>('focus');
  const [pomoRemainingSec, setPomoRemainingSec] = useState(
    () => store.settings.pomodoro.focusMinutes * 60
  );
  const [completedFocusCycles, setCompletedFocusCycles] = useState(0);
  const [stopwatchSec, setStopwatchSec] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  // Refs for accurate timestamp-based ticking (survives MacBook tab throttling / Spaces switch)
  const targetEndMsRef = useRef<number | null>(null);
  const stopwatchBaseMsRef = useRef<number>(0);
  const latestStoreRef = useRef<PersistedState>(store);
  latestStoreRef.current = store;
  const didPromptNotifRef = useRef(false);

  // UI overlays & desktop ergonomics
  const [activeToolPanel, setActiveToolPanel] = useState<ActiveToolPanel>(null);
  const [isMiniOpen, setIsMiniOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getInitialNotificationPermission());
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const lang = store.settings.language;
  const t = UI_TEXT[lang];
  const theme = useMemo(() => getThemeById(store.settings.themeId), [store.settings.themeId]);
  const activeBg = useMemo(
    () => getBackgroundById(store.settings.backgroundId),
    [store.settings.backgroundId]
  );
  const isNativeMini =
    typeof window !== 'undefined' && Boolean(window.studiesTimerDesktop?.toggleMini);
  const isNativeMac =
    typeof window !== 'undefined' && Boolean(window.studiesTimerDesktop?.isNativeMac);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  // Keep <html lang> in sync with user language selection
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Auto-request notification permission immediately on app launch (once per load)
  useEffect(() => {
    if (didPromptNotifRef.current) return;
    didPromptNotifRef.current = true;
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      setNotificationPermission('unsupported');
      return;
    }
    const current = Notification.permission;
    setNotificationPermission(current);
    if (current === 'granted') {
      setStore((prev) =>
        prev.settings.enableNotifications
          ? prev
          : { ...prev, settings: { ...prev.settings, enableNotifications: true } }
      );
      return;
    }
    if (current === 'default') {
      try {
        Promise.resolve(Notification.requestPermission())
          .then((perm) => {
            setNotificationPermission(perm);
            setStore((prev) => ({
              ...prev,
              settings: { ...prev.settings, enableNotifications: perm === 'granted' },
            }));
          })
          .catch(() => {
            // Silently ignore browsers that require a user gesture
          });
      } catch {
        // Silently ignore environments where requestPermission throws
      }
    }
  }, []);

  // Persist to localStorage whenever store updates and flush on hide/unload
  useEffect(() => {
    savePersistedState(store);
  }, [store]);

  useEffect(() => {
    const flush = () => savePersistedState(latestStoreRef.current);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('beforeunload', flush);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('beforeunload', flush);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Apply theme CSS custom properties
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--st-bg', theme.background);
    root.style.setProperty('--st-bg-gradient', theme.backgroundGradient);
    root.style.setProperty('--st-surface', theme.surface);
    root.style.setProperty('--st-surface-hover', theme.surfaceHover);
    root.style.setProperty('--st-surface-active', theme.surfaceActive);
    root.style.setProperty('--st-border', theme.border);
    root.style.setProperty('--st-text-primary', theme.textPrimary);
    root.style.setProperty('--st-text-secondary', theme.textSecondary);
    root.style.setProperty('--st-text-muted', theme.textMuted);
    root.style.setProperty('--st-btn-bg', theme.primaryBtnBg);
    root.style.setProperty('--st-btn-text', theme.primaryBtnText);
    root.style.setProperty('--st-accent', theme.accent);
    root.style.setProperty('--st-accent-2', theme.accentSecondary);
    root.style.setProperty('--st-nav-bg', theme.navBg);
    root.style.setProperty('--st-flip-bg', theme.flipCardBg);
    root.style.setProperty('--st-flip-top', theme.flipCardTopBg);
    root.style.setProperty('--st-flip-divider', theme.flipDivider);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme.background);
  }, [theme]);

  // Online/offline tracking
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Wake lock for MacBook Air M1 desk clock usage
  useEffect(() => {
    const manageWakeLock = async () => {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (!nav.wakeLock) return;
      if (store.settings.keepScreenAwake && (isRunning || mode === 'clock' || isFullscreen)) {
        try {
          if (!wakeLockRef.current) {
            wakeLockRef.current = await nav.wakeLock.request('screen');
          }
        } catch {
          // Ignore wake lock rejection
        }
      } else if (wakeLockRef.current) {
        try {
          await wakeLockRef.current.release();
        } catch {
          // Ignore release failure
        }
        wakeLockRef.current = null;
      }
    };
    manageWakeLock();
  }, [store.settings.keepScreenAwake, isRunning, mode, isFullscreen]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      audioEngine.stopAll();
    };
  }, []);

  const activeSubject = useMemo(
    () => store.subjects.find((s) => s.id === store.settings.activeSubjectId) ?? store.subjects[0],
    [store.subjects, store.settings.activeSubjectId]
  );

  const activeSubjectLabel = useMemo(
    () => getLocalizedSubjectName(activeSubject, lang),
    [activeSubject, lang]
  );

  const activeTask = useMemo(
    () => store.tasks.find((tItem) => tItem.id === store.settings.activeTaskId && !tItem.completed),
    [store.tasks, store.settings.activeTaskId]
  );

  const activeSoundCount = useMemo(
    () => Object.values(store.settings.ambientVolumes).filter((v) => (v ?? 0) > 0.001).length,
    [store.settings.ambientVolumes]
  );

  const sendDesktopNotification = useCallback(
    (title: string, body: string) => {
      if (!store.settings.enableNotifications) return;
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(title, { body, icon: '/pwa-192x192.png' });
        } catch {
          // Ignore notification errors in restricted contexts
        }
      }
    },
    [store.settings.enableNotifications]
  );

  const recordSession = useCallback(
    (durationSeconds: number, sessionMode: Exclude<TimerMode, 'clock'>) => {
      const safeDur = Math.floor(durationSeconds);
      if (safeDur < 10) return;
      const newSession: StudySession = {
        id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        subjectId: activeSubject?.id ?? store.subjects[0]?.id ?? 'matematik',
        taskTitle: activeTask?.title,
        mode: sessionMode,
        durationSeconds: safeDur,
        completedAt: new Date().toISOString(),
      };
      setStore((prev) => {
        const nextTasks =
          sessionMode === 'pomodoro' && prev.settings.activeTaskId
            ? prev.tasks.map((taskItem) =>
                taskItem.id === prev.settings.activeTaskId
                  ? { ...taskItem, completedPomodoros: taskItem.completedPomodoros + 1 }
                  : taskItem
              )
            : prev.tasks;
        return {
          ...prev,
          sessions: [newSession, ...prev.sessions],
          tasks: nextTasks,
        };
      });
    },
    [activeSubject, activeTask, store.subjects]
  );

  const handlePhaseCompleted = useCallback(() => {
    audioEngine.playAlarm(store.settings.alarmSound, store.settings.alarmVolume);
    const toasts = UI_TEXT[lang].toasts;

    if (mode === 'timer') {
      recordSession(timerInitialSec, 'timer');
      setIsRunning(false);
      targetEndMsRef.current = null;
      setTimerRemainingSec(timerInitialSec);
      showToast(toasts.timerDone);
      sendDesktopNotification('Timer', toasts.timerDone);
      return;
    }

    if (mode === 'pomodoro') {
      if (pomodoroPhase === 'focus') {
        recordSession(store.settings.pomodoro.focusMinutes * 60, 'pomodoro');
      }
      const next = getNextPomodoroTransition(
        pomodoroPhase,
        completedFocusCycles,
        store.settings.pomodoro
      );
      setPomodoroPhase(next.nextPhase);
      setCompletedFocusCycles(next.nextCompletedCycles);
      setPomoRemainingSec(next.durationSeconds);

      const shouldAutoStart =
        next.nextPhase === 'focus'
          ? store.settings.pomodoro.autoStartFocus
          : store.settings.pomodoro.autoStartBreaks;

      if (shouldAutoStart) {
        targetEndMsRef.current = Date.now() + next.durationSeconds * 1000;
        setIsRunning(true);
      } else {
        targetEndMsRef.current = null;
        setIsRunning(false);
      }

      const label =
        next.nextPhase === 'focus'
          ? toasts.focusStarted
          : next.nextPhase === 'longBreak'
            ? toasts.longBreakStarted
            : toasts.shortBreakStarted;
      showToast(label);
      sendDesktopNotification('Timer — Pomodoro', label);
    }
  }, [
    lang,
    mode,
    timerInitialSec,
    pomodoroPhase,
    completedFocusCycles,
    store.settings.alarmSound,
    store.settings.alarmVolume,
    store.settings.pomodoro,
    recordSession,
    showToast,
    sendDesktopNotification,
  ]);

  // High-precision interval loop
  useEffect(() => {
    if (!isRunning || mode === 'clock') return;

    const interval = window.setInterval(() => {
      if (mode === 'stopwatch') {
        const elapsed = Math.floor((Date.now() - stopwatchBaseMsRef.current) / 1000);
        setStopwatchSec(Math.max(0, elapsed));
        return;
      }

      if (targetEndMsRef.current === null) return;
      const remaining = Math.ceil((targetEndMsRef.current - Date.now()) / 1000);
      if (remaining <= 0) {
        if (mode === 'timer') setTimerRemainingSec(0);
        if (mode === 'pomodoro') setPomoRemainingSec(0);
        handlePhaseCompleted();
      } else {
        if (mode === 'timer') setTimerRemainingSec(remaining);
        if (mode === 'pomodoro') setPomoRemainingSec(remaining);
      }
    }, 200);

    return () => window.clearInterval(interval);
  }, [isRunning, mode, handlePhaseCompleted]);

  const currentDisplaySeconds =
    mode === 'timer' ? timerRemainingSec : mode === 'pomodoro' ? pomoRemainingSec : stopwatchSec;

  const currentInitialSeconds =
    mode === 'timer'
      ? timerInitialSec
      : mode === 'pomodoro'
        ? getPomodoroDurationSeconds(pomodoroPhase, store.settings.pomodoro)
        : 0;

  // Live tab title on macOS browser / Dock + Native Menu Bar Tray & All-Spaces Mini Window bridge
  useEffect(() => {
    const formatted = formatTimerDisplay(currentDisplaySeconds, currentDisplaySeconds >= 3600);
    const tag =
      mode === 'pomodoro'
        ? pomodoroPhase === 'focus'
          ? t.phases.focus
          : lang === 'en'
            ? 'Break'
            : 'Mola'
        : mode === 'stopwatch'
          ? t.modes.stopwatch
          : mode === 'clock'
            ? t.modes.clock
            : lang === 'en'
              ? 'Study'
              : 'Çalışma';

    if (isRunning && mode !== 'clock') {
      document.title = `${formatted} — ${tag} | Timer`;
    } else {
      document.title = 'Timer';
    }

    window.studiesTimerDesktop?.updateStatus({
      formatted: mode === 'clock' ? '' : formatted,
      isRunning: isRunning && mode !== 'clock',
      modeLabel: tag,
      subjectName: activeSubjectLabel,
      subjectColor: activeSubject?.color ?? theme.accent,
      isClock: mode === 'clock',
      language: lang,
    });
  }, [
    isRunning,
    mode,
    currentDisplaySeconds,
    pomodoroPhase,
    activeSubjectLabel,
    activeSubject?.color,
    theme.accent,
    lang,
    t.phases.focus,
    t.modes.stopwatch,
    t.modes.clock,
  ]);

  useEffect(() => {
    window.studiesTimerDesktop?.setKeepAwake(
      Boolean(store.settings.keepScreenAwake && (isRunning || mode === 'clock' || isFullscreen))
    );
  }, [store.settings.keepScreenAwake, isRunning, mode, isFullscreen]);

  const handleToggleRun = useCallback(() => {
    if (mode === 'clock') return;
    if (isRunning) {
      setIsRunning(false);
      targetEndMsRef.current = null;
      return;
    }
    if (mode === 'timer') {
      if (timerRemainingSec <= 0) return;
      targetEndMsRef.current = Date.now() + timerRemainingSec * 1000;
    } else if (mode === 'pomodoro') {
      if (pomoRemainingSec <= 0) return;
      targetEndMsRef.current = Date.now() + pomoRemainingSec * 1000;
    } else if (mode === 'stopwatch') {
      stopwatchBaseMsRef.current = Date.now() - stopwatchSec * 1000;
    }
    setIsRunning(true);
  }, [mode, isRunning, timerRemainingSec, pomoRemainingSec, stopwatchSec]);

  const handleReset = useCallback(() => {
    setIsRunning(false);
    targetEndMsRef.current = null;
    if (mode === 'timer') {
      setTimerRemainingSec(timerInitialSec);
    } else if (mode === 'pomodoro') {
      setPomoRemainingSec(getPomodoroDurationSeconds(pomodoroPhase, store.settings.pomodoro));
    } else if (mode === 'stopwatch') {
      setStopwatchSec(0);
      setLaps([]);
    }
  }, [mode, timerInitialSec, pomodoroPhase, store.settings.pomodoro]);

  const handleToggleMini = useCallback(() => {
    const desktop = window.studiesTimerDesktop;
    if (desktop?.toggleMini) {
      desktop.toggleMini();
    } else {
      setIsMiniOpen((prev) => !prev);
    }
  }, []);

  const handleModeChange = useCallback(
    (nextMode: TimerMode) => {
      if (nextMode === mode) return;
      setIsRunning(false);
      targetEndMsRef.current = null;
      setMode(nextMode);
    },
    [mode]
  );

  const handleChangeTimerDuration = useCallback((rawSeconds: number) => {
    const hours = Math.floor(rawSeconds / 3600);
    const minutes = Math.floor((rawSeconds % 3600) / 60);
    const seconds = rawSeconds % 60;
    const clamped = clampDurationInput(hours, minutes, seconds);
    const finalSec = Math.max(0, clamped);
    setTimerInitialSec(finalSec);
    setTimerRemainingSec(finalSec);
    setIsRunning(false);
    targetEndMsRef.current = null;
  }, []);

  const handleSelectPhase = useCallback(
    (phase: PomodoroPhase) => {
      setIsRunning(false);
      targetEndMsRef.current = null;
      setPomodoroPhase(phase);
      setPomoRemainingSec(getPomodoroDurationSeconds(phase, store.settings.pomodoro));
    },
    [store.settings.pomodoro]
  );

  const handleSkipPhase = useCallback(() => {
    setIsRunning(false);
    targetEndMsRef.current = null;
    const next = getNextPomodoroTransition(
      pomodoroPhase,
      completedFocusCycles,
      store.settings.pomodoro
    );
    setPomodoroPhase(next.nextPhase);
    setCompletedFocusCycles(next.nextCompletedCycles);
    setPomoRemainingSec(next.durationSeconds);
  }, [pomodoroPhase, completedFocusCycles, store.settings.pomodoro]);

  const handleFinishSave = useCallback(() => {
    if (mode === 'stopwatch' && stopwatchSec >= 10) {
      recordSession(stopwatchSec, 'stopwatch');
      setIsRunning(false);
      setStopwatchSec(0);
      setLaps([]);
      showToast(UI_TEXT[lang].toasts.stopwatchSaved);
    } else if (mode === 'timer') {
      const elapsed = timerInitialSec - timerRemainingSec;
      if (elapsed >= 10) {
        recordSession(elapsed, 'timer');
        showToast(UI_TEXT[lang].toasts.sessionSaved);
      }
      setIsRunning(false);
      targetEndMsRef.current = null;
      setTimerRemainingSec(timerInitialSec);
    }
  }, [lang, mode, stopwatchSec, timerInitialSec, timerRemainingSec, recordSession, showToast]);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        setIsFullscreen((prev) => !prev);
      });
    } else {
      document.exitFullscreen?.().catch(() => {
        setIsFullscreen(false);
      });
    }
  }, []);

  const handleToggleToolPanel = useCallback((panel: Exclude<ActiveToolPanel, null>) => {
    setActiveToolPanel((prev) => (prev === panel ? null : panel));
  }, []);

  // MacBook Air M1 keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        setActiveToolPanel(null);
        setShowShortcutsModal(false);
        return;
      }

      if (isTyping) return;

      if (e.code === 'Space' && view === 'timer') {
        e.preventDefault();
        handleToggleRun();
      } else if (e.key === 'r' || e.key === 'R') {
        if (view === 'timer') handleReset();
      } else if (e.key === 'f' || e.key === 'F') {
        handleToggleFullscreen();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMini();
      } else if (e.key === 's' || e.key === 'S') {
        handleToggleToolPanel('sound');
      } else if (e.key === 't' || e.key === 'T') {
        handleToggleToolPanel('tasks');
      } else if (e.key === '?') {
        setShowShortcutsModal((prev) => !prev);
      } else if (e.key === '1') {
        setView('timer');
        handleModeChange('timer');
      } else if (e.key === '2') {
        setView('timer');
        handleModeChange('clock');
      } else if (e.key === '3') {
        setView('timer');
        handleModeChange('pomodoro');
      } else if (e.key === '4') {
        setView('timer');
        handleModeChange('stopwatch');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    view,
    handleToggleRun,
    handleReset,
    handleToggleFullscreen,
    handleToggleMini,
    handleToggleToolPanel,
    handleModeChange,
  ]);

  // Listen for native macOS Menu Bar, mini window, & global shortcut commands
  useEffect(() => {
    const desktop = window.studiesTimerDesktop;
    if (!desktop) return;
    const unsubCmd = desktop.onCommand((command) => {
      if (command === 'toggle-run') handleToggleRun();
      if (command === 'reset') handleReset();
      if (command === 'toggle-mini') handleToggleMini();
    });
    const unsubMini = desktop.onMiniOpenChanged?.((open) => {
      setIsMiniOpen(open);
    });
    return () => {
      unsubCmd?.();
      unsubMini?.();
    };
  }, [handleToggleRun, handleReset, handleToggleMini]);

  // Store mutation helpers
  const updateSettings = (patch: Partial<AppSettings>) => {
    setStore((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const updatePomodoro = (patch: Partial<AppSettings['pomodoro']>) => {
    setStore((prev) => {
      const nextPomo = { ...prev.settings.pomodoro, ...patch };
      if (!isRunning && mode === 'pomodoro') {
        setPomoRemainingSec(getPomodoroDurationSeconds(pomodoroPhase, nextPomo));
      }
      return {
        ...prev,
        settings: { ...prev.settings, pomodoro: nextPomo },
      };
    });
  };

  const setAmbientVolume = (id: AmbientSoundId, volume: number) => {
    audioEngine.setVolume(id, volume);
    setStore((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ambientVolumes: {
          ...prev.settings.ambientVolumes,
          [id]: volume,
        },
      },
    }));
  };

  const stopAllSounds = () => {
    audioEngine.stopAll();
    setStore((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ambientVolumes: Object.fromEntries(
          Object.keys(prev.settings.ambientVolumes).map((k) => [k, 0])
        ),
      },
    }));
  };

  const addTask = (
    title: string,
    subjectId: string,
    priority: TaskPriority = 'medium',
    estimatedPomodoros = 2,
    dueDate?: string
  ) => {
    const task: StudyTask = {
      id: `task-${Date.now()}`,
      title,
      subjectId,
      completed: false,
      priority,
      estimatedPomodoros,
      completedPomodoros: 0,
      dueDate,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      tasks: [task, ...prev.tasks],
      settings: {
        ...prev.settings,
        activeTaskId: prev.settings.activeTaskId ?? task.id,
      },
    }));
  };

  const toggleTask = (id: string) => {
    setStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((taskItem) =>
        taskItem.id === id ? { ...taskItem, completed: !taskItem.completed } : taskItem
      ),
    }));
  };

  const deleteTask = (id: string) => {
    setStore((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((taskItem) => taskItem.id !== id),
      settings: {
        ...prev.settings,
        activeTaskId: prev.settings.activeTaskId === id ? null : prev.settings.activeTaskId,
      },
    }));
  };

  const handleFocusTask = (task: StudyTask) => {
    updateSettings({ activeSubjectId: task.subjectId, activeTaskId: task.id });
    setView('timer');
    showToast(`${UI_TEXT[lang].toasts.activeTaskPrefix} ${task.title}`);
  };

  const handleRequestNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setNotificationPermission('unsupported');
      showToast(UI_TEXT[lang].toasts.notifUnsupported);
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      updateSettings({ enableNotifications: perm === 'granted' });
      showToast(
        perm === 'granted' ? UI_TEXT[lang].toasts.notifEnabled : UI_TEXT[lang].toasts.notifDenied
      );
    } catch {
      showToast(UI_TEXT[lang].toasts.notifDenied);
    }
  };

  const handleTestNotification = () => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      handleRequestNotifications();
      return;
    }
    try {
      new Notification(UI_TEXT[lang].toasts.notifTestTitle, {
        body: UI_TEXT[lang].toasts.notifTestBody,
        icon: '/pwa-192x192.png',
      });
    } catch {
      showToast(UI_TEXT[lang].toasts.notifUnsupported);
    }
  };

  const handleExportBackup = () => {
    const json = JSON.stringify(store, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `timer-backup-${toLocalDateKey(new Date())}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(UI_TEXT[lang].toasts.backupDownloaded);
  };

  const handleResetAllData = () => {
    const fresh = createEmptyState();
    fresh.settings.language = lang;
    audioEngine.stopAll();
    setIsRunning(false);
    targetEndMsRef.current = null;
    setTimerInitialSec(25 * 60);
    setTimerRemainingSec(25 * 60);
    setPomodoroPhase('focus');
    setPomoRemainingSec(fresh.settings.pomodoro.focusMinutes * 60);
    setCompletedFocusCycles(0);
    setStopwatchSec(0);
    setLaps([]);
    setStore(fresh);
    showToast(UI_TEXT[lang].toasts.dataReset);
  };

  const handleQuickAddSubject = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const existing = store.subjects.find(
        (s) => s.name.trim().toLocaleLowerCase('tr-TR') === trimmed.toLocaleLowerCase('tr-TR')
      );
      if (existing) {
        updateSettings({ activeSubjectId: existing.id });
        showToast(`${existing.name} ${UI_TEXT[lang].toasts.subjectExists}`);
        return;
      }
      const id = `sub-${Date.now()}`;
      const color = SUBJECT_COLORS[store.subjects.length % SUBJECT_COLORS.length];
      setStore((prev) => ({
        ...prev,
        subjects: [...prev.subjects, { id, name: trimmed, color, goalHoursPerWeek: 3 }],
        settings: { ...prev.settings, activeSubjectId: id },
      }));
      showToast(`"${trimmed}" ${UI_TEXT[lang].toasts.subjectAdded}`);
    },
    [lang, store.subjects, showToast]
  );

  const isSecondaryView = view !== 'timer';
  const hasPhotoBg = Boolean(activeBg.image);

  return (
    <div
      className="relative min-h-dvh w-full overflow-x-hidden transition-colors duration-300"
      style={{
        backgroundColor: 'var(--st-bg)',
        color: 'var(--st-text-primary)',
      }}
    >
      {/* Selected Background Layer (4 scenic photos + minimal gradient) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat transition-all duration-500"
        style={{
          backgroundImage: activeBg.image ? `url(${activeBg.image})` : activeBg.previewGradient,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-colors duration-300"
        style={{
          background: !hasPhotoBg
            ? 'transparent'
            : theme.isLight
              ? isSecondaryView
                ? 'linear-gradient(180deg, rgba(244,244,246,0.82) 0%, rgba(244,244,246,0.90) 100%)'
                : 'linear-gradient(180deg, rgba(244,244,246,0.72) 0%, rgba(244,244,246,0.82) 100%)'
              : isSecondaryView
                ? 'linear-gradient(180deg, rgba(8,12,20,0.68) 0%, rgba(8,12,20,0.62) 48%, rgba(8,12,20,0.80) 100%)'
                : 'linear-gradient(180deg, rgba(8,12,20,0.46) 0%, rgba(8,12,20,0.32) 48%, rgba(8,12,20,0.72) 100%)',
        }}
      />

      <AmbientCanvas
        effect={store.settings.ambientEffect}
        isLight={theme.isLight}
        accentColor={theme.accent}
      />

      {/* Top Navigation Bar */}
      {!isFullscreen && (
        <header
          className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 sm:gap-8 px-4 sm:px-8 border-b"
          style={{
            backgroundColor: 'var(--st-nav-bg)',
            borderColor: 'var(--st-border)',
            backdropFilter: 'blur(18px)',
          }}
        >
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('timer')}
            className="font-display text-[17px] font-semibold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
            style={{ color: 'var(--st-text-primary)' }}
          >
            Timer
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label={lang === 'en' ? 'Main navigation' : 'Ana gezinme'}
            className="hidden md:flex items-center gap-6 text-[13px] font-medium"
          >
            {(
              [
                { id: 'timer', label: t.nav.timer, active: view === 'timer' },
                {
                  id: 'dashboard',
                  label: t.nav.progress,
                  active:
                    view === 'dashboard' ||
                    view === 'analytics' ||
                    view === 'sessions' ||
                    view === 'labels',
                },
                { id: 'planner', label: t.nav.planner, active: view === 'planner' },
                { id: 'habits', label: t.nav.habits, active: view === 'habits' },
                { id: 'plant', label: t.nav.plant, active: view === 'plant' },
                { id: 'settings', label: t.nav.settings, active: view === 'settings' },
              ] as const
            ).map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => setView(link.id)}
                className="whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer"
                style={{
                  color: link.active ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
                  borderColor: link.active ? 'var(--st-accent)' : 'transparent',
                }}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Spacer to keep navigation visually balanced */}
          <div className="hidden md:block w-12 shrink-0" aria-hidden="true" />
        </header>
      )}

      {/* Mobile bottom switcher */}
      {!isFullscreen && (
        <nav
          aria-label={lang === 'en' ? 'Mobile navigation' : 'Mobil gezinme'}
          className="md:hidden flex items-center justify-around border-b px-2 py-2 text-xs overflow-x-auto"
          style={{
            backgroundColor: 'var(--st-nav-bg)',
            borderColor: 'var(--st-border)',
          }}
        >
          {(
            [
              { id: 'timer', label: t.nav.mTimer },
              { id: 'dashboard', label: t.nav.mProgress },
              { id: 'planner', label: t.nav.mPlanner },
              { id: 'habits', label: t.nav.mHabits },
              { id: 'plant', label: t.nav.mPlant },
              { id: 'settings', label: t.nav.mSettings },
            ] as const
          ).map((item) => {
            const active =
              item.id === 'dashboard'
                ? view === 'dashboard' ||
                  view === 'analytics' ||
                  view === 'sessions' ||
                  view === 'labels'
                : view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className="whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1.5 font-medium cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--st-surface-active)' : 'transparent',
                  color: active ? 'var(--st-text-primary)' : 'var(--st-text-secondary)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}

      {/* Main Content */}
      {view === 'timer' ? (
        <TimerStage
          mode={mode}
          onModeChange={handleModeChange}
          isRunning={isRunning}
          displaySeconds={currentDisplaySeconds}
          initialDurationSeconds={currentInitialSeconds}
          pomodoroPhase={pomodoroPhase}
          completedFocusCycles={completedFocusCycles}
          laps={laps}
          isFullscreen={isFullscreen}
          isMiniOpen={isMiniOpen}
          activeToolPanel={activeToolPanel}
          activeSoundCount={activeSoundCount}
          subjects={store.subjects}
          activeSubject={activeSubject}
          activeTask={activeTask}
          settings={store.settings}
          onToggleRun={handleToggleRun}
          onReset={handleReset}
          onFinishSave={handleFinishSave}
          onSkipPhase={handleSkipPhase}
          onAddLap={() => setLaps((prev) => [stopwatchSec, ...prev])}
          onSelectPhase={handleSelectPhase}
          onChangeTimerDuration={handleChangeTimerDuration}
          onSelectPomodoroPreset={(focusMinutes, shortBreakMinutes, longBreakMinutes) => {
            updatePomodoro({ focusMinutes, shortBreakMinutes, longBreakMinutes });
          }}
          onSelectSubject={(subjectId) => updateSettings({ activeSubjectId: subjectId })}
          onAddSubject={handleQuickAddSubject}
          quoteIndex={launchQuoteIndex}
          onToggleToolPanel={handleToggleToolPanel}
          onToggleMini={handleToggleMini}
          onToggleFullscreen={handleToggleFullscreen}
        />
      ) : view === 'settings' ? (
        <SettingsView
          settings={store.settings}
          isMiniOpen={isMiniOpen}
          isNativeMac={isNativeMac}
          notificationPermission={notificationPermission}
          onUpdateSettings={updateSettings}
          onUpdatePomodoro={updatePomodoro}
          onRequestNotifications={handleRequestNotifications}
          onTestNotification={handleTestNotification}
          onToggleMini={handleToggleMini}
          onExportBackup={handleExportBackup}
          onResetAllData={handleResetAllData}
        />
      ) : (
        <ProgressViews
          view={view}
          onSelectView={setView}
          subjects={store.subjects}
          sessions={store.sessions}
          tasks={store.tasks}
          habits={store.habits}
          settings={store.settings}
          onAddSession={(sess) => {
            setStore((prev) => ({
              ...prev,
              sessions: [{ ...sess, id: `sess-${Date.now()}` }, ...prev.sessions],
            }));
            showToast(UI_TEXT[lang].toasts.manualSaved);
          }}
          onDeleteSession={(id) =>
            setStore((prev) => ({ ...prev, sessions: prev.sessions.filter((s) => s.id !== id) }))
          }
          onAddTask={addTask}
          onToggleTask={toggleTask}
          onDeleteTask={deleteTask}
          onFocusTask={handleFocusTask}
          onAddHabit={(name, targetDaysPerWeek, color) =>
            setStore((prev) => ({
              ...prev,
              habits: [
                ...prev.habits,
                { id: `habit-${Date.now()}`, name, targetDaysPerWeek, color, completedDates: [] },
              ],
            }))
          }
          onToggleHabitDate={(habitId, dateKey) =>
            setStore((prev) => ({
              ...prev,
              habits: prev.habits.map((h) => {
                if (h.id !== habitId) return h;
                const exists = h.completedDates.includes(dateKey);
                return {
                  ...h,
                  completedDates: exists
                    ? h.completedDates.filter((d) => d !== dateKey)
                    : [...h.completedDates, dateKey],
                };
              }),
            }))
          }
          onDeleteHabit={(id) =>
            setStore((prev) => ({ ...prev, habits: prev.habits.filter((h) => h.id !== id) }))
          }
          onAddSubject={(name, color, goalHoursPerWeek) =>
            setStore((prev) => ({
              ...prev,
              subjects: [
                ...prev.subjects,
                { id: `sub-${Date.now()}`, name, color, goalHoursPerWeek },
              ],
            }))
          }
          onUpdateSubjectGoal={(id, goalHoursPerWeek) =>
            setStore((prev) => ({
              ...prev,
              subjects: prev.subjects.map((s) =>
                s.id === id ? { ...s, goalHoursPerWeek } : s
              ),
            }))
          }
          onDeleteSubject={(id) =>
            setStore((prev) => {
              const nextSubjects = prev.subjects.filter((s) => s.id !== id);
              return {
                ...prev,
                subjects: nextSubjects,
                settings: {
                  ...prev.settings,
                  activeSubjectId:
                    prev.settings.activeSubjectId === id
                      ? nextSubjects[0]?.id ?? 'matematik'
                      : prev.settings.activeSubjectId,
                },
              };
            })
          }
          onUpdateSettings={updateSettings}
        />
      )}

      {/* Drawers & Floating Controls */}
      <ToolDrawers
        panel={activeToolPanel}
        onClose={() => setActiveToolPanel(null)}
        settings={store.settings}
        onUpdateSettings={updateSettings}
        onUpdatePomodoro={updatePomodoro}
        onSetAmbientVolume={setAmbientVolume}
        onStopAllSounds={stopAllSounds}
        tasks={store.tasks}
        subjects={store.subjects}
        onAddTask={(title, subjectId) => addTask(title, subjectId)}
        onToggleTask={toggleTask}
        onDeleteTask={deleteTask}
        onSelectActiveTask={(taskId) => updateSettings({ activeTaskId: taskId })}
        onRequestNotificationPermission={handleRequestNotifications}
      />

      {/* In-page draggable mini widget fallback for web browsers (Electron uses native all-Spaces window) */}
      {!isNativeMini && (
        <MiniTimerWidget
          isOpen={isMiniOpen}
          mode={mode}
          isRunning={isRunning}
          displaySeconds={currentDisplaySeconds}
          subjectName={activeSubjectLabel}
          subjectColor={activeSubject?.color ?? theme.accent}
          language={lang}
          onToggleRun={handleToggleRun}
          onReset={handleReset}
          onClose={() => setIsMiniOpen(false)}
        />
      )}

      <ShortcutsModal
        isOpen={showShortcutsModal}
        language={lang}
        onClose={() => setShowShortcutsModal(false)}
      />

      {/* Quiet MacBook shortcuts hint button (bottom-right desktop) */}
      {!isFullscreen && (
        <button
          type="button"
          onClick={() => setShowShortcutsModal(true)}
          aria-label={t.shortcutsTitle}
          title={`${t.stage.shortcuts} (?)`}
          className="hidden lg:flex fixed bottom-5 right-5 z-20 h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium cursor-pointer transition-opacity opacity-70 hover:opacity-100"
          style={{
            backgroundColor: 'var(--st-surface)',
            borderColor: 'var(--st-border)',
            color: 'var(--st-text-secondary)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <kbd className="font-mono text-[11px]">?</kbd>
          <span>{t.stage.shortcuts}</span>
        </button>
      )}

      {/* Offline indicator */}
      {!isOnline && (
        <div
          className="fixed bottom-5 left-5 z-40 flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium shadow-lg"
          style={{
            backgroundColor: 'var(--st-bg)',
            borderColor: 'var(--st-border)',
            color: 'var(--st-text-primary)',
          }}
        >
          <WifiOff className="h-3.5 w-3.5 text-amber-400" />
          <span>{t.stage.offline}</span>
        </div>
      )}

      {/* Transient toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="st-fade-up fixed bottom-16 left-1/2 -translate-x-1/2 z-50 rounded-full border px-5 py-2.5 text-xs font-medium shadow-xl whitespace-nowrap"
          style={{
            backgroundColor: 'var(--st-btn-bg)',
            color: 'var(--st-btn-text)',
            borderColor: 'var(--st-border)',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
