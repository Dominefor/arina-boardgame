import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MessageCircle,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { MEDICINE_LIST, MEDICINES, SWALLOW_CIPHER_WORDS } from '../game/data';
import {
  formatTaskPrompt,
  getHealablePatientsAtCell,
  getYellowCellClueSource,
  isBlueBonusAvailable,
  isGoodWeather,
  solveBandagesMath,
  solveBirdsOrder,
  solveCabinsOrder,
  solveCandyShare,
  solveCarrotMath,
  solveQueueOrder,
  solveRobinsonClock,
  solveSwallowCipher,
  solveVarvaraBoxes,
} from '../game/rules';
import { playHealChord, playOopsTone } from '../game/sound';
import type {
  ActiveTaskState,
  GameState,
  MedicineId,
  PatientDef,
} from '../game/types';

interface TaskCardModalProps {
  task: ActiveTaskState;
  state: GameState;
  onAnswerResult: (passed: boolean) => void;
  onAybolitRetry: (hint: string) => void;
  onCouncilSwapCard: () => void;
  onClaimMedicine: (med: MedicineId, replaceSlotIndex?: number) => void;
  onClaimHeal: (patient: PatientDef, useMiracleRecipe: boolean, wildcardMed?: MedicineId) => void;
  onClaimClue: () => void;
  onClaimCell3Heal: () => void;
  onClose: () => void;
}

