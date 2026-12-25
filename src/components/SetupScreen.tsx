import { useEffect, useRef, useState } from 'react';
import { ArrowRight, RefreshCw, Shuffle, Users, Sparkles, Play } from 'lucide-react';
import { DEFAULT_HERO_ORDER, HEROES, HERO_MAP } from '../game/data';
import { getBalanceConfig, shuffle } from '../game/rules';
import { playCardFlip, playHealChord, playShuffleTick } from '../game/sound';
import type { HeroId } from '../game/types';
import { SuitcaseEmblem } from './CraftIcons';

interface SetupScreenProps {
  hasSavedGame: boolean;
  savedTurn?: number;
  onContinueSaved: () => void;
  onStartGame: (names: string[], heroes: HeroId[], rotateWeatherEveryRound: boolean) => void;
  onOpenRules: () => void;
  initialCount?: number;
  initialNames?: string[];
  initialHeroes?: HeroId[];
  initialRotateWeather?: boolean;
  onDraftChange?: (
    count: number,
    names: string[],
    heroes: HeroId[],
    rotateWeatherEveryRound: boolean
  ) => void;
}

export function SetupScreen({
  hasSavedGame,
  savedTurn,
  onContinueSaved,
  onStartGame,
  onOpenRules,
  initialCount = 3,
  initialNames,
  initialHeroes,
  initialRotateWeather = false,
  onDraftChange,
}: SetupScreenProps) {
  const [playerCount, setPlayerCount] = useState<number>(initialCount);
  const [rotateWeatherEveryRound, setRotateWeatherEveryRound] = useState<boolean>(
    Boolean(initialRotateWeather)
  );
  const [names, setNames] = useState<string[]>(() => {
    if (initialNames && initialNames.length === 5) return initialNames;
    return ['Игрок 1', 'Игрок 2', 'Игрок 3', 'Игрок 4', 'Игрок 5'];
  });
  const [assignedHeroes, setAssignedHeroes] = useState<HeroId[]>(() => {
    if (initialHeroes && initialHeroes.length === 5) return initialHeroes;
    return DEFAULT_HERO_ORDER.slice(0, 5);
  });

  const [isShuffling, setIsShuffling] = useState(false);
  const [revealedCount, setRevealedCount] = useState<number>(5);
  const [swappingIndex, setSwappingIndex] = useState<number | null>(null);
  const [isDealing, setIsDealing] = useState(false);
  const timerRefs = useRef<number[]>([]);

  useEffect(() => {
    onDraftChange?.(playerCount, names, assignedHeroes, rotateWeatherEveryRound);
  }, [playerCount, names, assignedHeroes, rotateWeatherEveryRound, onDraftChange]);

  useEffect(() => {
    return () => {
      timerRefs.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const clearTimers = () => {
    timerRefs.current.forEach((id) => window.clearTimeout(id));
    timerRefs.current = [];
  };

  const balance = getBalanceConfig(playerCount);

  const handleCountChange = (count: number) => {
    playCardFlip();
    setPlayerCount(count);
    setRevealedCount(count);
    setSwappingIndex(null);
  };

  const handleRandomDraw = () => {
    if (isShuffling) return;
    clearTimers();
    setSwappingIndex(null);
    setIsShuffling(true);
    setRevealedCount(0);

    // Roulette ticks with rapid face changes
    let step = 0;
    const totalSteps = 8;
    const tick = () => {
      step += 1;
      playShuffleTick();
      const tempOrder = shuffle(DEFAULT_HERO_ORDER).slice(0, 5);
      setAssignedHeroes(tempOrder);

      if (step < totalSteps) {
        const id = window.setTimeout(tick, 95);
        timerRefs.current.push(id);
      } else {
        const finalOrder = shuffle(DEFAULT_HERO_ORDER).slice(0, 5);
        setAssignedHeroes(finalOrder);
        setIsShuffling(false);
        // Cascade card flips
        for (let i = 0; i < playerCount; i++) {
          const revealId = window.setTimeout(() => {
            playCardFlip();
            setRevealedCount(i + 1);
            if (i === playerCount - 1) {
              playHealChord();
            }
          }, 160 + i * 210);
          timerRefs.current.push(revealId);
        }
      }
    };
    tick();
  };

  const handleManualPickHero = (playerIndex: number, heroId: HeroId) => {
    playCardFlip();
    setAssignedHeroes((prev) => {
      const next = [...prev];
      const existingIdx = next.slice(0, playerCount).indexOf(heroId);
      if (existingIdx !== -1 && existingIdx !== playerIndex) {
        // Swap
        next[existingIdx] = next[playerIndex];
      }
      next[playerIndex] = heroId;
      return next;
    });
    setSwappingIndex(null);
  };

  const handleLaunch = () => {
    if (isShuffling || isDealing) return;
    setIsDealing(true);
    playHealChord();
    const id = window.setTimeout(() => {
      const activeNames = names
        .slice(0, playerCount)
        .map((n, i) => n.trim() || `Игрок ${i + 1}`);
      onStartGame(
        activeNames,
        assignedHeroes.slice(0, playerCount),
        rotateWeatherEveryRound
      );
    }, 320);
    timerRefs.current.push(id);
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 pt-4 pb-28">
      {/* Hero suitcase banner */}
      <div className="stitched-card rounded-3xl p-5 sm:p-7 mb-5">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6">
          <div className="shrink-0">
            <SuitcaseEmblem className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-md" />
          </div>
          <div className="flex-1 text-center sm:text-left">
            <p className="text-xs font-semibold tracking-wider text-[#8C5A32] uppercase mb-1">
              Семейная настольная игра · Pass &amp; Play · Офлайн
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#3B2A1A] leading-tight text-balance">
              Операция «Малакуча!»: Доктор Айболит спешит на помощь
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#6E553B] max-w-2xl">
              Кооперативное приключение по первой части повести К. Чуковского для 2–5 игроков на одном телефоне или планшете. Лечите зверят, собирайте подсказки для поиска ключа и перехитрите Бармалея!
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              {hasSavedGame && (
                <button
                  type="button"
                  onClick={onContinueSaved}
                  className="btn-emerald-craft rounded-xl px-4 py-2.5 text-sm font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer min-h-[44px]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Продолжить партию (ход {savedTurn ?? 1})
                </button>
              )}
              <button
                type="button"
                onClick={onOpenRules}
                className="btn-secondary-craft rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap cursor-pointer min-h-[44px]"
              >
                Краткие правила
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Setup grid: Players & Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
        <section className="stitched-card rounded-3xl p-5 lg:col-span-7">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-5 h-5 text-[#8C5A32]" />
            <h2 className="font-display text-lg font-extrabold text-[#3B2A1A]">
              1. Сколько игроков за столом?
            </h2>
          </div>

          <div className="grid grid-cols-4 gap-2 mb-4" role="group" aria-label="Выбор числа игроков">
            {[2, 3, 4, 5].map((cnt) => {
              const active = playerCount === cnt;
              return (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => handleCountChange(cnt)}
                  aria-pressed={active}
                  className={`rounded-2xl py-2.5 px-1.5 font-extrabold text-sm sm:text-base min-h-[50px] transition-all cursor-pointer border-2 whitespace-nowrap ${
                    active
                      ? 'bg-[#3C8D5B] text-[#FFF8EA] border-[#225735] shadow-[0_3px_0_#225735] -translate-y-0.5'
                      : 'bg-[#FFFDF7] text-[#3B2A1A] border-[#C9AE83] hover:bg-[#F5ECD7]'
                  }`}
                >
                  {cnt} {cnt === 5 ? 'игроков' : 'игрока'}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {Array.from({ length: playerCount }).map((_, idx) => (
              <label key={idx} className="block">
                <span className="text-xs font-semibold text-[#6E553B] block mb-1">
                  Игрок {idx + 1}
                </span>
                <input
                  type="text"
                  value={names[idx]}
                  maxLength={18}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNames((prev) => {
                      const next = [...prev];
                      next[idx] = val;
                      return next;
                    });
                  }}
                  placeholder={`Игрок ${idx + 1}`}
                  className="w-full rounded-xl border-2 border-[#C9AE83] bg-[#FFFDF8] px-3 py-2.5 text-sm font-bold text-[#3B2A1A] focus:outline-none focus:border-[#8C5A32] min-h-[44px]"
                />
              </label>
            ))}
          </div>
        </section>

        {/* Balance Table */}
        <section className="leather-panel rounded-3xl p-5 text-[#FFF8EA] lg:col-span-5">
          <div className="leather-trim-stitch rounded-2xl p-4 h-full flex flex-col justify-between">
            <div>
              <h2 className="font-display text-lg font-extrabold mb-1">
                Баланс на {playerCount} {playerCount === 5 ? 'игроков' : 'игрока'}
              </h2>
              <p className="text-xs text-[#F3DCB4] mb-3">
                Подстраивается автоматически при смене числа участников.
              </p>
              <dl className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-3 border-b border-[#FFF8EA]/15 pb-1.5">
                  <dt className="text-[#F3DCB4]">Шкала Беды</dt>
                  <dd className="font-extrabold tabular-nums text-right">
                    до {balance.troubleMax} · старт на {balance.troubleStart}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-[#FFF8EA]/15 pb-1.5">
                  <dt className="text-[#F3DCB4]">Саквояж на старте</dt>
                  <dd className="font-extrabold tabular-nums text-right">
                    {balance.startMedicines} {balance.startMedicines === 1 ? 'лекарство' : 'лекарства'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-[#FFF8EA]/15 pb-1.5">
                  <dt className="text-[#F3DCB4]">Норма на Пристани</dt>
                  <dd className="font-extrabold tabular-nums text-right">
                    {balance.pierPatientsRequired} зверя + {balance.pierMedicinesRequired}{' '}
                    {balance.pierMedicinesRequired === 1 ? 'лекарство' : 'лекарства'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-[#FFF8EA]/15 pb-1.5">
                  <dt className="text-[#F3DCB4]">Пациентов в Африке</dt>
                  <dd className="font-extrabold tabular-nums text-right">
                    {balance.africaPatientsCount} обезьянки (+ Львёнок)
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#F3DCB4]">Жетоны Совещания</dt>
                  <dd className="font-extrabold tabular-nums text-right">
                    {balance.councilTokensStart} {balance.councilTokensStart <= 4 ? 'жетона' : 'жетонов'}
                  </dd>
                </div>
              </dl>
              <p className="mt-2.5 text-[11px] text-[#F3DCB4]/90">
                Погода «Радуга» при старте подарит ещё +1 лекарство в Саквояж! По умолчанию 1 карта Погоды действует всю партию.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Animated Role Draw */}
      <section className="stitched-card rounded-3xl p-5 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#3B2A1A]">
              2. Жеребьёвка героев
            </h2>
            <p className="text-xs sm:text-sm text-[#6E553B]">
              Нажмите «Раздать роли случайно!» или поменяйте героя вручную кнопкой «Поменять».
            </p>
          </div>
          <button
            type="button"
            onClick={handleRandomDraw}
            disabled={isShuffling}
            className="btn-secondary-craft rounded-xl px-4 py-2.5 text-sm font-extrabold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer min-h-[44px]"
          >
            <Shuffle className={`w-4 h-4 ${isShuffling ? 'animate-spin' : ''}`} />
            {isShuffling ? 'Тасуем колоду...' : 'Раздать роли случайно!'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: playerCount }).map((_, idx) => {
            const hero = HERO_MAP[assignedHeroes[idx]];
            const faceUp = idx < revealedCount && !isShuffling;
            return (
              <div
                key={idx}
                className={`perspective-1000 ${isShuffling ? 'animate-shuffle' : ''}`}
              >
                <div
                  className={`relative rounded-2xl border-2 transition-transform duration-500 transform-style-3d min-h-[172px] ${
                    faceUp ? '' : 'rotate-y-180'
                  }`}
                  style={{
                    borderColor: hero.color,
                    backgroundColor: '#FFFDF8',
                  }}
                >
                  {/* Front */}
                  <div className="backface-hidden p-4 flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-11 h-11 rounded-full flex items-center justify-center text-2xl shrink-0 border-2"
                            style={{ backgroundColor: hero.accent, borderColor: hero.color }}
                            aria-hidden="true"
                          >
                            {hero.emoji}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#6E553B] truncate">
                              {names[idx]?.trim() || `Игрок ${idx + 1}`}
                            </p>
                            <h3 className="font-display text-base font-extrabold text-[#3B2A1A] leading-tight truncate">
                              {hero.name}
                            </h3>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSwappingIndex(swappingIndex === idx ? null : idx)}
                          className="text-xs font-bold text-[#8C5A32] hover:text-[#3B2A1A] underline underline-offset-2 whitespace-nowrap cursor-pointer shrink-0 py-1 px-1"
                        >
                          <RefreshCw className="w-3.5 h-3.5 inline mr-1" />
                          Поменять
                        </button>
                      </div>
                      <div className="mt-2.5 space-y-1 text-[11px] text-[#543D28] leading-snug">
                        <p>
                          <strong className="text-[#2F7A49]">Постоянно ({hero.passiveTitle}):</strong>{' '}
                          {hero.passiveDesc}
                        </p>
                        <p>
                          <strong className="text-[#8C5A32]">Суперсила ({hero.superTitle}):</strong>{' '}
                          {hero.superDesc}
                        </p>
                      </div>
                    </div>

                    {swappingIndex === idx && (
                      <div className="mt-3 pt-2.5 border-t border-dashed border-[#C9AE83] grid grid-cols-3 gap-1.5">
                        {HEROES.map((candidate) => (
                          <button
                            key={candidate.id}
                            type="button"
                            onClick={() => handleManualPickHero(idx, candidate.id)}
                            className={`rounded-lg px-1.5 py-1.5 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer border ${
                              candidate.id === hero.id
                                ? 'bg-[#3C8D5B] text-white border-[#225735]'
                                : 'bg-[#F5ECD7] text-[#3B2A1A] border-[#C9AE83] hover:bg-[#EADBC0]'
                            }`}
                          >
                            <span aria-hidden="true">{candidate.emoji}</span>
                            <span className="truncate">{candidate.shortName}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Back during shuffle */}
                  <div
                    className="backface-hidden rotate-y-180 absolute inset-0 rounded-2xl flex flex-col items-center justify-center p-4 text-[#FFF8EA]"
                    style={{
                      background: 'linear-gradient(135deg, #8C5A32 0%, #5A371C 100%)',
                    }}
                  >
                    <Sparkles className="w-7 h-7 text-[#F4CE6A] mb-1.5" />
                    <span className="font-display font-bold text-sm">Открываем роль...</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weather Mode Optional Toggle */}
      <section className="stitched-card rounded-3xl p-4 sm:p-5 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-extrabold text-[#3B2A1A]">
            Продвинутый режим: менять Погоду каждый круг
          </h2>
          <p className="text-xs text-[#6E553B] mt-0.5">
            {rotateWeatherEveryRound
              ? 'Включено: в начале каждого нового круга открывается новая карта Погоды.'
              : 'Выключено (стандарт): 1 случайная карта Погоды действует всю игру.'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={rotateWeatherEveryRound}
          onClick={() => {
            playCardFlip();
            setRotateWeatherEveryRound((v) => !v);
          }}
          className={`rounded-xl px-4 py-2.5 text-xs font-extrabold cursor-pointer border-2 transition min-h-[44px] whitespace-nowrap shrink-0 ${
            rotateWeatherEveryRound
              ? 'bg-[#3C8D5B] text-[#FFF8EA] border-[#225735] shadow-[0_2px_0_#225735]'
              : 'bg-[#FFFDF8] text-[#3B2A1A] border-[#C9AE83] hover:bg-[#F5ECD7]'
          }`}
        >
          {rotateWeatherEveryRound ? 'Менять каждый круг: ВКЛ' : 'Стандарт (1 Погода): ВЫКЛ'}
        </button>
      </section>

      {/* Primary Launch Action */}
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          data-start="true"
          onClick={handleLaunch}
          disabled={isShuffling || isDealing}
          className="btn-primary-craft rounded-2xl px-8 py-4 text-base sm:text-lg font-extrabold flex items-center gap-3 cursor-pointer min-h-[54px] w-full sm:w-auto justify-center"
        >
          <span>{isDealing ? 'Открываем чемоданчик...' : 'Открыть чемоданчик и начать!'}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
        <p className="text-xs text-[#6E553B] text-center">
          При старте автоматически вытянутся Погода, Пациенты и секретный Тайник Бармалея.
        </p>
      </div>
    </div>
  );
}
