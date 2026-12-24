import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronRight, Lock, Sparkles, Trash2, X, XCircle } from 'lucide-react';
import { HERO_MAP, HIDEOUTS, MEDICINES } from '../game/data';
import type { CheckpointChecklist } from '../game/navigator';
import type { GameState, MedicineId } from '../game/types';

/* =========================================================
   1. 3-Step Start-of-Game Ceremony Modal
   ========================================================= */
export function StartCeremonyModal({
  state,
  onDone,
}: {
  state: GameState;
  onDone: () => void;
}) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [weatherFlipped, setWeatherFlipped] = useState(false);
  const [shufflePhase, setShufflePhase] = useState<'shuffling' | 'sealed'>('shuffling');

  // Auto-flip weather card smoothly on step 0
  useEffect(() => {
    if (step !== 0) return;
    setWeatherFlipped(false);
    const t = window.setTimeout(() => setWeatherFlipped(true), 280);
    return () => window.clearTimeout(t);
  }, [step]);

  // Animate hideout shuffling → wax-seal stamp on step 2
  useEffect(() => {
    if (step !== 2) return;
    setShufflePhase('shuffling');
    const t = window.setTimeout(() => setShufflePhase('sealed'), 1150);
    return () => window.clearTimeout(t);
  }, [step]);

  return (
    <div className="fixed inset-0 z-50 bg-[#23170D]/75 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="stitched-card rounded-3xl w-full max-w-md p-5 sm:p-6 animate-card-reveal"
      >
        {/* Top bar: progress dots + Skip */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-1.5" aria-label={`Шаг ${step + 1} из 3`}>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === step ? 'w-7 bg-[#C93F32]' : i < step ? 'w-3 bg-[#2F7A49]' : 'w-2.5 bg-[#D5BC92]'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={onDone}
            className="text-xs font-extrabold text-[#8C5A32] hover:text-[#3B2A1A] underline cursor-pointer"
          >
            Пропустить
          </button>
        </div>

        {/* STEP 0: 3D Weather Card Flip */}
        {step === 0 && (
          <div className="text-center space-y-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#8C5A32]">
              Сборы · Шаг 1 из 3
            </p>
            <h2 className="font-display text-2xl font-extrabold text-[#3B2A1A]">
              Погода экспедиции
            </h2>

            <div className="perspective-1000 mx-auto w-full max-w-[260px] h-[200px]">
              <div
                className={`relative w-full h-full transform-style-3d transition-transform duration-700 ${
                  weatherFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Card Back */}
                <div className="absolute inset-0 backface-hidden rounded-3xl cardboard-surface flex flex-col items-center justify-center p-4">
                  <Sparkles className="w-10 h-10 text-[#FFF8EA] mb-2" />
                  <p className="font-display text-lg font-extrabold text-[#FFF8EA]">
                    Карта погоды
                  </p>
                </div>

                {/* Card Front */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-[#FFFDF8] border-3 border-[#8C5A32] shadow-lg flex flex-col items-center justify-center p-4">
                  <span className="text-5xl mb-2" aria-hidden="true">
                    {state.weather.emoji}
                  </span>
                  <h3 className="font-display text-xl font-extrabold text-[#3B2A1A]">
                    {state.weather.name}
                  </h3>
                  <p className="text-xs text-[#6E553B] mt-2 leading-relaxed">
                    {state.weather.effect}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 1: Random Patients Deal */}
        {step === 1 && (
          <div className="text-center space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#8C5A32]">
              Сборы · Шаг 2 из 3
            </p>
            <h2 className="font-display text-2xl font-extrabold text-[#3B2A1A]">
              Пациенты этой игры
            </h2>
            <p className="text-xs text-[#6E553B]">
              Команда должна вылечить этих зверей, чтобы спасти Лимпопо!
            </p>

            <div className="space-y-2 text-left max-h-[260px] overflow-y-auto pr-1">
              <p className="text-[11px] font-extrabold text-[#2F7A49]">🏡 Дом (вылечить до отплытия с клетки 4):</p>
              <div className="grid grid-cols-1 gap-1.5">
                {state.homePatients.map((p, idx) => (
                  <div
                    key={p.id}
                    className="rounded-2xl bg-[#FFFDF8] border-2 border-[#3C8D5B]/50 px-3 py-2 flex items-center justify-between animate-card-reveal"
                    style={{ animationDelay: `${idx * 90}ms` }}
                  >
                    <span className="font-extrabold text-sm text-[#3B2A1A]">
                      {p.emoji} {p.name}
                    </span>
                    <span className="text-base">
                      {p.needs.map((m) => MEDICINES[m].emoji).join(' ')}
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-[11px] font-extrabold text-[#8C5A32] pt-1">🌴 Джунгли (клетки 13–14) и бонус:</p>
              <div className="grid grid-cols-1 gap-1.5">
                {[...state.africaPatients, state.lionPatient].map((p, idx) => (
                  <div
                    key={p.id}
                    className="rounded-2xl bg-[#FDF5E4] border-2 border-[#C9AE83] px-3 py-2 flex items-center justify-between animate-card-reveal"
                    style={{ animationDelay: `${(idx + state.homePatients.length) * 90}ms` }}
                  >
                    <span className="font-extrabold text-sm text-[#3B2A1A]">
                      {p.emoji} {p.name}
                      {p.isWildcard && <span className="ml-1 text-[10px] text-[#2F7A49]">(Беда −2)</span>}
                    </span>
                    <span className="text-xs font-bold text-[#6E553B]">
                      {p.isWildcard ? '1 любое' : p.needs.map((m) => MEDICINES[m].emoji).join(' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Hideout Shuffle & Wax Seal */}
        {step === 2 && (
          <div className="text-center space-y-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#8C5A32]">
              Сборы · Шаг 3 из 3
            </p>
            <h2 className="font-display text-2xl font-extrabold text-[#3B2A1A]">
              Тайник Бармалея
            </h2>

            <div className="grid grid-cols-3 gap-2 py-2">
              {HIDEOUTS.map((h, i) => {
                const isSealedEnvelope = shufflePhase === 'sealed' && i === 1;
                return (
                  <div
                    key={h.id}
                    className={`rounded-2xl p-2.5 border-2 transition-all duration-500 ${
                      shufflePhase === 'shuffling'
                        ? 'animate-shuffle bg-[#D4AA75] border-[#6E4A27] text-[#3B2A1A]'
                        : isSealedEnvelope
                          ? 'bg-[#FFF5E1] border-[#B8392E] scale-105 shadow-md'
                          : 'bg-[#F5ECD7] border-[#C9AE83] opacity-80'
                    }`}
                  >
                    <div className="text-2xl mb-0.5">
                      {shufflePhase === 'shuffling' ? '✉️' : isSealedEnvelope ? '🔐' : '📄'}
                    </div>
                    <p className="text-[10px] font-extrabold text-[#3B2A1A] leading-tight">
                      {shufflePhase === 'shuffling'
                        ? '???'
                        : isSealedEnvelope
                          ? 'ТАЙНИК!'
                          : `Улика ${i < 1 ? i + 1 : i}`}
                    </p>
                  </div>
                );
              })}
            </div>

            {shufflePhase === 'sealed' ? (
              <div className="rounded-2xl bg-[#FDECEA] border-2 border-[#B8392E] p-3 animate-stamp">
                <p className="text-xs font-extrabold text-[#7D2219]">
                  🔴 1 карта запечатана сургучной печатью в конверте Замка!
                </p>
                <p className="text-[11px] text-[#5E462F] mt-0.5">
                  Остальные 5 карт отправлены в стопку «УЛИКИ» — открывайте их на жёлтых пуговицах.
                </p>
              </div>
            ) : (
              <p className="text-xs font-bold text-[#6E553B]">
                Перемешиваем 6 тайников вслепую...
              </p>
            )}
          </div>
        )}

        {/* Navigation button */}
        <div className="mt-5 flex justify-end">
          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s + 1) as 0 | 1 | 2)}
              className="btn-primary-craft rounded-xl px-5 py-2.5 text-sm font-extrabold flex items-center gap-1.5 cursor-pointer min-h-[44px]"
            >
              Дальше
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onDone}
              className="btn-emerald-craft rounded-xl px-5 py-2.5 text-sm font-extrabold flex items-center gap-1.5 cursor-pointer min-h-[44px] w-full justify-center"
            >
              Вперёд в экспедицию!
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   2. Quick Turn Transition Toast Banner
   ========================================================= */
export function TurnTransitionToast({
  playerName,
  heroId,
  onSkip,
}: {
  playerName: string;
  heroId: keyof typeof HERO_MAP;
  onSkip: () => void;
}) {
  const hero = HERO_MAP[heroId];

  useEffect(() => {
    const t = window.setTimeout(onSkip, 1500);
    return () => window.clearTimeout(t);
  }, [onSkip]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 pointer-events-auto bg-[#1D1208]/25"
      onClick={onSkip}
      role="status"
      aria-live="polite"
    >
      <div className="stitched-card rounded-3xl px-6 py-4 flex items-center gap-3.5 shadow-2xl border-2 border-[#D97706] animate-card-reveal max-w-sm">
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl border-3 shadow-sm shrink-0"
          style={{ backgroundColor: hero.accent, borderColor: hero.color }}
        >
          {hero.emoji}
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8C5A32]">
            Ход переходит к:
          </p>
          <p className="font-display text-xl font-extrabold text-[#3B2A1A] truncate">
            {playerName}
          </p>
          <p className="text-xs font-bold text-[#6E553B] truncate">{hero.name}</p>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   3. Locked Red STOP! Button Checklist Modal
   ========================================================= */
export function CheckpointChecklistModal({
  checklist,
  onClose,
}: {
  checklist: CheckpointChecklist;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-[#2A1D12]/65 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="stitched-card rounded-3xl w-full max-w-md p-5 animate-card-reveal">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border-2 ${
                checklist.unlocked
                  ? 'bg-[#E6F4EB] border-[#2F7A49] text-[#2F7A49]'
                  : 'bg-[#FDECEA] border-[#C93F32] text-[#C93F32]'
              }`}
            >
              {checklist.unlocked ? <CheckCircle2 className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#3B2A1A] leading-tight">
                {checklist.title}
              </h2>
              <p className="text-xs text-[#6E553B]">{checklist.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть чеклист"
            className="p-1.5 rounded-xl hover:bg-[#EADBC0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ul className="space-y-2.5">
          {checklist.items.map((item, idx) => (
            <li
              key={idx}
              className={`rounded-2xl p-3 border-2 flex items-start gap-2.5 ${
                item.ok
                  ? 'bg-[#E6F4EB] border-[#3C8D5B]/60'
                  : 'bg-[#FDF3DF] border-[#D9A74A]'
              }`}
            >
              {item.ok ? (
                <CheckCircle2 className="w-5 h-5 text-[#2F7A49] shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-[#C93F32] shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-[#3B2A1A]">
                  {item.label}
                </p>
                <p className="text-[11px] text-[#5E462F] mt-0.5 leading-snug">
                  {item.hint}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full btn-primary-craft rounded-xl py-2.5 text-sm font-extrabold cursor-pointer min-h-[44px]"
        >
          Понятно!
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   4. Discard Confirmation Modal when tapping a Satchel Medicine
   ========================================================= */
export function SatchelDiscardModal({
  med,
  slotIndex,
  onConfirm,
  onCancel,
}: {
  med: MedicineId;
  slotIndex: number;
  onConfirm: (idx: number) => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-[#2A1D12]/65 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="stitched-card rounded-3xl w-full max-w-xs p-5 text-center animate-card-reveal">
        <div className="text-4xl mb-2">{MEDICINES[med].emoji}</div>
        <h3 className="font-display text-lg font-extrabold text-[#3B2A1A]">
          Сбросить «{MEDICINES[med].name}»?
        </h3>
        <p className="text-xs text-[#6E553B] mt-1 mb-4">
          Лунка освободится, чтобы положить другое нужное лекарство.
        </p>
        <div className="flex gap-2 justify-center">
          <button
            type="button"
            onClick={onCancel}
            className="btn-secondary-craft rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer min-h-[42px]"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={() => onConfirm(slotIndex)}
            className="btn-primary-craft rounded-xl px-4 py-2 text-xs font-extrabold flex items-center gap-1 cursor-pointer min-h-[42px]"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Сбросить
          </button>
        </div>
      </div>
    </div>
  );
}