export function TaskCardModal({
  task,
  state,
  onAnswerResult,
  onAybolitRetry,
  onCouncilSwapCard,
  onClaimMedicine,
  onClaimHeal,
  onClaimClue,
  onClaimCell3Heal,
  onClose,
}: TaskCardModalProps) {
  const card = task.card;
  const activePlayer = state.players[state.activePlayerIndex];
  const prompt = formatTaskPrompt(
    card,
    task.playerCountSnapshot,
    task.troubleSnapshot,
    task.cellColor,
    state.weather
  );

  // Local puzzle states
  const [selectedQueue, setSelectedQueue] = useState<string[]>([]);
  const [selectedCabins, setSelectedCabins] = useState<string[]>([]);
  const [selectedBirds, setSelectedBirds] = useState<string[]>([]);
  const [numberAnswer, setNumberAnswer] = useState('');
  const [candyPerPlayer, setCandyPerPlayer] = useState('');
  const [candyRemainder, setCandyRemainder] = useState('');
  const [sortMap, setSortMap] = useState<Record<string, 'self' | 'croc' | null>>({});
  const [errorChecks, setErrorChecks] = useState<Record<string, boolean>>({});
  const [timeLeft, setTimeLeft] = useState(card.timerSeconds || 15);
  const [timerRunning, setTimerRunning] = useState(false);
  const [lionWildcardMed, setLionWildcardMed] = useState<MedicineId | null>(null);
  const [pendingReplaceMed, setPendingReplaceMed] = useState<MedicineId | null>(null);
  const [claimLock, setClaimLock] = useState(false);

  // Reset puzzle inputs when card swaps
  useEffect(() => {
    setSelectedQueue([]);
    setSelectedCabins([]);
    setSelectedBirds([]);
    setNumberAnswer('');
    setCandyPerPlayer('');
    setCandyRemainder('');
    setSortMap({});
    setErrorChecks({});
    setTimeLeft(card.timerSeconds || 15);
    setTimerRunning(false);
    setPendingReplaceMed(null);
    setClaimLock(false);
  }, [card.id, card.timerSeconds]);

  // Unlock claim buttons for multi-reward steps (e.g. Garden 1st harvest = 2 medicines)
  useEffect(() => {
    setClaimLock(false);
    setPendingReplaceMed(null);
  }, [task.rewardClaimedCount, task.rewardClaimed]);

  useEffect(() => {
    if (!timerRunning || task.answered) return;
    if (timeLeft <= 0) {
      setTimerRunning(false);
      playOopsTone();
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [timerRunning, timeLeft, task.answered]);

  const canAybolitSecondTry =
    card.block === 'C' &&
    activePlayer.heroId === 'aybolit' &&
    !task.aybolitRetryUsed;

  const finishAnswer = (ok: boolean) => {
    if (task.answered) return;
    if (!ok && canAybolitSecondTry) {
      playOopsTone();
      onAybolitRetry('Знаток звериного языка: у Доктора Айболита есть 2-я попытка! Подумайте ещё раз.');
      return;
    }
    if (ok) playHealChord();
    else playOopsTone();
    onAnswerResult(ok);
  };

  const handleLockedClaim = (fn: () => void) => {
    if (claimLock || task.rewardClaimed || task.rewardClaimedCount >= task.rewardQuota) return;
    setClaimLock(true);
    fn();
  };

  const healables = getHealablePatientsAtCell(state, activePlayer);
  const isYellowCell = [3, 8, 9].includes(task.cellId);
  const canOpenClue =
    isYellowCell && !state.keyStolen && !state.keySolved && state.clueDeck.length > 0;
  const canCell3Heal = task.cellId === 3 && !state.cell3HealUsed && state.trouble > 0;
  const satchelHasSpace = state.satchel.length < 4;
  const blueBonusAvailable = isBlueBonusAvailable(state, task.cellId);
  const canCouncilSwap =
    state.councilTokens > 0 && (!task.answered || task.passed === false);
  const remainingQuota = Math.max(0, task.rewardQuota - task.rewardClaimedCount);

  const queueItems = [
    { id: 'pig', label: 'Хрю-Хрю', emoji: '🐷' },
    { id: 'horse', label: 'Лошадь', emoji: '🐴' },
    { id: 'kika', label: 'Утка Кика', emoji: '🦆' },
    { id: 'goat', label: 'Козлёнок', emoji: '🐐' },
  ];

  const cabinPeople = [
    { id: 'doctor', label: 'Доктор', emoji: '👨‍⚕️' },
    { id: 'varvara', label: 'Варвара', emoji: '😠' },
    { id: 'avva', label: 'Авва', emoji: '🐕' },
    { id: 'karudo', label: 'Карудо', emoji: '🦜' },
  ];

  const birdItems = [
    { id: 'kika', label: 'Кика', emoji: '🦆' },
    { id: 'karudo', label: 'Карудо', emoji: '🦜' },
    { id: 'bumba', label: 'Бумба', emoji: '🦉' },
  ];

  const cipherMeanings = [
    'Спасибо!',
    'Садитесь, пожалуйста!',
    'Не покинем тебя!',
    'Танец обезьянок',
    'Да здравствует доктор Айболит!',
    'Ведь ты лучший наш друг!',
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#2A1D12]/65 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-card-title"
        className="stitched-card rounded-3xl w-full max-w-xl p-5 sm:p-6 animate-card-reveal max-h-[92vh] overflow-y-auto"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-2.5">
          <div>
            <p className="text-xs font-bold text-[#8C5A32]">
              Задание №{card.id} · {card.blockTitle}
            </p>
            <h2
              id="task-card-title"
              className="font-display text-xl font-extrabold text-[#3B2A1A] leading-tight"
            >
              {card.title}
            </h2>
          </div>
          {canCouncilSwap && (
            <button
              type="button"
              onClick={onCouncilSwapCard}
              className="self-start rounded-xl bg-[#F2C94C] text-[#3B2A1A] border-2 border-[#8F6A10] px-2.5 py-1.5 text-xs font-extrabold flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0 hover:brightness-105"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Совещание: новая карточка ({state.councilTokens})
            </button>
          )}
        </div>

        <p className="text-sm sm:text-base text-[#3B2A1A] leading-relaxed bg-[#F5ECD7] rounded-2xl p-3.5 border border-[#DFC9A4]">
          {prompt}
        </p>

        {blueBonusAvailable && !task.answered && (
          <div className="mt-2.5 rounded-xl bg-[#E8F2FC] border border-[#2E7EB5] px-3 py-2 text-xs font-bold text-[#1A4E75]">
            ⭐ Синяя клетка: за успешный ответ команда также получит +1 Жетон Совещания!
          </div>
        )}

        {task.cellId === 2 && !state.gardenFirstHarvestDone && !task.answered && (
          <div className="mt-2.5 rounded-xl bg-[#E6F4EB] border border-[#3C8D5B] px-3 py-2 text-xs font-bold text-[#173A24]">
            🥕 Жетон Огорода «Урожай +2»: первый успешный сбор здесь принесёт сразу 2 лекарства в Саквояж!
          </div>
        )}

        {task.aybolitRetryHint && !task.answered && (
          <div className="mt-2.5 rounded-xl bg-[#FDF3DF] border-2 border-[#D9A74A] px-3 py-2 text-xs font-extrabold text-[#5C3A14]">
            👨‍⚕️ {task.aybolitRetryHint}
          </div>
        )}

        {/* Special pantomime scene highlight */}
        {task.pantomimeScene && (
          <div className="mt-3 rounded-2xl bg-[#E0F2E7] border-2 border-[#3C8D5B] p-3 text-center">
            <p className="text-xs font-bold text-[#225735]">Ваша сцена для пантомимы:</p>
            <p className="font-display text-lg font-extrabold text-[#173A24]">
              «{task.pantomimeScene}»
            </p>
          </div>
        )}

        {/* Interactive Puzzle Body */}
        {!task.answered && (
          <div className="mt-4 space-y-3">
            {/* 1. Varvara's 3 Boxes */}
            {card.kind === 'boxes_logic' && (
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'red' as const, label: 'Красная', say: '«Лекарство здесь»', cls: 'bg-[#CE4538] border-[#82241C] text-white' },
                  { id: 'blue' as const, label: 'Синяя', say: '«Не в Зелёной»', cls: 'bg-[#2E7EB5] border-[#1A4E75] text-white' },
                  { id: 'green' as const, label: 'Зелёная', say: '«В Красной или Синей»', cls: 'bg-[#3F8E59] border-[#225735] text-white' },
                ].map((box) => (
                  <button
                    key={box.id}
                    type="button"
                    onClick={() => finishAnswer(box.id === solveVarvaraBoxes(task.playerCountSnapshot))}
                    className={`rounded-2xl border-2 p-3 text-center font-bold cursor-pointer hover:brightness-110 active:scale-95 transition min-h-[100px] flex flex-col justify-center ${box.cls}`}
                  >
                    <span className="text-base font-extrabold">{box.label}</span>
                    <span className="text-[11px] opacity-90 mt-1">{box.say}</span>
                  </button>
                ))}
              </div>
            )}

            {/* 2. Queue order */}
            {card.kind === 'queue_order' && (
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-2">
                  {[0, 1, 2, 3].map((slot) => {
                    const pid = selectedQueue[slot];
                    const item = queueItems.find((q) => q.id === pid);
                    return (
                      <div
                        key={slot}
                        className="rounded-xl border-2 border-dashed border-[#C9AE83] bg-[#FFFDF8] p-2 text-center min-h-[68px] flex flex-col items-center justify-center"
                      >
                        <span className="text-[10px] font-bold text-[#8C5A32]">{slot + 1}-й</span>
                        {item ? (
                          <span className="text-xs font-extrabold mt-0.5">
                            {item.emoji} {item.label}
                          </span>
                        ) : (
                          <span className="text-xs text-[#B59B78]">—</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2">
                  {queueItems.map((q) => {
                    const used = selectedQueue.includes(q.id);
                    return (
                      <button
                        key={q.id}
                        type="button"
                        disabled={used}
                        onClick={() => setSelectedQueue((prev) => [...prev, q.id])}
                        className={`btn-secondary-craft rounded-xl px-3 py-2 text-xs font-bold cursor-pointer ${
                          used ? 'opacity-40 cursor-not-allowed' : ''
                        }`}
                      >
                        {q.emoji} {q.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setSelectedQueue([])}
                    className="text-xs font-bold text-[#8C5A32] underline px-2 cursor-pointer"
                  >
                    Сбросить
                  </button>
                </div>
                <button
                  type="button"
                  disabled={selectedQueue.length < 4}
                  onClick={() => {
                    const target = solveQueueOrder(task.troubleSnapshot);
                    const ok = target.every((v, i) => selectedQueue[i] === v);
                    finishAnswer(ok);
                  }}
                  className="btn-primary-craft rounded-xl px-5 py-2.5 text-sm font-extrabold cursor-pointer w-full"
                >
                  Проверить очередь
                </button>
              </div>
            )}

            {/* 3. Robinson Clock */}
            {card.kind === 'clock_logic' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { id: 'yellow', label: 'Успеем с запасом 10 минут', match: 'Успеем с запасом 10 минут' },
                  { id: 'blue', label: 'Опоздаем на 15 минут', match: 'Опоздаем на 15 минут' },
                  { id: 'green', label: 'Опоздаем на 5 минут', match: 'Опоздаем на 5 минут' },
                  { id: 'red', label: 'Успеем с запасом 15 минут', match: 'Успеем с запасом 15 минут' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      const solved = solveRobinsonClock(task.cellColor);
                      finishAnswer(opt.match === solved.label);
                    }}
                    className="btn-secondary-craft rounded-xl px-3 py-3 text-sm font-bold text-left cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {/* 4. Cabins order */}
            {card.kind === 'cabins_order' && (
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-2">
                  {[0, 1, 2, 3].map((slot) => {
                    const pid = selectedCabins[slot];
                    const item = cabinPeople.find((p) => p.id === pid);
                    return (
                      <div
                        key={slot}
                        className="rounded-xl border-2 border-dashed border-[#C9AE83] bg-[#FFFDF8] p-2 text-center min-h-[68px] flex flex-col items-center justify-center"
                      >
                        <span className="text-[10px] font-bold text-[#8C5A32]">Каюта №{slot + 1}</span>
                        {item ? (
                          <span className="text-xs font-extrabold mt-0.5">
                            {item.emoji} {item.label}
                          </span>
                        ) : (
                          <span className="text-xs text-[#B59B78]">—</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2">
                  {cabinPeople.map((p) => {
                    const used = selectedCabins.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={used}
                        onClick={() => setSelectedCabins((prev) => [...prev, p.id])}
                        className={`btn-secondary-craft rounded-xl px-3 py-2 text-xs font-bold cursor-pointer ${
                          used ? 'opacity-40 cursor-not-allowed' : ''
                        }`}
                      >
                        {p.emoji} {p.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setSelectedCabins([])}
                    className="text-xs font-bold text-[#8C5A32] underline px-2 cursor-pointer"
                  >
                    Сбросить
                  </button>
                </div>
                <button
                  type="button"
                  disabled={selectedCabins.length < 4}
                  onClick={() => {
                    const target = solveCabinsOrder(task.troubleSnapshot);
                    const ok = target.every((v, i) => selectedCabins[i] === v);
                    finishAnswer(ok);
                  }}
                  className="btn-primary-craft rounded-xl px-5 py-2.5 text-sm font-extrabold cursor-pointer w-full"
                >
                  Проверить каюты
                </button>
              </div>
            )}

            {/* 4b. Birds on fence order */}
            {card.kind === 'birds_order' && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((slot) => {
                    const bid = selectedBirds[slot];
                    const item = birdItems.find((b) => b.id === bid);
                    return (
                      <div
                        key={slot}
                        className="rounded-xl border-2 border-dashed border-[#C9AE83] bg-[#FFFDF8] p-2 text-center min-h-[68px] flex flex-col items-center justify-center"
                      >
                        <span className="text-[10px] font-bold text-[#8C5A32]">Жердь № {slot + 1}</span>
                        {item ? (
                          <span className="text-xs font-extrabold mt-0.5">
                            {item.emoji} {item.label}
                          </span>
                        ) : (
                          <span className="text-xs text-[#B59B78]">—</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2">
                  {birdItems.map((b) => {
                    const used = selectedBirds.includes(b.id);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        disabled={used}
                        onClick={() => setSelectedBirds((prev) => [...prev, b.id])}
                        className={`btn-secondary-craft rounded-xl px-3 py-2 text-xs font-bold cursor-pointer ${
                          used ? 'opacity-40 cursor-not-allowed' : ''
                        }`}
                      >
                        {b.emoji} {b.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setSelectedBirds([])}
                    className="text-xs font-bold text-[#8C5A32] underline px-2 cursor-pointer"
                  >
                    Сбросить
                  </button>
                </div>
                <button
                  type="button"
                  disabled={selectedBirds.length < 3}
                  onClick={() => {
                    const target = solveBirdsOrder(
                      task.troubleSnapshot,
                      isGoodWeather(state.weather)
                    );
                    const ok = target.every((v, i) => selectedBirds[i] === v);
                    finishAnswer(ok);
                  }}
                  className="btn-primary-craft rounded-xl px-5 py-2.5 text-sm font-extrabold cursor-pointer w-full"
                >
                  Проверить птиц
                </button>
              </div>
            )}

            {/* 5. Swallow Cipher (Card #20 — untranslated word list; Good weather = meaning, Heavy = consonants) */}
            {card.kind === 'swallow_cipher' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs font-bold">
                  {SWALLOW_CIPHER_WORDS.map((word, idx) => (
                    <div
                      key={word}
                      className="rounded-lg bg-[#FFFDF8] border border-[#C9AE83] px-2.5 py-1.5 text-center"
                    >
                      {idx + 1}. {word}
                    </div>
                  ))}
                </div>
                {isGoodWeather(state.weather) ? (
                  <>
                    <p className="text-xs text-[#6E553B] font-semibold">
                      Хорошая погода — выберите верный перевод нужного слова:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {cipherMeanings.map((meaning) => (
                        <button
                          key={meaning}
                          type="button"
                          onClick={() => {
                            const solved = solveSwallowCipher(task.troubleSnapshot);
                            finishAnswer(meaning === solved.meaning);
                          }}
                          className="btn-secondary-craft rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold text-left cursor-pointer"
                        >
                          {meaning}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-[#6E553B] font-semibold">
                      Тяжёлая погода — покажите слово жестом и выберите количество согласных букв:
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {[2, 3, 4, 5].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => {
                            const solved = solveSwallowCipher(task.troubleSnapshot);
                            finishAnswer(cnt === solved.consonants);
                          }}
                          className="btn-secondary-craft rounded-xl py-3 text-base font-extrabold cursor-pointer tabular-nums"
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 6. Standard Choice */}
            {card.kind === 'choice' && card.options && (
              <div className="grid grid-cols-1 gap-2">
                {card.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      const ok = card.correctOptionIds
                        ? card.correctOptionIds.includes(opt.id)
                        : opt.id === card.correctOptionId;
                      finishAnswer(ok);
                    }}
                    className="btn-secondary-craft rounded-xl px-4 py-3 text-sm font-bold text-left cursor-pointer min-h-[46px]"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {/* 7. Carrot / Bandages / Fixed Number Input */}
            {(card.kind === 'number_input' || card.kind === 'bandages_math') && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = Number(numberAnswer.trim());
                  const expected =
                    card.correctNumber !== undefined
                      ? card.correctNumber
                      : card.kind === 'bandages_math'
                        ? solveBandagesMath(
                            task.playerCountSnapshot,
                            isGoodWeather(state.weather)
                          )
                        : solveCarrotMath(task.playerCountSnapshot);
                  finishAnswer(Number.isFinite(val) && val === expected);
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="number"
                  inputMode="numeric"
                  required
                  value={numberAnswer}
                  onChange={(e) => setNumberAnswer(e.target.value)}
                  placeholder="Введите число..."
                  className="flex-1 rounded-xl border-2 border-[#C9AE83] bg-[#FFFDF8] px-4 py-3 text-base font-extrabold text-[#3B2A1A] min-h-[48px] tabular-nums"
                />
                <button
                  type="submit"
                  className="btn-primary-craft rounded-xl px-6 py-3 text-sm font-extrabold cursor-pointer min-h-[48px] whitespace-nowrap"
                >
                  Ответить
                </button>
              </form>
            )}

            {/* 7b. Candy share (per player + remainder to Crocodile) */}
            {card.kind === 'candy_math' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const pVal = Number(candyPerPlayer.trim());
                  const rVal = Number(candyRemainder.trim());
                  const solved = solveCandyShare(
                    task.troubleSnapshot,
                    task.playerCountSnapshot
                  );
                  finishAnswer(
                    Number.isFinite(pVal) &&
                      Number.isFinite(rVal) &&
                      pVal === solved.perPlayer &&
                      rVal === solved.remainder
                  );
                }}
                className="space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="block text-xs font-bold text-[#3B2A1A]">
                    <span className="block mb-1">Каждому игроку (штук):</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      required
                      value={candyPerPlayer}
                      onChange={(e) => setCandyPerPlayer(e.target.value)}
                      placeholder="Сколько каждому..."
                      className="w-full rounded-xl border-2 border-[#C9AE83] bg-[#FFFDF8] px-3 py-2.5 text-base font-extrabold text-[#3B2A1A] min-h-[46px] tabular-nums"
                    />
                  </label>
                  <label className="block text-xs font-bold text-[#3B2A1A]">
                    <span className="block mb-1">Останется Крокодилу (штук):</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      required
                      value={candyRemainder}
                      onChange={(e) => setCandyRemainder(e.target.value)}
                      placeholder="Остаток Крокодилу..."
                      className="w-full rounded-xl border-2 border-[#C9AE83] bg-[#FFFDF8] px-3 py-2.5 text-base font-extrabold text-[#3B2A1A] min-h-[46px] tabular-nums"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="btn-primary-craft rounded-xl px-6 py-3 text-sm font-extrabold cursor-pointer min-h-[46px] w-full"
                >
                  Проверить деление
                </button>
              </form>
            )}

            {/* 8. Ship Sorting */}
            {card.kind === 'sort_ship' && card.sortItems && (
              <div className="space-y-2.5">
                {card.sortItems.map((item) => {
                  const chosen = sortMap[item.id];
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#C9AE83] bg-[#FFFDF8] p-2.5 flex items-center justify-between gap-2"
                    >
                      <span className="text-sm font-extrabold text-[#3B2A1A]">
                        {item.emoji} {item.label}
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSortMap((p) => ({ ...p, [item.id]: 'self' }))}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-bold border cursor-pointer ${
                            chosen === 'self'
                              ? 'bg-[#2E7EB5] text-white border-[#1A4E75]'
                              : 'bg-[#F5ECD7] text-[#3B2A1A] border-[#C9AE83]'
                          }`}
                        >
                          Сам
                        </button>
                        <button
                          type="button"
                          onClick={() => setSortMap((p) => ({ ...p, [item.id]: 'croc' }))}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-bold border cursor-pointer ${
                            chosen === 'croc'
                              ? 'bg-[#3C8D5B] text-white border-[#225735]'
                              : 'bg-[#F5ECD7] text-[#3B2A1A] border-[#C9AE83]'
                          }`}
                        >
                          На Крокодила
                        </button>
                      </div>
                    </div>
                  );
                })}
                <button
                  type="button"
                  disabled={card.sortItems.some((item) => !sortMap[item.id])}
                  onClick={() => {
                    const ok = card.sortItems!.every((item) => sortMap[item.id] === item.bucket);
                    finishAnswer(ok);
                  }}
                  className="btn-primary-craft rounded-xl px-5 py-2.5 text-sm font-extrabold w-full cursor-pointer"
                >
                  Проверить спасение
                </button>
              </div>
            )}

            {/* 9. Timer Blitz */}
            {card.kind === 'timer_blitz' && (
              <div className="space-y-3 text-center">
                <div className="flex items-center justify-center gap-3">
                  <div className="rounded-2xl bg-[#3B2A1A] text-[#FFF8EA] px-5 py-2.5 flex items-center gap-2 font-extrabold text-2xl tabular-nums">
                    <Clock className="w-5 h-5 text-[#F4CE6A]" />
                    {timeLeft} секунд
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (timeLeft === 0) {
                        setTimeLeft(card.timerSeconds || 15);
                        setTimerRunning(true);
                      } else {
                        setTimerRunning((r) => !r);
                      }
                    }}
                    className="btn-secondary-craft rounded-xl px-4 py-2.5 text-sm font-bold cursor-pointer min-h-[44px]"
                  >
                    {timerRunning ? 'Пауза' : timeLeft === 0 ? 'Заново' : 'Старт таймера'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => finishAnswer(true)}
                    className="btn-emerald-craft rounded-xl py-3 text-sm font-extrabold cursor-pointer min-h-[48px]"
                  >
                    Сделали! ✅
                  </button>
                  <button
                    type="button"
                    onClick={() => finishAnswer(false)}
                    className="btn-secondary-craft rounded-xl py-3 text-sm font-extrabold cursor-pointer min-h-[48px]"
                  >
                    Не успели ❌
                  </button>
                </div>
              </div>
            )}

            {/* 10. Fix Errors */}
            {card.kind === 'fix_errors' && card.errorOptions && (
              <div className="space-y-2">
                {card.errorOptions.map((opt) => {
                  const checked = Boolean(errorChecks[opt.id]);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setErrorChecks((prev) => ({ ...prev, [opt.id]: !prev[opt.id] }))
                      }
                      className={`w-full rounded-xl border-2 px-3.5 py-2.5 text-left text-xs sm:text-sm font-bold cursor-pointer transition flex items-center gap-2.5 ${
                        checked
                          ? 'bg-[#FCEAE8] border-[#C93F32] text-[#7D2219]'
                          : 'bg-[#FFFDF8] border-[#C9AE83] text-[#3B2A1A]'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 text-xs ${
                          checked ? 'bg-[#C93F32] border-[#7D2219] text-white' : 'border-[#8C5A32]'
                        }`}
                      >
                        {checked ? '✓' : ''}
                      </span>
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    const ok = card.errorOptions!.every(
                      (opt) => Boolean(errorChecks[opt.id]) === opt.isError
                    );
                    finishAnswer(ok);
                  }}
                  className="btn-primary-craft rounded-xl px-5 py-2.5 text-sm font-extrabold w-full cursor-pointer"
                >
                  Проверить ошибки
                </button>
              </div>
            )}
          </div>
        )}

        {/* Result & Reward Picker */}
        {task.answered && (
          <div className="mt-4 space-y-4">
            <div
              className={`rounded-2xl p-4 border-2 ${
                task.passed
                  ? 'bg-[#E6F4EB] border-[#3C8D5B] text-[#173A24]'
                  : 'bg-[#FCEAE8] border-[#C93F32] text-[#7D2219]'
              }`}
            >
              <div className="flex items-center gap-2 font-display text-lg font-extrabold">
                {task.passed ? (
                  <>
                    <CheckCircle2 className="w-6 h-6 text-[#2F7A49]" />
                    {task.rewardClaimed
                      ? 'Награда получена!'
                      : task.rewardQuota > 1
                        ? `Урожай Огорода: Шаг ${task.rewardClaimedCount + 1} из ${task.rewardQuota} (осталось ${remainingQuota})`
                        : 'Верно! Выберите награду:'}
                  </>
                ) : (
                  <>
                    <XCircle className="w-6 h-6 text-[#C93F32]" />
                    В этот раз не вышло
                  </>
                )}
              </div>
              <p className="text-xs sm:text-sm mt-1 opacity-90">{card.explanation}</p>
            </div>

            {task.passed && !task.rewardClaimed && remainingQuota > 0 && (
              <div className="space-y-3">
                {/* 1. Pick medicine into Satchel (with full-satchel replacement picker!) */}
                <div className="rounded-2xl bg-[#FFFDF8] border border-[#C9AE83] p-3">
                  <p className="text-xs font-extrabold text-[#3B2A1A] mb-2 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#D9A74A]" />
                    {task.rewardQuota > 1
                      ? satchelHasSpace
                        ? `Шаг ${task.rewardClaimedCount + 1} из ${task.rewardQuota} — возьмите лекарство в Саквояж (${state.satchel.length} из 4):`
                        : `Шаг ${task.rewardClaimedCount + 1} из ${task.rewardQuota} — Саквояж полон (4 из 4): выберите новое лекарство для замены:`
                      : satchelHasSpace
                        ? `Взять 1 лекарство в Саквояж (${state.satchel.length} из 4):`
                        : 'Саквояж полон (4 из 4) — выберите новое лекарство для замены:'}
                  </p>
                  {!pendingReplaceMed ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {MEDICINE_LIST.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          disabled={claimLock}
                          onClick={() => {
                            if (satchelHasSpace) {
                              handleLockedClaim(() => onClaimMedicine(m.id));
                            } else {
                              setPendingReplaceMed(m.id);
                            }
                          }}
                          className="btn-secondary-craft rounded-xl py-2.5 px-2 text-xs font-bold flex flex-col items-center gap-0.5 cursor-pointer disabled:opacity-50"
                        >
                          <span className="text-xl">{m.emoji}</span>
                          <span>{m.name}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#FDF3DF] border-2 border-[#D9A74A] p-3 space-y-2 animate-card-reveal">
                      <p className="text-xs font-extrabold text-[#3B2A1A]">
                        Саквояж полон — нажмите на любое лекарство, чтобы заменить его на{' '}
                        <span className="whitespace-nowrap">
                          {MEDICINES[pendingReplaceMed].emoji} {MEDICINES[pendingReplaceMed].name}
                        </span>
                        :
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {state.satchel.map((curMed, slotIdx) => (
                          <button
                            key={`${curMed}-${slotIdx}`}
                            type="button"
                            disabled={claimLock}
                            onClick={() => {
                              const picked = pendingReplaceMed;
                              handleLockedClaim(() => {
                                onClaimMedicine(picked, slotIdx);
                                setPendingReplaceMed(null);
                              });
                            }}
                            className="btn-primary-craft rounded-xl py-2 px-2 text-xs font-extrabold flex flex-col items-center gap-0.5 cursor-pointer disabled:opacity-50"
                          >
                            <span className="text-xl">{MEDICINES[curMed].emoji}</span>
                            <span className="leading-tight">Заменить</span>
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setPendingReplaceMed(null)}
                        className="text-xs font-bold text-[#8C5A32] underline cursor-pointer"
                      >
                        Выбрать другое
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. Heal patient if available here */}
                {healables.some((h) => h.hasMeds || h.canMiracleHeal) && (
                  <div className="rounded-2xl bg-[#E6F4EB] border border-[#3C8D5B] p-3 space-y-2">
                    <p className="text-xs font-extrabold text-[#173A24]">
                      Вылечить пациента на этой клетке:
                    </p>
                    {healables
                      .filter((h) => h.hasMeds || h.canMiracleHeal)
                      .map(({ patient, hasMeds, canMiracleHeal }) => (
                        <div
                          key={patient.id}
                          className="flex flex-wrap items-center justify-between gap-2 bg-white/80 rounded-xl p-2 border border-[#3C8D5B]/30"
                        >
                          <div className="text-xs font-bold text-[#173A24]">
                            {patient.emoji} {patient.name}{' '}
                            {!patient.isWildcard &&
                              `(${patient.needs.map((n) => MEDICINES[n].emoji).join(' ')})`}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {hasMeds && patient.isWildcard && (
                              <>
                                <select
                                  aria-label="Лекарство для Львёнка"
                                  value={lionWildcardMed || state.satchel[0]}
                                  onChange={(e) => setLionWildcardMed(e.target.value as MedicineId)}
                                  className="rounded-lg border border-[#C9AE83] bg-white px-2 py-1 text-xs font-bold"
                                >
                                  {state.satchel.map((m, i) => (
                                    <option key={`${m}-${i}`} value={m}>
                                      {MEDICINES[m].emoji} {MEDICINES[m].name}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  disabled={claimLock}
                                  onClick={() =>
                                    handleLockedClaim(() =>
                                      onClaimHeal(patient, false, lionWildcardMed || state.satchel[0])
                                    )
                                  }
                                  className="btn-emerald-craft rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
                                >
                                  Вылечить (Беда −2)
                                </button>
                              </>
                            )}
                            {hasMeds && !patient.isWildcard && (
                              <button
                                type="button"
                                disabled={claimLock}
                                onClick={() => handleLockedClaim(() => onClaimHeal(patient, false))}
                                className="btn-emerald-craft rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
                              >
                                Вылечить!
                              </button>
                            )}
                            {canMiracleHeal && (
                              <button
                                type="button"
                                disabled={claimLock}
                                onClick={() => handleLockedClaim(() => onClaimHeal(patient, true))}
                                className="btn-secondary-craft rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
                              >
                                Чудо-рецепт (−1 лекарство)
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {/* 3. Yellow cell clue / cell 3 heal / post-lock yellow note */}
                {(canOpenClue || canCell3Heal || (isYellowCell && (state.keyStolen || state.keySolved))) && (
                  <div className="rounded-2xl bg-[#FDF3DF] border border-[#D9A74A] p-3 space-y-2">
                    {canOpenClue && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold text-[#6E553B]">
                          🔎 Источник подсказки (клетка {task.cellId}): {getYellowCellClueSource(task.cellId)}
                        </p>
                        <button
                          type="button"
                          disabled={claimLock}
                          onClick={() => handleLockedClaim(onClaimClue)}
                          className="btn-secondary-craft rounded-xl px-3.5 py-2 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Search className="w-3.5 h-3.5 text-[#8C5A32]" />
                          Открыть 1 Подсказку (Поиск ключа)
                        </button>
                      </div>
                    )}
                    {isYellowCell && (state.keyStolen || state.keySolved) && (
                      <p className="text-xs font-bold text-[#6E553B]">
                        Замок уже открыт — возьмите нужное лекарство в Саквояж выше.
                      </p>
                    )}
                    {canCell3Heal && (
                      <button
                        type="button"
                        disabled={claimLock}
                        onClick={() => handleLockedClaim(onClaimCell3Heal)}
                        className="btn-emerald-craft rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer"
                      >
                        Помощь Вани и Тани: Беда −1
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="btn-primary-craft rounded-xl px-5 py-2.5 text-sm font-extrabold cursor-pointer min-h-[44px]"
              >
                {task.passed && !task.rewardClaimed ? 'Пропустить остаток награды' : 'Закрыть'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
