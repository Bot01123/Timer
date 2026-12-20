import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLastNDaysBuckets,
  buildSubjectBreakdown,
  calculateStreakDays,
  clampDurationInput,
  formatDurationShort,
  formatTimerDisplay,
  getNextPomodoroTransition,
  getPlantStage,
  sessionsToCSV,
  toLocalDateKey,
} from './timerLogic';
import type { PomodoroSettings, StudySession, SubjectLabel } from '../types/study';
import { createEmptyState, DEFAULT_SUBJECTS } from './storage';
import { pickNextLaunchQuoteIndex, STUDY_QUOTES } from './themes';

const defaultPomo: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesBeforeLongBreak: 4,
  autoStartBreaks: false,
  autoStartFocus: false,
};

test('formatTimerDisplay formats mm:ss and hh:mm:ss cleanly', () => {
  assert.equal(formatTimerDisplay(1500), '25:00');
  assert.equal(formatTimerDisplay(65), '01:05');
  assert.equal(formatTimerDisplay(3661), '01:01:01');
  assert.equal(formatTimerDisplay(1500, true), '00:25:00');
});

test('clampDurationInput enforces valid 0..24h range', () => {
  assert.equal(clampDurationInput(0, 25, 0), 1500);
  assert.equal(clampDurationInput(30, 10, 0), 24 * 3600);
  assert.equal(clampDurationInput(-2, 5, 10), 310);
});

test('formatDurationShort outputs readable Turkish durations', () => {
  assert.equal(formatDurationShort(45), '45 sn');
  assert.equal(formatDurationShort(1500), '25 dk');
  assert.equal(formatDurationShort(3600), '1 sa');
  assert.equal(formatDurationShort(5400), '1 sa 30 dk');
});

test('Pomodoro transitions trigger short breaks then long break on 4th cycle', () => {
  const t1 = getNextPomodoroTransition('focus', 0, defaultPomo);
  assert.equal(t1.nextPhase, 'shortBreak');
  assert.equal(t1.nextCompletedCycles, 1);
  assert.equal(t1.durationSeconds, 300);

  const t2 = getNextPomodoroTransition('shortBreak', 1, defaultPomo);
  assert.equal(t2.nextPhase, 'focus');
  assert.equal(t2.durationSeconds, 1500);

  const t4 = getNextPomodoroTransition('focus', 3, defaultPomo);
  assert.equal(t4.nextPhase, 'longBreak');
  assert.equal(t4.nextCompletedCycles, 4);
  assert.equal(t4.durationSeconds, 900);
});

test('calculateStreakDays handles consecutive days including yesterday fallback', () => {
  const ref = new Date('2026-12-20T14:00:00');
  const sessions: StudySession[] = [
    { id: '1', subjectId: 'math', mode: 'pomodoro', durationSeconds: 1500, completedAt: '2026-12-19T12:00:00' },
    { id: '2', subjectId: 'math', mode: 'pomodoro', durationSeconds: 1500, completedAt: '2026-12-18T12:00:00' },
    { id: '3', subjectId: 'math', mode: 'timer', durationSeconds: 1800, completedAt: '2026-12-17T12:00:00' },
    { id: '4', subjectId: 'math', mode: 'timer', durationSeconds: 1800, completedAt: '2026-12-14T12:00:00' },
  ];
  assert.equal(calculateStreakDays(sessions, ref), 3);

  const withToday = [
    ...sessions,
    { id: '5', subjectId: 'math', mode: 'timer' as const, durationSeconds: 900, completedAt: '2026-12-20T10:00:00' },
  ];
  assert.equal(calculateStreakDays(withToday, ref), 4);
});

test('buildLastNDaysBuckets and buildSubjectBreakdown aggregate accurately', () => {
  const ref = new Date('2026-12-20T14:00:00');
  const subjects: SubjectLabel[] = [
    { id: 'math', name: 'Matematik', color: '#A855F7', goalHoursPerWeek: 6 },
    { id: 'phys', name: 'Fizik', color: '#38BDF8', goalHoursPerWeek: 4 },
  ];
  const sessions: StudySession[] = [
    { id: '1', subjectId: 'math', mode: 'pomodoro', durationSeconds: 3600, completedAt: '2026-12-20T10:00:00' },
    { id: '2', subjectId: 'phys', mode: 'timer', durationSeconds: 1800, completedAt: '2026-12-19T10:00:00' },
  ];
  const buckets = buildLastNDaysBuckets(sessions, 7, ref);
  assert.equal(buckets.length, 7);
  assert.equal(buckets[6].dateKey, toLocalDateKey(ref));
  assert.equal(buckets[6].minutes, 60);
  assert.equal(buckets[5].minutes, 30);

  const breakdown = buildSubjectBreakdown(sessions, subjects);
  assert.equal(breakdown[0].subject.id, 'math');
  assert.equal(breakdown[0].percentage, 67);
  assert.equal(breakdown[1].subject.id, 'phys');
  assert.equal(breakdown[1].percentage, 33);
});

test('getPlantStage progresses cleanly with lifetime hours', () => {
  assert.equal(getPlantStage(0).title, 'Tohum');
  assert.equal(getPlantStage(3 * 3600).title, 'Filiz');
  assert.equal(getPlantStage(10 * 3600).title, 'Genç Fidan');
  assert.equal(getPlantStage(100 * 3600).stage, 6);
  assert.equal(getPlantStage(100 * 3600).nextHours, null);
});

test('sessionsToCSV escapes quotes and outputs Turkish header', () => {
  const subjects: SubjectLabel[] = [
    { id: 'cs', name: 'Yazılım', color: '#EC4899', goalHoursPerWeek: 5 },
  ];
  const sessions: StudySession[] = [
    {
      id: 's1',
      subjectId: 'cs',
      taskTitle: 'React "Hooks" tekrar',
      mode: 'pomodoro',
      durationSeconds: 1500,
      completedAt: '2026-12-20T10:00:00',
    },
  ];
  const csv = sessionsToCSV(sessions, subjects);
  assert.match(csv, /^Tarih,Ders,Görev,Mod,Süre \(dk\),Not/);
  assert.match(csv, /React ""Hooks"" tekrar/);
  assert.match(csv, /25\.0/);
});

test('createEmptyState has zero fake records and exact 9 Turkish subjects', () => {
  const empty = createEmptyState();
  assert.equal(empty.sessions.length, 0);
  assert.equal(empty.tasks.length, 0);
  assert.equal(empty.habits.length, 0);
  assert.equal(empty.settings.ambientEffect, 'snow');
  assert.deepEqual(
    DEFAULT_SUBJECTS.map((s) => s.name),
    ['Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Edebiyat', 'Coğrafya', 'Tarih', 'İngilizce', 'Almanca']
  );
});

test('pickNextLaunchQuoteIndex never repeats the immediately previous launch quote', () => {
  const mem = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, v); },
  };
  let prev = -1;
  for (let i = 0; i < 15; i += 1) {
    const next = pickNextLaunchQuoteIndex(STUDY_QUOTES.length, mockStorage);
    assert.ok(next >= 0 && next < STUDY_QUOTES.length);
    assert.notEqual(next, prev);
    prev = next;
  }
});
