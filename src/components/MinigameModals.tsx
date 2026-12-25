import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  KeyRound,
  MessageCircle,
  Shield,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import {
  FINAL_BLITZ_QUESTIONS,
  HIDEOUTS,
  MEDICINE_LIST,
  MEDICINES,
  STORM_QUESTIONS,
  SWALLOW_CIPHER_WORDS,
} from '../game/data';
import { getMischiefZoneByCell, getMischiefZoneLabel, getMischiefZoneText } from '../game/rules';
import { playCardFlip, playHealChord, playOopsTone, playVictoryFanfare } from '../game/sound';
import type {
  GameState,
  HideoutId,
  MedicineId,
  MischiefDef,
} from '../game/types';
import { BarmaleyPortrait, BarmaleySleepingScene } from './StoryCharacters';

/* =========================================================
   1. Detective Notebook Modal
   ========================================================= */
export function NotebookModal({
  state,
  onClose,
}: {
  state: GameState;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-[#2A1D12]/65 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="stitched-card rounded-3xl w-full max-w-md p-5 animate-card-reveal max-h-[88vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-extrabold text-[#3B2A1A]">
            Блокнот Улик · Тайники Бармалея
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть блокнот"
            className="p-2 rounded-xl hover:bg-[#EADBC0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-[#6E553B] mb-3">
          В одном из 6 тайников спрятан ключ от замка. Улики вычёркивают места, где ключа точно НЕТ.
        </p>
        <div className="space-y-2">
          {HIDEOUTS.map((h) => {
            const eliminated = state.revealedClues.includes(h.id);
            const foundHere = state.keySolved && state.secretHideout === h.id;
            return (
              <div
                key={h.id}
                className={`rounded-2xl p-3 border-2 flex items-center justify-between gap-2 ${
                  foundHere
                    ? 'bg-[#E6F4EB] border-[#3C8D5B]'
                    : eliminated
                      ? 'bg-[#EDE3D1] border-[#C9AE83] opacity-65'
                      : 'bg-[#FFFDF8] border-[#C9AE83]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">{h.emoji}</span>
                  <div>
                    <p
                      className={`text-sm font-extrabold ${
                        eliminated ? 'line-through text-[#7A6652]' : 'text-[#3B2A1A]'
                      }`}
                    >
                      {h.name}
                    </p>
                    {eliminated && (
                      <p className="text-[11px] text-[#7A6652]">Проверено — пусто</p>
                    )}
                    {foundHere && (
                      <p className="text-[11px] font-bold text-[#1F5432]">Ключ найден здесь!</p>
                    )}
                  </div>
                </div>
                {eliminated && <XCircle className="w-5 h-5 text-[#A85B4F] shrink-0" />}
                {foundHere && <KeyRound className="w-5 h-5 text-[#2F7A49] shrink-0" />}
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="btn-primary-craft rounded-xl w-full py-2.5 mt-4 text-sm font-extrabold cursor-pointer min-h-[44px]"
        >
          Понятно
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   2. Cheat Sheet Modal ("Твой ход + Словарик")
   ========================================================= */
export function CheatSheetModal({ onClose }: { onClose: () => void }) {
  const dictionary = [
    { word: 'КАПУКИ, КАНУКИ!', meaning: 'Здравствуйте!' },
    { word: 'ЧАКА!', meaning: 'Спасибо!' },
    { word: 'ЛАМА, ВОНОЙ, ФИФИ, КУКУ!', meaning: 'Лошадь просит очки' },
    { word: 'МАЛАКУЧА!', meaning: 'Ура! Слава доктору!' },
    { word: 'КАРАБУКИ, МАРАБУКИ, БУ!', meaning: 'Клятва слушаться доктора' },
    { word: 'ТКЕЛЛА', meaning: 'Весёлый танец обезьянок' },
    { word: 'АБУЗО', meaning: 'Звериное слово (в шифре Ласточки)' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#2A1D12]/65 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="stitched-card rounded-3xl w-full max-w-md p-5 animate-card-reveal max-h-[88vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-extrabold text-[#3B2A1A]">
            Памятка: Твой ход + Словарик
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть памятку"
            className="p-2 rounded-xl hover:bg-[#EADBC0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl bg-[#F5ECD7] border border-[#DFC9A4] p-3 mb-3 space-y-1.5 text-xs text-[#3B2A1A]">
          <p className="font-extrabold text-sm">В свой ход у тебя 2 действия (⚡⚡):</p>
          <p>• <strong>ШАГ (1 ⚡):</strong> перейди на соседнюю пуговицу. На 3+ игроках можно бесплатно взять 1 попутчика.</p>
          <p>• <strong>ДЕЛО (1 ⚡):</strong> вытяни карту Задания. За успех возьми лекарство (на Огороде впервые — сразу 2!) или открой Улику на жёлтой пуговице.</p>
          <p>• <strong>ЛЕЧЕНИЕ (0 ⚡):</strong> нажми на пациента в своей зоне, когда собраны нужные лекарства!</p>
          <p>• <strong>Срочный рывок:</strong> когда действия кончились, 1 раз за ход можно взять +1 действие ценой Беды +1.</p>
        </div>

        <h3 className="font-display text-sm font-extrabold text-[#3B2A1A] mb-2">
          Словарик звериного языка
        </h3>
        <div className="space-y-1.5 mb-3">
          {dictionary.map((entry) => (
            <div
              key={entry.word}
              className="rounded-xl bg-[#FFFDF8] border border-[#DFC9A4] px-3 py-2 flex items-center justify-between gap-2 text-xs"
            >
              <span className="font-extrabold text-[#8C5A32]">{entry.word}</span>
              <span className="text-[#3B2A1A] text-right">{entry.meaning}</span>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-[#6E553B]">
          Для Дешифратора Ласточки: {SWALLOW_CIPHER_WORDS.map((w, i) => `${i + 1}.${w}`).join(' · ')}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="btn-primary-craft rounded-xl w-full py-2.5 mt-4 text-sm font-extrabold cursor-pointer min-h-[44px]"
        >
          Закрыть
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   3. Mischief (Козни) Card Modal
   ========================================================= */
export function MischiefModal({
  card,
  playerPosition,
  shieldHeroName,
  canAvvaSuperCancel,
  satchel,
  onAvvaSuperCancel,
  onApply,
  onClose,
}: {
  card: MischiefDef;
  playerPosition: number;
  shieldHeroName: string | null;
  canAvvaSuperCancel: boolean;
  satchel: MedicineId[];
  onAvvaSuperCancel: () => void;
  onApply: (
    choice: 'default' | 'drop_med' | 'trouble_plus2' | 'reward_med' | 'reward_trouble',
    param?: number | MedicineId
  ) => void;
  onClose: () => void;
}) {
  const [resolved, setResolved] = useState(false);
  const zoneKey = getMischiefZoneByCell(playerPosition);
  const zoneLabel = getMischiefZoneLabel(zoneKey);
  const zoneText = getMischiefZoneText(card, playerPosition);

  const handleResolve = (
    choice: 'default' | 'drop_med' | 'trouble_plus2' | 'reward_med' | 'reward_trouble',
    param?: number | MedicineId
  ) => {
    if (resolved) return;
    setResolved(true);
    onApply(choice, param);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2A1D12]/65 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className={`stitched-card rounded-3xl w-full max-w-md p-5 animate-card-reveal ${
          card.goodEvent ? 'bg-[#F0FAF3]' : 'bg-[#FFF5F2]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <p className="text-xs font-bold text-[#8C5A32] uppercase tracking-wide">
            {card.goodEvent ? 'Добрая весть!' : 'Карта КОЗНИ'}
          </p>
          <span className="rounded-lg bg-[#F5ECD7] border border-[#C9AE83] px-2 py-0.5 text-[10px] font-extrabold text-[#6E553B]">
            {zoneLabel}
          </span>
        </div>
        <h2 className="font-display text-xl font-extrabold text-[#3B2A1A] mb-2">
          {card.title}
        </h2>
        <p className="text-sm text-[#3B2A1A] leading-relaxed bg-[#FFFDF8] rounded-2xl p-3.5 border border-[#DFC9A4]">
          {zoneText}
        </p>

        {shieldHeroName ? (
          <div className="mt-4 rounded-2xl bg-[#E6F4EB] border-2 border-[#3C8D5B] p-3 text-sm font-bold text-[#173A24] flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#2F7A49] shrink-0" />
            <span>{shieldHeroName} отменяет эту кознь! Беда не сдвигается.</span>
          </div>
        ) : card.rewardMedicine ? (
          <div className="mt-4 space-y-2">
            {satchel.length < 4 ? (
              <>
                <p className="text-xs font-bold text-[#173A24]">
                  Выберите 1 лекарство в Саквояж ({satchel.length} из 4):
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {MEDICINE_LIST.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleResolve('reward_med', m.id)}
                      className="btn-emerald-craft rounded-xl px-3 py-2 text-xs font-extrabold cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span className="text-base">{m.emoji}</span>
                      <span>{m.name}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleResolve('reward_trouble')}
                className="btn-emerald-craft rounded-xl w-full py-3 text-sm font-extrabold cursor-pointer min-h-[46px]"
              >
                Саквояж полон — снизить Беду на −1!
              </button>
            )}
          </div>
        ) : card.choiceDropMedicine ? (
          <div className="mt-4 space-y-2">
            <p className="text-xs font-bold text-[#6E553B]">Выберите выход:</p>
            {satchel.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {satchel.map((med, idx) => (
                  <button
                    key={`${med}-${idx}`}
                    type="button"
                    onClick={() => handleResolve('drop_med', idx)}
                    className="btn-secondary-craft rounded-xl px-3 py-2 text-xs font-extrabold cursor-pointer"
                  >
                    Сбросить {MEDICINES[med].emoji} {MEDICINES[med].name}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => handleResolve('trouble_plus2')}
              className="btn-primary-craft rounded-xl w-full py-2.5 text-sm font-extrabold cursor-pointer min-h-[44px]"
            >
              Подвинуть Беду на +{card.dropMedicineTroubleAlt ?? 2}
            </button>
          </div>
        ) : null}

        {!shieldHeroName && !card.goodEvent && canAvvaSuperCancel && (
          <button
            type="button"
            onClick={() => {
              if (resolved) return;
              setResolved(true);
              playHealChord();
              onAvvaSuperCancel();
              onClose();
            }}
            className="mt-3 rounded-xl w-full py-2.5 px-3 text-xs sm:text-sm font-extrabold bg-[#F2C94C] text-[#3B2A1A] border-2 border-[#8F6A10] cursor-pointer hover:brightness-105"
          >
            🐕 Суперсила Аввы «Громкий лай»: отменить кознь (1 раз за игру)!
          </button>
        )}

        {!card.rewardMedicine && (!card.choiceDropMedicine || shieldHeroName) && (
          <button
            type="button"
            onClick={() => handleResolve('default')}
            className={`rounded-xl w-full py-3 mt-4 text-sm font-extrabold cursor-pointer min-h-[46px] ${
              card.goodEvent || shieldHeroName || card.troubleDelta === 0
                ? 'btn-emerald-craft'
                : 'btn-primary-craft'
            }`}
          >
            {shieldHeroName
              ? 'Отлично! Передать ход'
              : card.goodEvent
                ? 'Ура! Беда −1'
                : card.troubleDelta === 0
                  ? 'Беда не выросла! Передать ход'
                  : 'Принять и передать ход'}
          </button>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   4. Bumba Scout Modal (auto at end of Bumba's turn)
   ========================================================= */
export function BumbaScoutModal({
  topTwo,
  playerPosition,
  onPickOrder,
}: {
  topTwo: MischiefDef[];
  playerPosition: number;
  onPickOrder: (putFirstOnTop: boolean) => void;
}) {
  const zoneLabel = getMischiefZoneLabel(getMischiefZoneByCell(playerPosition));
  return (
    <div className="fixed inset-0 z-50 bg-[#2A1D12]/65 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="stitched-card rounded-3xl w-full max-w-lg p-5 animate-card-reveal">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-[#6C548E]" />
            <h2 className="font-display text-lg font-extrabold text-[#3B2A1A]">
              Зоркие глаза Совы Бумбы
            </h2>
          </div>
          <span className="rounded-lg bg-[#F5ECD7] border border-[#C9AE83] px-2 py-0.5 text-[10px] font-extrabold text-[#6E553B]">
            {zoneLabel}
          </span>
        </div>
        <p className="text-xs text-[#6E553B] mb-3">
          Выберите, какая из 2 верхних карт КОЗНИ откроется сейчас, а какая уйдёт под низ колоды:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {topTwo.map((c, idx) => (
            <button
              key={`${c.id}-${idx}`}
              type="button"
              onClick={() => {
                playCardFlip();
                onPickOrder(idx === 0);
              }}
              className="rounded-2xl border-2 border-[#C9AE83] bg-[#FFFDF8] p-3.5 text-left hover:border-[#6C548E] hover:bg-[#F5F1FA] cursor-pointer transition flex flex-col justify-between"
            >
              <div>
                <p className="text-sm font-extrabold text-[#3B2A1A]">{c.title}</p>
                <p className="text-xs text-[#6E553B] mt-1">{getMischiefZoneText(c, playerPosition)}</p>
              </div>
              <span className="mt-3 inline-block text-xs font-extrabold text-[#6C548E] underline">
                Открыть эту карту сейчас
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   5. Cell 6 Storm Modal (Zero whales — Part 1 questions)
   ========================================================= */
export function StormModal({
  councilTokens,
  onUseCouncilReroll,
  onResult,
}: {
  councilTokens: number;
  onUseCouncilReroll: () => void;
  onResult: (safe: boolean) => void;
}) {
  const [qIndex, setQIndex] = useState(() => Math.floor(Math.random() * STORM_QUESTIONS.length));
  const [wrongMsg, setWrongMsg] = useState('');
  const q = STORM_QUESTIONS[qIndex];

  return (
    <div className="fixed inset-0 z-50 bg-[#2A1D12]/65 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="stitched-card rounded-3xl w-full max-w-md p-5 animate-card-reveal">
        <p className="text-xs font-bold text-[#2E7EB5] uppercase">Клетка 6 · Морская Буря!</p>
        <h2 className="font-display text-xl font-extrabold text-[#3B2A1A] mt-1 mb-2">
          Волна накрывает корабль!
        </h2>
        <p className="text-sm text-[#3B2A1A] bg-[#F5ECD7] rounded-2xl p-3 border border-[#DFC9A4] mb-3">
          {q.question}
        </p>
        <div className="grid grid-cols-1 gap-2">
          {q.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                if (opt.id === q.correctId) {
                  playHealChord();
                  onResult(true);
                } else {
                  playOopsTone();
                  if (councilTokens > 0) {
                    setWrongMsg('Ой, неверно! Можно потратить Жетон Совещания или принять Беду +1.');
                  } else {
                    onResult(false);
                  }
                }
              }}
              className="btn-secondary-craft rounded-xl py-2.5 px-3 text-sm font-bold text-left cursor-pointer"
            >
              {opt.label}
            </button>
          ))}
        </div>

        {wrongMsg && (
          <div className="mt-3 rounded-2xl bg-[#FCEAE8] border border-[#C93F32]/50 p-3 space-y-2">
            <p className="text-xs font-bold text-[#7D2219]">{wrongMsg}</p>
            <div className="flex flex-wrap gap-2">
              {councilTokens > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onUseCouncilReroll();
                    setWrongMsg('');
                    setQIndex((idx) => (idx + 1) % STORM_QUESTIONS.length);
                  }}
                  className="rounded-xl bg-[#F2C94C] text-[#3B2A1A] border border-[#8F6A10] px-3 py-1.5 text-xs font-extrabold cursor-pointer flex items-center gap-1"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Потратить Совещание: другой вопрос ({councilTokens})
                </button>
              )}
              <button
                type="button"
                onClick={() => onResult(false)}
                className="btn-primary-craft rounded-xl px-3 py-1.5 text-xs font-extrabold cursor-pointer"
              >
                Принять Беду +1
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   6. Checkpoint #2: СТОП! КЛЮЧ (Detective + Hold & Pull Stealth)
   ========================================================= */
export function KeyMinigameModal({
  state,
  hasKarudoSuper,
  onKarudoRevealClue,
  onWrongGuess,
  onSolvedHideout,
  onKeyStolen,
  onClose,
}: {
  state: GameState;
  hasKarudoSuper: boolean;
  onKarudoRevealClue: () => void;
  onWrongGuess: (hideoutId: HideoutId, usedKarudoSuper: boolean) => void;
  onSolvedHideout: () => void;
  onKeyStolen: () => void;
  onClose: () => void;
}) {
  const [stage, setStage] = useState<'detective' | 'stealth'>(
    state.keySolved ? 'stealth' : 'detective'
  );
  const [feedback, setFeedback] = useState<string>('');

  // Stealth pulling state
  const [progress, setProgress] = useState(0); // 0..100
  const [pulling, setPulling] = useState(false);
  const [barmaleyAwake, setBarmaleyAwake] = useState(false);
  const [noiseHit, setNoiseHit] = useState(false);
  const [timeLeft, setTimeLeft] = useState(12);
  const pullingRef = useRef(false);
  const awakeRef = useRef(false);
  const onKeyStolenRef = useRef(onKeyStolen);
  const completedRef = useRef(false);
  pullingRef.current = pulling;
  awakeRef.current = barmaleyAwake;
  onKeyStolenRef.current = onKeyStolen;

  useEffect(() => {
    if (stage !== 'stealth') return;
    let elapsed = 0;
    const tickId = window.setInterval(() => {
      if (completedRef.current) return;
      elapsed += 0.1;
      const cycle = elapsed % 4.0;
      const isStirring = cycle >= 2.2 && cycle < 3.6;
      setBarmaleyAwake(isStirring);

      setTimeLeft((t) => Math.max(0, Number((t - 0.1).toFixed(1))));

      if (pullingRef.current) {
        if (isStirring) {
          setNoiseHit(true);
          setProgress((p) => Math.max(0, p - 6));
          playOopsTone();
        } else {
          setNoiseHit(false);
          setProgress((p) => Math.min(100, p + 4.2));
        }
      } else {
        setNoiseHit(false);
      }
    }, 100);

    return () => window.clearInterval(tickId);
  }, [stage]);

  useEffect(() => {
    if (stage !== 'stealth' || progress < 100 || completedRef.current) return;
    completedRef.current = true;
    playVictoryFanfare();
    onKeyStolenRef.current();
  }, [stage, progress]);

  const handleGuess = (id: HideoutId) => {
    if (id === state.secretHideout) {
      playHealChord();
      setFeedback('Верно! Ключ здесь! Теперь тихо вытяните его, пока Бармалей храпит!');
      onSolvedHideout();
      setStage('stealth');
    } else {
      playOopsTone();
      onWrongGuess(id, hasKarudoSuper);
      setFeedback(
        hasKarudoSuper
          ? 'Там пусто! Суперсила Карудо «Ловкий клюв» дала бесплатную 2-ю попытку (Беда не выросла).'
          : 'Там пусто! Беда +1, зато тайник вычеркнут из Блокнота.'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2A1D12]/70 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="stitched-card rounded-3xl w-full max-w-lg p-5 animate-card-reveal">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-display text-lg font-extrabold text-[#3B2A1A] flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#D9A129]" />
            КПП №2 · СТОП! КЛЮЧ
          </h2>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="p-1.5 rounded-lg hover:bg-[#EADBC0] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {stage === 'detective' ? (
          <div>
            <p className="text-xs sm:text-sm text-[#6E553B] mb-3">
              Выберите подозреваемый тайник (вычеркнутые Уликами уже закрыты):
            </p>
            {hasKarudoSuper && state.clueDeck.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  playCardFlip();
                  onKarudoRevealClue();
                }}
                className="mb-3 w-full rounded-xl bg-[#F2C94C] text-[#3B2A1A] border-2 border-[#8F6A10] px-3 py-2 text-xs font-extrabold cursor-pointer hover:brightness-105"
              >
                🦜 Суперсила Карудо «Ловкий клюв»: открыть 1 Улику бесплатно (1 раз за игру)
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              {HIDEOUTS.map((h) => {
                const elim = state.revealedClues.includes(h.id);
                return (
                  <button
                    key={h.id}
                    type="button"
                    disabled={elim}
                    onClick={() => handleGuess(h.id)}
                    className={`rounded-2xl p-3 border-2 text-left transition cursor-pointer ${
                      elim
                        ? 'bg-[#EDE3D1] border-[#C9AE83] opacity-45 line-through cursor-not-allowed'
                        : 'bg-[#FFFDF8] border-[#C9AE83] hover:border-[#D9A129] hover:bg-[#FDF3DF]'
                    }`}
                  >
                    <span className="text-xl block">{h.emoji}</span>
                    <span className="text-xs font-extrabold text-[#3B2A1A]">{h.name}</span>
                  </button>
                );
              })}
            </div>
            {feedback && (
              <p className="mt-3 text-xs font-bold text-[#7D2219] bg-[#FCEAE8] rounded-xl p-2.5 border border-[#C93F32]/40">
                {feedback}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3 text-center">
            <BarmaleySleepingScene awake={barmaleyAwake} />

            <p className="text-xs sm:text-sm text-[#3B2A1A]">
              Удерживайте кнопку, когда Бармалей <strong>ровно храпит (зелёная зона)</strong>, и отпускайте, когда он ворочается!
            </p>

            <div
              className={`rounded-2xl p-3.5 border-2 transition-colors ${
                barmaleyAwake
                  ? 'bg-[#FCEAE8] border-[#C93F32] text-[#7D2219]'
                  : 'bg-[#E6F4EB] border-[#3C8D5B] text-[#173A24]'
              }`}
            >
              <div className="flex items-center justify-center gap-2 font-display text-lg font-extrabold">
                {barmaleyAwake ? (
                  <>
                    <Volume2 className="w-6 h-6" />
                    СТОП! Бармалей ворочается!
                  </>
                ) : (
                  <>
                    <VolumeX className="w-6 h-6" />
                    Хр-р-р... ТИХО! Тяните ключ!
                  </>
                )}
              </div>
              <p className="text-xs font-bold mt-1 tabular-nums">
                Осталось времени (ориентир): {timeLeft.toFixed(1)} секунд {noiseHit ? '· Шум! Осторожно!' : ''}
              </p>
            </div>

            <div className="w-full h-7 rounded-full bg-[#EADBC0] border-2 border-[#8C5A32] overflow-hidden relative">
              <div
                className="h-full bg-gradient-to-r from-[#D9A129] to-[#3C8D5B] transition-all duration-100"
                style={{ width: `${progress}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-[#3B2A1A] tabular-nums">
                Ключ вытянут: {Math.round(progress)}%
              </span>
            </div>

            <button
              type="button"
              onMouseDown={() => setPulling(true)}
              onMouseUp={() => setPulling(false)}
              onMouseLeave={() => setPulling(false)}
              onTouchStart={(e) => {
                e.preventDefault();
                setPulling(true);
              }}
              onTouchEnd={() => setPulling(false)}
              className={`rounded-2xl w-full py-5 text-base font-extrabold cursor-pointer select-none min-h-[60px] transition active:scale-98 ${
                pulling
                  ? barmaleyAwake
                    ? 'bg-[#C93F32] text-white border-2 border-[#7D2219]'
                    : 'bg-[#2F7A49] text-white border-2 border-[#1B4A2C]'
                  : 'btn-primary-craft'
              }`}
            >
              {pulling ? 'Тянем ключ...' : 'Удерживай и тяни ключ!'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   7. Checkpoint #3: СТОП! МОСТ (Monkey chain tap or Chichi super)
   ========================================================= */
export function BridgeMinigameModal({
  linksCount,
  hasChichi,
  onBridgeDone,
  onClose,
}: {
  linksCount: number;
  hasChichi: boolean;
  onBridgeDone: (usedChichiSuper: boolean) => void;
  onClose: () => void;
}) {
  const [litIndex, setLitIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(12);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (hasChichi || failed) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasChichi, failed]);

  useEffect(() => {
    if (hasChichi || failed || timeLeft > 0) return;
    setFailed(true);
    playOopsTone();
  }, [hasChichi, failed, timeLeft]);

  const handleTapMonkey = (idx: number) => {
    if (idx !== litIndex || failed) return;
    playCardFlip();
    if (idx + 1 >= linksCount) {
      playVictoryFanfare();
      onBridgeDone(false);
    } else {
      setLitIndex(idx + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2A1D12]/70 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="stitched-card rounded-3xl w-full max-w-lg p-5 animate-card-reveal text-center">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-display text-lg font-extrabold text-[#3B2A1A]">
            КПП №3 · СТОП! МОСТ
          </h2>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="p-1.5 rounded-lg hover:bg-[#EADBC0] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {hasChichi ? (
          <div className="space-y-4">
            <p className="text-sm text-[#3B2A1A] bg-[#E6F4EB] rounded-2xl p-4 border-2 border-[#3C8D5B]">
              🐒 У Обезьянки Чичи готова Суперсила «Тропинка в кронах»! Она мигом зовёт друзей и связывает живой мост над рекой без мини-игры!
            </p>
            <button
              type="button"
              onClick={() => {
                playVictoryFanfare();
                onBridgeDone(true);
              }}
              className="btn-emerald-craft rounded-xl w-full py-3 text-base font-extrabold cursor-pointer min-h-[48px]"
            >
              Применить «Тропинку в кронах» и построить мост!
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs sm:text-sm text-[#6E553B]">
              Быстро нажимайте на светящихся обезьянок слева направо, передавая банан через реку!
              Осталось: <strong className="tabular-nums">{timeLeft} секунд</strong>
            </p>

            <div className="flex items-center justify-center gap-2 flex-wrap py-3 px-2 rounded-2xl bg-[#2D6F9E] border-2 border-[#1A4E75]">
              {Array.from({ length: linksCount }, (_, idx) => {
                const done = idx < litIndex;
                const active = idx === litIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleTapMonkey(idx)}
                    className={`w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${
                      done
                        ? 'bg-[#3C8D5B] border-[#1F5432] text-white'
                        : active
                          ? 'bg-[#FBBF24] border-[#78350F] animate-target-ring scale-110'
                          : 'bg-[#FFF8EA]/60 border-[#C9AE83] opacity-70'
                    }`}
                  >
                    <span className="text-2xl leading-none">{done ? '✅' : active ? '🍌' : '🐒'}</span>
                  </button>
                );
              })}
            </div>

            {failed && (
              <button
                type="button"
                onClick={() => {
                  setFailed(false);
                  setLitIndex(0);
                  setTimeLeft(12);
                }}
                className="btn-primary-craft rounded-xl px-5 py-2.5 text-sm font-extrabold cursor-pointer"
              >
                Попробовать снова!
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   8. Final Blitz (3 Quick Questions on Cell 16)
   ========================================================= */
export function FinalBlitzModal({
  councilTokens,
  onUseCouncilBypass,
  onVictory,
}: {
  councilTokens: number;
  onUseCouncilBypass: () => void;
  onVictory: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const [wrongMsg, setWrongMsg] = useState('');
  const q = FINAL_BLITZ_QUESTIONS[idx];

  const advance = () => {
    setWrongMsg('');
    if (idx + 1 >= FINAL_BLITZ_QUESTIONS.length) {
      playVictoryFanfare();
      onVictory();
    } else {
      setIdx(idx + 1);
    }
  };

  const handleAnswer = (optId: string) => {
    if (optId === q.correctId) {
      playHealChord();
      advance();
    } else {
      playOopsTone();
      setWrongMsg('Почти! Подумайте ещё раз всей командой.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2A1D12]/75 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="stitched-card rounded-3xl w-full max-w-md p-6 animate-card-reveal text-center">
        <p className="text-xs font-extrabold text-[#C93F32] uppercase tracking-wide mb-1">
          Финальный блиц · Вопрос {idx + 1} из {FINAL_BLITZ_QUESTIONS.length}
        </p>
        <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#3B2A1A] mb-4">
          {q.question}
        </h2>
        <div className="space-y-2">
          {q.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleAnswer(opt.id)}
              className="btn-secondary-craft rounded-xl w-full py-3 px-4 text-sm font-extrabold cursor-pointer min-h-[48px]"
            >
              {opt.label}
            </button>
          ))}
        </div>
        {wrongMsg && (
          <div className="mt-3 space-y-2">
            <p className="text-xs font-bold text-[#7D2219]">{wrongMsg}</p>
            {councilTokens > 0 && (
              <button
                type="button"
                onClick={() => {
                  onUseCouncilBypass();
                  playHealChord();
                  advance();
                }}
                className="rounded-xl bg-[#F2C94C] text-[#3B2A1A] border border-[#8F6A10] px-3 py-1.5 text-xs font-extrabold cursor-pointer inline-flex items-center gap-1"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Потратить Совещание: засчитать ответ ({councilTokens})
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   9. Outcome Modal (Victory with Confetti / Defeat)
   ========================================================= */
export function OutcomeModal({
  victory,
  state,
  onRematch,
  onBackToSetup,
}: {
  victory: boolean;
  state: GameState;
  onRematch: () => void;
  onBackToSetup: () => void;
}) {
  const confettiColors = ['#D95647', '#3C8D5B', '#D9A129', '#2E7EB5', '#FBBF24', '#EC4899'];

  return (
    <div className="fixed inset-0 z-50 bg-[#2A1D12]/75 flex items-center justify-center p-4 overflow-hidden">
      {victory && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          {Array.from({ length: 30 }, (_, i) => (
            <div
              key={i}
              className="confetti-piece absolute w-2.5 h-4 rounded-sm"
              style={{
                left: `${(i * 3.4) % 100}%`,
                top: `-20px`,
                backgroundColor: confettiColors[i % confettiColors.length],
                animationDuration: `${2.2 + (i % 5) * 0.45}s`,
                animationDelay: `${(i % 7) * 0.25}s`,
              }}
            />
          ))}
        </div>
      )}

      <div role="dialog" aria-modal="true" className="relative z-10 stitched-card rounded-3xl w-full max-w-md p-6 text-center animate-card-reveal">
        {victory ? (
          <div className="text-5xl mb-2" aria-hidden="true">
            🎉
          </div>
        ) : (
          <div className="relative flex items-center justify-center gap-2 mb-2 py-1">
            <span className="rounded-xl bg-[#FCEAE8] border-2 border-[#C93F32] px-2.5 py-1 text-xs font-extrabold text-[#9E2419] -rotate-6 shadow-sm">
              ХА-ХА-ХА!
            </span>
            <BarmaleyPortrait mood="laughing" className="w-24 h-24 animate-barmaley-bounce shrink-0" />
            <span className="rounded-xl bg-[#FCEAE8] border-2 border-[#C93F32] px-2.5 py-1 text-xs font-extrabold text-[#9E2419] rotate-6 shadow-sm">
              ХА-ХА-ХА!
            </span>
          </div>
        )}
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#3B2A1A]">
          {victory ? 'МАЛАКУЧА! ПОБЕДА!' : 'БАРМАЛЕЙ ПОБЕДИЛ!'}
        </h2>
        <p className="text-sm text-[#6E553B] mt-2">
          {victory
            ? 'Все зверята здоровы, Тянитолкай с вами, а корабль подарен Робинзону!'
            : 'Шкала Беды дошла до предела. Попробуйте ещё раз — добрые врачи обязательно справятся!'}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
          <div className="rounded-xl bg-[#F5ECD7] border border-[#C9AE83] p-2.5">
            <span className="text-[#6E553B] block">Ходов</span>
            <strong className="text-base font-extrabold tabular-nums">{state.turnNumber}</strong>
          </div>
          <div className="rounded-xl bg-[#F5ECD7] border border-[#C9AE83] p-2.5">
            <span className="text-[#6E553B] block">Беда</span>
            <strong className="text-base font-extrabold tabular-nums">
              {state.trouble} из {state.balance.troubleMax}
            </strong>
          </div>
          <div className="rounded-xl bg-[#F5ECD7] border border-[#C9AE83] p-2.5">
            <span className="text-[#6E553B] block">Здоров</span>
            <strong className="text-base font-extrabold tabular-nums">
              {state.healedPatientIds.length}
            </strong>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-xl bg-[#F5ECD7] border border-[#C9AE83] p-2">
            <span className="text-[#6E553B]">Срочных рывков: </span>
            <strong className="font-extrabold tabular-nums">{state.urgentDashesUsedTotal}</strong>
          </div>
          <div className="rounded-xl bg-[#F5ECD7] border border-[#C9AE83] p-2">
            <span className="text-[#6E553B]">Ошибок в заданиях: </span>
            <strong className="font-extrabold tabular-nums">{state.wrongTaskAnswersTotal}</strong>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onRematch}
            className="btn-primary-craft rounded-xl w-full py-3 text-sm font-extrabold cursor-pointer min-h-[48px] flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            Сыграть реванш!
          </button>
          <button
            type="button"
            onClick={onBackToSetup}
            className="btn-secondary-craft rounded-xl w-full py-2.5 text-sm font-bold cursor-pointer min-h-[44px]"
          >
            Выбрать игроков и роли
          </button>
        </div>
      </div>
    </div>
  );
}
