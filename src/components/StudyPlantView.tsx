import type { AppLanguage } from '../types/study';
import { localizePlantStage } from '../utils/i18n';
import type { PlantStage } from '../utils/timerLogic';
import { formatDurationShort } from '../utils/timerLogic';

interface StudyPlantViewProps {
  lifetimeSeconds: number;
  todaySeconds: number;
  weekSeconds: number;
  sessionCount: number;
  completedTasksCount: number;
  habitCheckCount: number;
  streak: number;
  topSubjectName?: string;
  stage: PlantStage;
  language: AppLanguage;
}

const STAGES_TR = [
  { stage: 1, title: 'Tohum', hours: '0 sa' },
  { stage: 2, title: 'Filiz', hours: '2 sa' },
  { stage: 3, title: 'Genç Fidan', hours: '8 sa' },
  { stage: 4, title: 'Yapraklı Bitki', hours: '20 sa' },
  { stage: 5, title: 'Çiçeklenen', hours: '45 sa' },
  { stage: 6, title: 'Ulu Ağaç', hours: '90 sa' },
];

const STAGES_EN = [
  { stage: 1, title: 'Seed', hours: '0 h' },
  { stage: 2, title: 'Sprout', hours: '2 h' },
  { stage: 3, title: 'Sapling', hours: '8 h' },
  { stage: 4, title: 'Leafy Plant', hours: '20 h' },
  { stage: 5, title: 'Blooming', hours: '45 h' },
  { stage: 6, title: 'Great Tree', hours: '90 h' },
];

