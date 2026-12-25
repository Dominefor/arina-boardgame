import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronRight, Lock, Search, Sparkles, Trash2, Users, X, XCircle } from 'lucide-react';
import { HERO_MAP, HIDEOUTS, MEDICINE_LIST, MEDICINES } from '../game/data';
import type { CheckpointChecklist } from '../game/navigator';
import type { GameState, HeroId, HideoutId, MedicineId } from '../game/types';
import { TyanitolkayPortrait } from './StoryCharacters';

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

  useEffect(() => {
    if (step !== 0) return;
    setWeatherFlipped(false);
    const t = window.setTimeout(() => setWeatherFlipped(true), 280);
    return () => window.clearTimeout(t);
  }, [step]);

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
        className="stitched-card rounded-3xl w-full max-w-md p-5 sm:p-6 animate-card-reveal max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-3 mb-3">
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

        {/* STEP 0: 3D Weather Card Flip + Explicit Starting Satchel */}
        {step === 0 && (
          <div className="text-center space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#8C5A32]">
              Сборы · Шаг 1 из 3
            </p>
            <h2 className="font-display text-2xl font-extrabold text-[#3B2A1A]">
              Погода и стартовый Саквояж
            </h2>

            <div className="perspective-1000 mx-auto w-full max-w-[270px] h-[184px]">
              <div
                className={`relative w-full h-full transform-style-3d transition-transform duration-700 ${
                  weatherFlipped ? 'rotate-y-180' : ''
                }`}
              >
                <div className="absolute inset-0 backface-hidden rounded-3xl cardboard-surface flex flex-col items-center justify-center p-4">
                  <Sparkles className="w-10 h-10 text-[#FFF8EA] mb-2" />
                  <p className="font-display text-lg font-extrabold text-[#FFF8EA]">
                    Карта погоды
                  </p>
                </div>

                <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-[#FFFDF8] border-3 border-[#8C5A32] shadow-lg flex flex-col items-center justify-center p-4">
                  <span className="text-4xl mb-1.5" aria-hidden="true">
                    {state.weather.emoji}
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-[#3B2A1A]">
                    {state.weather.name}
                  </h3>
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#8C5A32] mt-0.5">
                    {state.rotateWeatherEveryRound ? 'Меняется каждый круг' : '1 Погода на всю игру'}
                  </p>
                  <p className="text-xs text-[#6E553B] mt-1 leading-relaxed">
                    {state.weather.effect}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F5ECD7] border border-[#C9AE83] p-3 text-left">
              <p className="text-[11px] font-extrabold text-[#3B2A1A]">
                В Саквояже на старте ({state.satchel.length} из 4):
              </p>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {state.satchel.map((med, i) => (
                  <span
                    key={`${med}-${i}`}
                    className="rounded-xl bg-[#FFFDF8] border border-[#B8986B] px-2.5 py-1 text-xs font-extrabold text-[#3B2A1A] inline-flex items-center gap-1"
                  >
                    <span>{MEDICINES[med].emoji}</span>
                    <span>{MEDICINES[med].name}</span>
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-[#6E553B] mt-1.5">
                {state.weather.ruleTag === 'rainbow'
                  ? `Базово для ${state.playerCount} игроков: ${state.balance.startMedicines}, плюс +1 лекарство подарила «Радуга»!`
                  : `Стартовый запас для команды из ${state.playerCount} игроков.`}
              </p>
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
              Лечение в своей зоне бесплатное по действиям, как только собраны нужные лекарства!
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
                      {p.isWildcard ? '1 любое лекарство' : p.needs.map((m) => MEDICINES[m].emoji).join(' ')}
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
                          : `Подсказка ${i < 1 ? i + 1 : i}`}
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
                  Остальные 5 карт отправлены в стопку «ПОДСКАЗКИ» — открывайте их на жёлтых пуговицах (3, 8, 9).
                </p>
              </div>
            ) : (
              <p className="text-xs font-bold text-[#6E553B]">
                Перемешиваем 6 тайников вслепую...
              </p>
            )}
          </div>
        )}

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
  heroId: HeroId;
  onSkip: () => void;
}) {
  const hero = HERO_MAP[heroId];

  useEffect(() => {
    const t = window.setTimeout(onSkip, 1450);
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

/* =========================================================
   5. Hero Superpower Modal (Bumba / Chichi / Crocodile / Karudo)
   ========================================================= */
export function HeroSuperpowerModal({
  state,
  heroId,
  onBumbaChoice,
  onChichiBuildBridge,
  onChichiMedicine,
  onChichiReduceTrouble,
  onCrocodilePullFriend,
  onKarudoClue,
  onKarudoMedicine,
  onClose,
}: {
  state: GameState;
  heroId: HeroId;
  onBumbaChoice: (choice: 'trouble' | 'clue_or_med', med?: MedicineId, replaceSlot?: number) => void;
  onChichiBuildBridge: () => void;
  onChichiMedicine: (med: MedicineId, replaceSlot?: number) => void;
  onChichiReduceTrouble: () => void;
  onCrocodilePullFriend: (friendId: number) => void;
  onKarudoClue: () => void;
  onKarudoMedicine: (med: MedicineId, replaceSlot?: number) => void;
  onClose: () => void;
}) {
  const activePlayer = state.players[state.activePlayerIndex];
  const hero = HERO_MAP[heroId];
  const [pickedMed, setPickedMed] = useState<MedicineId | null>(null);
  const [medActionMode, setMedActionMode] = useState<'none' | 'bumba' | 'chichi' | 'karudo'>('none');
  const satchelFull = state.satchel.length >= 4;

  const laggingFriends = state.players.filter(
    (p) => p.id !== activePlayer.id && p.position < activePlayer.position
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#2A1D12]/65 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="stitched-card rounded-3xl w-full max-w-md p-5 animate-card-reveal">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <span
              className="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl border-2 shrink-0"
              style={{ backgroundColor: hero.accent, borderColor: hero.color }}
            >
              {hero.emoji}
            </span>
            <div>
              <p className="text-[11px] font-extrabold uppercase text-[#8C5A32]">
                Суперсила (1 раз за игру)
              </p>
              <h2 className="font-display text-lg font-extrabold text-[#3B2A1A]">
                {hero.superTitle}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="p-1.5 rounded-xl hover:bg-[#EADBC0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Medicine picker sub-step when satchel needs selection or replacement */}
        {medActionMode !== 'none' ? (
          <div className="space-y-3">
            {!pickedMed ? (
              <>
                <p className="text-xs font-bold text-[#3B2A1A]">
                  {satchelFull
                    ? 'Саквояж полон (4 из 4) — выберите новое лекарство для замены:'
                    : 'Выберите 1 любое лекарство в Саквояж:'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {MEDICINE_LIST.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        if (!satchelFull) {
                          if (medActionMode === 'bumba') onBumbaChoice('clue_or_med', m.id);
                          else if (medActionMode === 'chichi') onChichiMedicine(m.id);
                          else onKarudoMedicine(m.id);
                        } else {
                          setPickedMed(m.id);
                        }
                      }}
                      className="btn-secondary-craft rounded-xl py-2.5 px-3 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span className="text-lg">{m.emoji}</span>
                      <span>{m.name}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="text-xs font-bold text-[#3B2A1A]">
                  Нажмите на лекарство, которое замените на {MEDICINES[pickedMed].emoji} {MEDICINES[pickedMed].name}:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {state.satchel.map((curMed, idx) => (
                    <button
                      key={`${curMed}-${idx}`}
                      type="button"
                      onClick={() => {
                        if (medActionMode === 'bumba') onBumbaChoice('clue_or_med', pickedMed, idx);
                        else if (medActionMode === 'chichi') onChichiMedicine(pickedMed, idx);
                        else onKarudoMedicine(pickedMed, idx);
                      }}
                      className="btn-primary-craft rounded-xl py-2.5 px-2 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span className="text-lg">{MEDICINES[curMed].emoji}</span>
                      <span>Заменить</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        ) : heroId === 'bumba' ? (
          <div className="space-y-3">
            <p className="text-xs sm:text-sm text-[#3B2A1A] bg-[#F5ECD7] rounded-2xl p-3 border border-[#DFC9A4]">
              Команда сразу получает <strong>+1 Жетон Совещания</strong> (до максимума 4) и второй бонус на ваш выбор:
            </p>
            <button
              type="button"
              onClick={() => onBumbaChoice('trouble')}
              className="btn-emerald-craft rounded-xl w-full py-3 text-sm font-extrabold cursor-pointer min-h-[46px]"
            >
              +1 Жетон Совещания и Беда −1
            </button>
            {!state.keyStolen && state.clueDeck.length > 0 ? (
              <button
                type="button"
                onClick={() => onBumbaChoice('clue_or_med')}
                className="btn-primary-craft rounded-xl w-full py-3 text-sm font-extrabold cursor-pointer min-h-[46px]"
              >
                +1 Жетон Совещания и +1 Подсказка Поиска ключа
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMedActionMode('bumba')}
                className="btn-primary-craft rounded-xl w-full py-3 text-sm font-extrabold cursor-pointer min-h-[46px]"
              >
                +1 Жетон Совещания и +1 любое лекарство
              </button>
            )}
          </div>
        ) : heroId === 'chichi' ? (
          !state.bridgeCrossed ? (
            <div className="space-y-3">
              <p className="text-xs sm:text-sm text-[#3B2A1A] bg-[#F5ECD7] rounded-2xl p-3 border border-[#DFC9A4]">
                Обезьянка Чичи зовёт подруг и сразу связывает живой мост на клетке 11 без мини-игры!
              </p>
              <button
                type="button"
                onClick={onChichiBuildBridge}
                className="btn-emerald-craft rounded-xl w-full py-3 text-sm font-extrabold cursor-pointer min-h-[46px]"
              >
                Построить Мост прямо сейчас!
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs sm:text-sm text-[#3B2A1A] bg-[#F5ECD7] rounded-2xl p-3 border border-[#DFC9A4]">
                Мост уже построен! Выберите пользу от «Тропинки в кронах»:
              </p>
              <button
                type="button"
                onClick={() => setMedActionMode('chichi')}
                className="btn-emerald-craft rounded-xl w-full py-3 text-sm font-extrabold cursor-pointer min-h-[46px]"
              >
                Принести 1 любое лекарство в Саквояж
              </button>
              <button
                type="button"
                onClick={onChichiReduceTrouble}
                className="btn-secondary-craft rounded-xl w-full py-2.5 text-sm font-extrabold cursor-pointer min-h-[44px]"
              >
                Сдвинуть Беду на −1
              </button>
            </div>
          )
        ) : heroId === 'crocodile' ? (
          <div className="space-y-3">
            <p className="text-xs sm:text-sm text-[#3B2A1A] bg-[#F5ECD7] rounded-2xl p-3 border border-[#DFC9A4]">
              Выберите отставшего друга, чтобы мгновенно перенести его на клетку {activePlayer.position}:
            </p>
            {laggingFriends.length === 0 ? (
              <p className="text-xs font-bold text-[#7D2219]">
                Никто не отстаёт позади вас — используйте Суперсилу, когда уйдёте вперёд!
              </p>
            ) : (
              <div className="space-y-2">
                {laggingFriends.map((friend) => {
                  const fh = HERO_MAP[friend.heroId];
                  return (
                    <button
                      key={friend.id}
                      type="button"
                      onClick={() => onCrocodilePullFriend(friend.id)}
                      className="btn-emerald-craft rounded-xl w-full py-2.5 px-3 text-sm font-extrabold flex items-center justify-between cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        {fh.emoji} {friend.name} (клетка {friend.position} → {activePlayer.position})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : heroId === 'karudo' ? (
          <div className="space-y-3">
            {!state.keyStolen && state.clueDeck.length > 0 ? (
              <>
                <p className="text-xs sm:text-sm text-[#3B2A1A] bg-[#F5ECD7] rounded-2xl p-3 border border-[#DFC9A4]">
                  Ключ ещё не найден: «Ловкий клюв» может сразу открыть 1 Подсказку Поиска ключа (или нажмите «Добыть ключ!» на клетке 10 для бесплатной 2-й попытки).
                </p>
                <button
                  type="button"
                  onClick={onKarudoClue}
                  className="btn-emerald-craft rounded-xl w-full py-3 text-sm font-extrabold cursor-pointer min-h-[46px]"
                >
                  Открыть 1 дополнительную Подсказку!
                </button>
              </>
            ) : (
              <>
                <p className="text-xs sm:text-sm text-[#3B2A1A] bg-[#F5ECD7] rounded-2xl p-3 border border-[#DFC9A4]">
                  Замок уже открыт — «Ловкий клюв» принесёт команде 1 любое лекарство в Саквояж!
                </p>
                <button
                  type="button"
                  onClick={() => setMedActionMode('karudo')}
                  className="btn-emerald-craft rounded-xl w-full py-3 text-sm font-extrabold cursor-pointer min-h-[46px]"
                >
                  Взять 1 любое лекарство в Саквояж!
                </button>
              </>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* =========================================================
   6. Instant Clue Discovery Modal
   ========================================================= */
export function ClueDiscoveryModal({
  hideoutId,
  remainingSuspects,
  sourceLabel,
  onClose,
}: {
  hideoutId: HideoutId;
  remainingSuspects: number;
  sourceLabel?: string;
  onClose: () => void;
}) {
  const hideout = HIDEOUTS.find((h) => h.id === hideoutId);
  return (
    <div className="fixed inset-0 z-[60] bg-[#23170D]/75 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="stitched-card rounded-3xl w-full max-w-md p-5 sm:p-6 text-center animate-card-reveal"
      >
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF3DF] border border-[#D9A74A] px-3 py-1 text-xs font-extrabold text-[#8C5A32] mb-2">
          <Search className="w-3.5 h-3.5" />
          <span>{sourceLabel ? `НАЙДЕНА ПОДСКАЗКА · ${sourceLabel}` : 'НАЙДЕНА ПОДСКАЗКА!'}</span>
        </div>

        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#3B2A1A]">
          🔍 Найдена подсказка!
        </h2>

        <div className="mt-3 rounded-2xl bg-[#EDE3D1] border-2 border-[#B8986B] p-4 relative overflow-hidden">
          <div className="text-4xl mb-1 opacity-75">{hideout?.emoji ?? '🔎'}</div>
          <p className="font-display text-lg font-extrabold line-through text-[#6E553B]">
            {hideout?.name ?? hideoutId}
          </p>
          <p className="text-xs text-[#5E462F] mt-1 leading-relaxed">{hideout?.clueText}</p>
          <div className="mt-3 inline-block rounded-xl border-2 border-[#C93F32] bg-[#FCEAE8] px-3 py-1 text-xs font-extrabold text-[#9E2419] animate-stamp">
            Ключа ТОЧНО НЕТ: {hideout?.name ?? hideoutId}
          </div>
        </div>

        <p className="mt-3 text-sm font-extrabold text-[#3B2A1A]">
          Осталось подозреваемых мест: <span className="text-[#C93F32] tabular-nums">{remainingSuspects}</span> из {HIDEOUTS.length}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 btn-emerald-craft rounded-xl w-full py-3 text-sm font-extrabold cursor-pointer min-h-[46px]"
        >
          Записали в Поиск ключа!
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   7. Celebratory Tyanitolkay Gift Modal (Cell 15 Unlock)
   ========================================================= */
export function TyanitolkayGiftModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] bg-[#1F140A]/75 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="stitched-card rounded-3xl w-full max-w-md p-6 text-center animate-card-reveal"
      >
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#2F7A49]">
          Праздник в джунглях · Клетка 15
        </p>
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#3B2A1A] mt-1">
          ПОДАРОК ОБЕЗЬЯН: ТЯНИТОЛКАЙ С ВАМИ!
        </h2>

        <div className="my-4 rounded-3xl bg-[#E6F6EC] border-2 border-[#2F7A49] p-4 shadow-inner">
          <TyanitolkayPortrait className="w-40 h-28 mx-auto animate-barmaley-bounce" />
        </div>

        <p className="text-xs sm:text-sm text-[#3B2A1A] leading-relaxed">
          Все обезьянки здоровы! В благодарность за спасение вожак и зверята подарили команде удивительного двухголового <strong>Тянитолкая</strong>.
        </p>
        <p className="text-xs font-bold text-[#2F7A49] mt-2">
          Теперь собирайтесь всей командой на клетке 16 у Корабля для финального блица!
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 btn-emerald-craft rounded-xl w-full py-3 text-sm font-extrabold cursor-pointer min-h-[48px]"
        >
          Ура! К кораблю Бармалея!
        </button>
      </div>
    </div>
  );
}