export function StudyPlantView({
  lifetimeSeconds,
  todaySeconds,
  weekSeconds,
  sessionCount,
  completedTasksCount,
  habitCheckCount,
  streak,
  topSubjectName,
  stage,
  language,
}: StudyPlantViewProps) {
  const isEn = language === 'en';
  const totalHours = (lifetimeSeconds / 3600).toFixed(1);
  const localized = localizePlantStage(stage, language);
  const stageList = isEn ? STAGES_EN : STAGES_TR;

  return (
    <div className="st-fade-up space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
          {isEn ? 'Study Plant' : 'Çalışma Bitkisi'}
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--st-text-secondary)' }}>
          {sessionCount === 0
            ? isEn
              ? 'This plant is uniquely yours. Complete your first real focus session to sprout the seed.'
              : 'Bu bitki tamamen sana özeldir. İlk gerçek çalışma oturumunu tamamladığında tohumun filizlenmeye başlar.'
            : isEn
              ? 'All growth data is calculated strictly from your real recorded sessions on this device.'
              : 'Tüm büyüme verileri yalnızca bu cihazda kaydettiğin gerçek çalışma oturumlarından hesaplanır.'}
        </p>
      </div>

      <div
        className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center rounded-2xl border p-8 sm:p-10 backdrop-blur-md"
        style={{ backgroundColor: 'var(--st-surface)', borderColor: 'var(--st-border)' }}
      >
        <div className="flex items-center justify-center">
          <div className="relative flex h-72 w-72 items-center justify-center rounded-full" style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.18) 0%, transparent 70%)' }}>
            <svg viewBox="0 0 240 240" className="h-64 w-64" role="img" aria-label={`${isEn ? 'Study plant' : 'Çalışma bitkisi'}: ${localized.title}`}>
              <path d="M84 176 L156 176 L146 218 L94 218 Z" fill="#2c2523" stroke="rgba(255,255,255,0.18)" strokeWidth="2" />
              <rect x="78" y="166" width="84" height="12" rx="4" fill="#3b312e" stroke="rgba(255,255,255,0.18)" strokeWidth="2" />
              <ellipse cx="120" cy="176" rx="33" ry="4" fill="#181311" />
              {stage.stage === 1 && <ellipse cx="120" cy="166" rx="7" ry="5" fill="#d97706" />}
              {stage.stage >= 2 && (
                <path
                  d={
                    stage.stage === 2
                      ? 'M120 172 Q119 154 120 138'
                      : stage.stage === 3
                        ? 'M120 172 Q118 142 120 112'
                        : stage.stage === 4
                          ? 'M120 172 Q117 132 120 88'
                          : 'M120 172 Q118 124 120 68'
                  }
                  fill="none"
                  stroke="#34d399"
                  strokeWidth={stage.stage >= 5 ? 6 : 4}
                  strokeLinecap="round"
                />
              )}
              {stage.stage >= 2 && (
                <>
                  <path d="M120 144 Q102 132 98 118 Q115 122 120 144 Z" fill="#10b981" />
                  <path d="M120 142 Q138 130 142 116 Q125 120 120 142 Z" fill="#34d399" />
                </>
              )}
              {stage.stage >= 3 && (
                <>
                  <path d="M119 124 Q90 114 82 94 Q108 100 119 124 Z" fill="#059669" />
                  <path d="M120 120 Q150 110 158 90 Q132 96 120 120 Z" fill="#10b981" />
                </>
              )}
              {stage.stage >= 4 && (
                <>
                  <path d="M120 102 Q88 86 78 66 Q106 72 120 102 Z" fill="#34d399" />
                  <path d="M120 98 Q152 82 162 62 Q134 68 120 98 Z" fill="#059669" />
                  <path d="M120 88 Q108 62 120 48 Q132 62 120 88 Z" fill="#6ee7b7" />
                </>
              )}
              {stage.stage >= 5 && (
                <>
                  <circle cx="88" cy="70" r="8" fill="#ec4899" opacity="0.9" />
                  <circle cx="88" cy="70" r="3" fill="#fef3c7" />
                  <circle cx="152" cy="66" r="8" fill="#a855f7" opacity="0.9" />
                  <circle cx="152" cy="66" r="3" fill="#fef3c7" />
                  <circle cx="120" cy="48" r="9" fill="#f472b6" opacity="0.95" />
                  <circle cx="120" cy="48" r="3.5" fill="#fef3c7" />
                </>
              )}
              {stage.stage >= 6 && (
                <>
                  <circle cx="72" cy="100" r="10" fill="#10b981" opacity="0.7" />
                  <circle cx="168" cy="96" r="10" fill="#34d399" opacity="0.7" />
                  <circle cx="104" cy="44" r="6" fill="#c084fc" />
                  <circle cx="138" cy="42" r="6" fill="#f472b6" />
                </>
              )}
            </svg>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--st-accent)' }}>
              {isEn ? 'Stage' : 'Aşama'} {stage.stage} / 6
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight">{localized.title}</h2>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--st-text-secondary)' }}>
              {localized.description}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span style={{ color: 'var(--st-text-secondary)' }}>
                {isEn ? `Total time: ${totalHours} h` : `Toplam süre: ${totalHours} saat`}
              </span>
              <span style={{ color: 'var(--st-text-muted)' }}>
                {stage.nextHours
                  ? isEn
                    ? `Next stage: ${stage.nextHours} h`
                    : `Sonraki aşama: ${stage.nextHours} saat`
                  : isEn
                    ? 'Max stage'
                    : 'Maksimum aşama'}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--st-border)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${stage.progressPercent}%`,
                  background: 'linear-gradient(90deg, #10b981 0%, var(--st-accent) 100%)',
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-4 pt-2">
            <div>
              <p className="text-xs" style={{ color: 'var(--st-text-muted)' }}>{isEn ? 'Total Time' : 'Toplam Süre'}</p>
              <p className="mt-1 font-display text-lg font-semibold tabular-nums">{formatDurationShort(lifetimeSeconds)}</p>
            </div>
            <div>
              <p className="text-xs" style={{ color: 'var(--st-text-muted)' }}>{isEn ? 'Today' : 'Bugün'}</p>
              <p className="mt-1 font-display text-lg font-semibold tabular-nums">{formatDurationShort(todaySeconds)}</p>
            </div>
            <div>
              <p className="text-xs" style={{ color: 'var(--st-text-muted)' }}>{isEn ? 'Last 7 Days' : 'Son 7 Gün'}</p>
              <p className="mt-1 font-display text-lg font-semibold tabular-nums">{formatDurationShort(weekSeconds)}</p>
            </div>
            <div>
              <p className="text-xs" style={{ color: 'var(--st-text-muted)' }}>{isEn ? 'Sessions' : 'Oturumlar'}</p>
              <p className="mt-1 font-display text-lg font-semibold tabular-nums">{sessionCount}</p>
            </div>
            <div>
              <p className="text-xs" style={{ color: 'var(--st-text-muted)' }}>{isEn ? 'Streak' : 'Seri'}</p>
              <p className="mt-1 font-display text-lg font-semibold tabular-nums">{streak} {isEn ? 'days' : 'gün'}</p>
            </div>
            <div>
              <p className="text-xs" style={{ color: 'var(--st-text-muted)' }}>{isEn ? 'Done Tasks' : 'Biten Görev'}</p>
              <p className="mt-1 font-display text-lg font-semibold tabular-nums">{completedTasksCount}</p>
            </div>
          </div>

          {(topSubjectName || habitCheckCount > 0) && (
            <div className="pt-3 border-t flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" style={{ borderColor: 'var(--st-border)', color: 'var(--st-text-secondary)' }}>
              {topSubjectName && (
                <span>
                  {isEn ? 'Top subject: ' : 'En çok çalışılan ders: '}
                  <strong style={{ color: 'var(--st-text-primary)' }}>{topSubjectName}</strong>
                </span>
              )}
              {habitCheckCount > 0 && (
                <span>
                  {isEn ? 'Habit check-ins: ' : 'Toplam alışkanlık işareti: '}
                  <strong style={{ color: 'var(--st-text-primary)' }}>{habitCheckCount}</strong>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {stageList.map((st) => {
          const unlocked = stage.stage >= st.stage;
          return (
            <div
              key={st.stage}
              className="rounded-xl border p-3.5 text-center backdrop-blur-sm"
              style={{
                backgroundColor: unlocked ? 'var(--st-surface-active)' : 'var(--st-surface)',
                borderColor: stage.stage === st.stage ? 'var(--st-accent)' : 'var(--st-border)',
                opacity: unlocked ? 1 : 0.6,
              }}
            >
              <p className="font-mono text-[11px] tabular-nums" style={{ color: 'var(--st-text-muted)' }}>
                {st.hours}
              </p>
              <p className="mt-1 text-xs font-semibold">{st.title}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
