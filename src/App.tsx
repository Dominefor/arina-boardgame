import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Gamepad2,
  Music,
  RotateCcw,
  ScrollText,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BoardView } from './components/BoardView';
import { SuitcaseEmblem } from './components/CraftIcons';
import {
  CheckpointChecklistModal,
  ClueDiscoveryModal,
  HeroSuperpowerModal,
  StartCeremonyModal,
  TurnTransitionToast,
  TyanitolkayGiftModal,
} from './components/GameCeremonyModals';
import {
  BridgeMinigameModal,
  BumbaScoutModal,
  CheatSheetModal,
  FinalBlitzModal,
  KeyMinigameModal,
  MischiefModal,
  NotebookModal,
  OutcomeModal,
  StormModal,
} from './components/MinigameModals';
import { ReferenceView, RulesView } from './components/ReferenceAndRules';
import { SetupScreen } from './components/SetupScreen';
import { TaskCardModal } from './components/TaskCardModal';
import { DEFAULT_HERO_ORDER, HERO_MAP, HIDEOUTS, MEDICINES } from './game/data';
import { getCheckpointChecklist } from './game/navigator';
import {
  addMedicineToSatchel,
  advanceRoundWeather,
  canCarryAllOnWater,
  canSailOffPierTogether,
  clampTrouble,
  consumeMedicinesForPatient,
  createInitialGameState,
  drawNextMischief,
  drawNextTask,
  getMischiefById,
  getMischiefShieldHero,
  getTaskRewardQuota,
  getYellowCellClueSource,
  hasCrocodileProtection,
  hasHeroInTeam,
  isBlueBonusAvailable,
  isGoodWeather,
  maybeUnlockTyanitolkay,
  removeMedicineFromSatchel,
} from './game/rules';
import {
  isSoundEnabled,
  playBarmaleyLaugh,
  playButtonStep,
  playCardFlip,
  playClothespinSnap,
  playHealChord,
  playOopsTone,
  playVictoryFanfare,
  setSoundEnabled,
} from './game/sound';
import {
  appendPlaytestEntry,
  clearPlaytestLog,
  clearSeenTaskIds,
  loadPlaytestLog,
  loadSeenTaskIds,
  markTaskIdSeen,
} from './game/storage';
import {
  STORAGE_DRAFT_SETUP_KEY,
  STORAGE_GAME_KEY,
  STORAGE_STATS_KEY,
  type ActiveTaskState,
  type AppScreen,
  type GameState,
  type GameStats,
  type HeroId,
  type HideoutId,
  type MedicineId,
  type MischiefDef,
  type PatientDef,
  type PlaytestEntry,
} from './game/types';
import { isMusicEnabled, musicEngine } from './utils/music';

function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_GAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !Array.isArray(parsed.players) || parsed.players.length < 2) return null;
    return parsed;
  } catch {
    return null;
  }
}

function loadStats(): GameStats {
  try {
    const raw = localStorage.getItem(STORAGE_STATS_KEY);
    if (!raw) return { wins: 0, losses: 0, totalGames: 0, bestTroubleRemaining: null };
    return JSON.parse(raw) as GameStats;
  } catch {
    return { wins: 0, losses: 0, totalGames: 0, bestTroubleRemaining: null };
  }
}

function loadDraft(): {
  count: number;
  names: string[];
  heroes: HeroId[];
  rotateWeatherEveryRound?: boolean;
} | null {
  try {
    const raw = localStorage.getItem(STORAGE_DRAFT_SETUP_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function appendLog(state: GameState, msg: string): { lastEventLog: string; eventLog: string[] } {
  return {
    lastEventLog: msg,
    eventLog: [msg, ...state.eventLog].slice(0, 30),
  };
}

function appendMultipleLogs(
  state: GameState,
  messages: string[]
): { lastEventLog: string; eventLog: string[] } {
  const reversed = [...messages].reverse();
  const nextLog = [...reversed, ...state.eventLog].slice(0, 30);
  return {
    lastEventLog: messages[messages.length - 1] ?? state.lastEventLog,
    eventLog: nextLog,
  };
}

function getCellColorForId(cellId: number): ActiveTaskState['cellColor'] {
  if ([1, 2, 12, 13, 15].includes(cellId)) return 'green';
  if ([5, 7, 14].includes(cellId)) return 'blue';
  if ([3, 8, 9].includes(cellId)) return 'yellow';
  return 'red';
}

export default function App() {
  const initialDraft = useMemo(() => loadDraft(), []);
  const [savedGame, setSavedGame] = useState<GameState | null>(() => loadSavedGame());
  const [seenTaskIds, setSeenTaskIds] = useState<number[]>(() => loadSeenTaskIds());
  const [playtestLog, setPlaytestLog] = useState<PlaytestEntry[]>(() => loadPlaytestLog());

  const [gameState, setGameState] = useState<GameState | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return createInitialGameState(
        ['Аня', 'Боря', 'Даша'],
        ['aybolit', 'karudo', 'crocodile'],
        Math.random,
        loadSeenTaskIds()
      );
    }
    return null;
  });
  const [screen, setScreen] = useState<AppScreen>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'play';
    return 'setup';
  });
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [musicOn, setMusicOn] = useState<boolean>(() => isMusicEnabled());
  const [stats, setStats] = useState<GameStats>(() => loadStats());

  // UI modal states
  const [stepMode, setStepMode] = useState(false);
  const [activeTask, setActiveTask] = useState<ActiveTaskState | null>(null);
  const [activeMischief, setActiveMischief] = useState<{
    card: MischiefDef;
    shieldHeroName: string | null;
  } | null>(null);
  const [showNotebook, setShowNotebook] = useState(false);
  const [showCheatSheet, setShowCheatSheet] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showKeyMinigame, setShowKeyMinigame] = useState(false);
  const [showBridgeMinigame, setShowBridgeMinigame] = useState(false);
  const [showStormModal, setShowStormModal] = useState(false);
  const [showBumbaScout, setShowBumbaScout] = useState(false);
  const [showHeroSuperModal, setShowHeroSuperModal] = useState(false);
  const [showFinalBlitz, setShowFinalBlitz] = useState(false);
  const [showStartCeremony, setShowStartCeremony] = useState(false);
  const [cluePopup, setCluePopup] = useState<{
    hideoutId: HideoutId;
    remainingSuspects: number;
    sourceLabel?: string;
  } | null>(null);
  const [showTyanitolkayGift, setShowTyanitolkayGift] = useState(false);
  const [turnToast, setTurnToast] = useState<{ playerName: string; heroId: HeroId } | null>(null);
  const [checkpointCell, setCheckpointCell] = useState<4 | 10 | 11 | 16 | null>(null);
  const [showNewGameConfirm, setShowNewGameConfirm] = useState(false);

  // Sync adaptive music mood with Trouble Meter
  useEffect(() => {
    const trouble = gameState?.trouble ?? 0;
    musicEngine.setMood(trouble >= 7 ? 'tense' : 'calm');
  }, [gameState?.trouble]);

  // Unlock background music safely on first user gesture (for iPhone Safari autoplay policy)
  useEffect(() => {
    if (!musicOn) return;
    const unlock = () => {
      musicEngine.startFromGesture();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [musicOn]);

  // Mirror state to document.body.dataset.state
  useEffect(() => {
    if (!gameState || screen === 'setup') {
      document.body.dataset.state = 'title';
    } else if (gameState.phase === 'victory' || gameState.phase === 'defeat') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [gameState, screen]);

  // Persist game state to localStorage automatically
  useEffect(() => {
    if (!gameState) return;
    try {
      localStorage.setItem(STORAGE_GAME_KEY, JSON.stringify(gameState));
      setSavedGame(gameState);
    } catch {
      // ignore quota errors
    }
  }, [gameState]);

  // Persist stats
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STATS_KEY, JSON.stringify(stats));
    } catch {
      // ignore
    }
  }, [stats]);

  const navigateScreen = useCallback((next: AppScreen) => {
    setScreen(next);
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.requestAnimationFrame(() => {
      window.scrollTo(0, 0);
    });
  }, []);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playButtonStep();
  };

  const handleToggleMusic = () => {
    const next = !musicOn;
    setMusicOn(next);
    musicEngine.setEnabled(next);
  };

  const handleDraftChange = useCallback(
    (
      count: number,
      names: string[],
      heroes: HeroId[],
      rotateWeatherEveryRound: boolean
    ) => {
      try {
        localStorage.setItem(
          STORAGE_DRAFT_SETUP_KEY,
          JSON.stringify({ count, names, heroes, rotateWeatherEveryRound })
        );
      } catch {
        // ignore
      }
    },
    []
  );

  const recordOutcomeStats = useCallback((victory: boolean, state: GameState, finalTrouble: number) => {
    if (state.statsRecorded) return;
    setStats((prev) => {
      const rem = state.balance.troubleMax - finalTrouble;
      return {
        wins: prev.wins + (victory ? 1 : 0),
        losses: prev.losses + (victory ? 0 : 1),
        totalGames: prev.totalGames + 1,
        bestTroubleRemaining:
          victory && (prev.bestTroubleRemaining === null || rem > prev.bestTroubleRemaining)
            ? rem
            : prev.bestTroubleRemaining,
      };
    });
    const entry: PlaytestEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dateIso: new Date().toISOString(),
      playerCount: state.playerCount,
      weatherName: state.weather.name,
      heroes: state.players.map((p) => p.heroId),
      outcome: victory ? 'victory' : 'defeat',
      finalTrouble,
      troubleMax: state.balance.troubleMax,
      turns: state.turnNumber,
      wrongTaskAnswers: state.wrongTaskAnswersTotal,
    };
    setPlaytestLog(appendPlaytestEntry(entry));
  }, []);

  const applyTroubleDelta = useCallback(
    (state: GameState, delta: number, reason: string): GameState => {
      const nextTrouble = clampTrouble(state.trouble + delta, state.balance.troubleMax);
      if (delta !== 0) playClothespinSnap(delta > 0);
      const isDefeat = nextTrouble >= state.balance.troubleMax && !state.sandboxMode;
      const nextState: GameState = {
        ...state,
        trouble: nextTrouble,
        phase: isDefeat ? 'defeat' : state.phase,
        ...appendLog(
          state,
          `${reason} (Беда: ${state.trouble} → ${nextTrouble} из ${state.balance.troubleMax})`
        ),
      };
      if (isDefeat && !state.statsRecorded) {
        playBarmaleyLaugh();
        recordOutcomeStats(false, state, nextTrouble);
        nextState.statsRecorded = true;
      }
      return nextState;
    },
    [recordOutcomeStats]
  );

  const checkTyanitolkayGift = useCallback((before: GameState, after: GameState) => {
    if (!before.hasTyanitolkay && after.hasTyanitolkay) {
      playVictoryFanfare();
      setShowTyanitolkayGift(true);
    }
  }, []);

  const handleStartNewGame = (
    names: string[],
    heroes: HeroId[],
    rotateWeatherEveryRound: boolean = false
  ) => {
    const fresh = createInitialGameState(
      names,
      heroes,
      Math.random,
      seenTaskIds,
      undefined,
      rotateWeatherEveryRound
    );
    setGameState(fresh);
    setSavedGame(fresh);
    setStepMode(false);
    setActiveTask(null);
    setActiveMischief(null);
    setCheckpointCell(null);
    setTurnToast(null);
    setShowHeroSuperModal(false);
    setShowBumbaScout(false);
    setCluePopup(null);
    setShowTyanitolkayGift(false);
    setShowNewGameConfirm(false);
    setShowStartCeremony(true);
    if (musicOn) musicEngine.startFromGesture();
    navigateScreen('play');
  };

  const handleContinueSaved = () => {
    if (!savedGame) return;
    setGameState(savedGame);
    setStepMode(false);
    if (musicOn) musicEngine.startFromGesture();
    navigateScreen('play');
  };

  const handleOpenNewGameSetup = () => {
    setStepMode(false);
    setActiveTask(null);
    setActiveMischief(null);
    setShowHeroSuperModal(false);
    setShowNewGameConfirm(false);
    navigateScreen('setup');
  };

  const handleRequestNewGameSetup = () => {
    if (gameState && gameState.phase === 'playing') {
      setShowNewGameConfirm(true);
    } else {
      handleOpenNewGameSetup();
    }
  };

  const handleResetGame = () => {
    try {
      localStorage.removeItem(STORAGE_GAME_KEY);
    } catch {
      // ignore
    }
    setGameState(null);
    setSavedGame(null);
    setStepMode(false);
    setActiveTask(null);
    setActiveMischief(null);
    navigateScreen('setup');
  };

  // Movement on 16-button diorama
  const handleMoveToCell = (targetCellId: number, buddyPlayerId?: number | null) => {
    if (!gameState || gameState.actionsLeft <= 0) return;
    const active = gameState.players[gameState.activePlayerIndex];
    const from = active.position;
    const carryAllWater = canCarryAllOnWater(active.heroId, from, targetCellId);

    playButtonStep();

    const movedNames: string[] = [];
    const nextPlayers = gameState.players.map((p) => {
      if (p.id === active.id) {
        movedNames.push(p.name);
        return { ...p, position: targetCellId };
      }
      if (carryAllWater && p.position === from) {
        movedNames.push(p.name);
        return { ...p, position: targetCellId };
      }
      if (buddyPlayerId && p.id === buddyPlayerId && p.position === from) {
        movedNames.push(p.name);
        return { ...p, position: targetCellId };
      }
      return p;
    });

    let updated: GameState = {
      ...gameState,
      players: nextPlayers,
      actionsLeft: Math.max(0, gameState.actionsLeft - 1),
      ...appendLog(
        gameState,
        `${movedNames.join(', ')} → клетка ${targetCellId}${carryAllWater && movedNames.length > 1 ? ' (на спине Крокодила!)' : ''}.`
      ),
    };

    updated = maybeUnlockTyanitolkay(updated);
    checkTyanitolkayGift(gameState, updated);
    setGameState(updated);
    setStepMode(false);

    if (targetCellId === 6 && !hasCrocodileProtection(updated, 6) && !updated.sandboxMode) {
      setShowStormModal(true);
    } else if (targetCellId === 10 && !updated.keyStolen) {
      setShowKeyMinigame(true);
    } else if (targetCellId === 11 && !updated.bridgeCrossed) {
      setShowBridgeMinigame(true);
    }
  };

  // Sail off Pier (Cell 4 -> Cell 5) with everyone together
  const handleSailOffPierTogether = () => {
    if (!gameState || !canSailOffPierTogether(gameState)) return;
    playButtonStep();
    playHealChord();
    const nextPlayers = gameState.players.map((p) => ({ ...p, position: 5 }));
    let updated: GameState = {
      ...gameState,
      players: nextPlayers,
      actionsLeft: gameState.actionsLeft > 0 ? gameState.actionsLeft - 1 : 0,
      ...appendLog(gameState, 'Вся команда отплыла от Пристани вместе на клетку 5!'),
    };
    updated = maybeUnlockTyanitolkay(updated);
    checkTyanitolkayGift(gameState, updated);
    setGameState(updated);
    setStepMode(false);
  };

  // Draw Task Card
  const handleDrawTask = () => {
    if (!gameState || gameState.actionsLeft <= 0) return;
    playCardFlip();
    const active = gameState.players[gameState.activePlayerIndex];
    const { card, deckIds, discardIds } = drawNextTask(gameState);
    const cellColor = getCellColorForId(active.position);
    setSeenTaskIds(markTaskIdSeen(card.id));

    const scene =
      card.pantomimeScenes && card.pantomimeScenes.length > 0
        ? card.pantomimeScenes[Math.floor(Math.random() * card.pantomimeScenes.length)]
        : undefined;

    setGameState({
      ...gameState,
      actionsLeft: Math.max(0, gameState.actionsLeft - 1),
      taskDeckIds: deckIds,
      taskDiscardIds: discardIds,
    });

    setActiveTask({
      card,
      cellId: active.position,
      cellColor,
      troubleSnapshot: gameState.trouble,
      playerCountSnapshot: gameState.playerCount,
      pantomimeScene: scene,
      answered: false,
      passed: null,
      rewardQuota: getTaskRewardQuota(gameState, active.position),
      rewardClaimedCount: 0,
      rewardClaimed: false,
    });
    setStepMode(false);
  };

  const handleCouncilSwapCard = () => {
    if (!gameState || !activeTask || gameState.councilTokens <= 0) return;
    playCardFlip();
    const { card, deckIds, discardIds } = drawNextTask(gameState);
    setSeenTaskIds(markTaskIdSeen(card.id));
    const scene =
      card.pantomimeScenes && card.pantomimeScenes.length > 0
        ? card.pantomimeScenes[Math.floor(Math.random() * card.pantomimeScenes.length)]
        : undefined;

    setGameState({
      ...gameState,
      councilTokens: gameState.councilTokens - 1,
      taskDeckIds: deckIds,
      taskDiscardIds: discardIds,
      ...appendLog(gameState, 'Потрачен Жетон Совещания — вытянута новая карточка Задания!'),
    });

    setActiveTask({
      ...activeTask,
      card,
      pantomimeScene: scene,
      answered: false,
      passed: null,
      rewardClaimedCount: 0,
      rewardClaimed: false,
      aybolitRetryUsed: false,
      aybolitRetryHint: undefined,
    });
  };

  const handleTaskAnswerResult = (passed: boolean) => {
    if (!gameState || !activeTask) return;
    if (!passed) {
      setGameState({
        ...gameState,
        wrongTaskAnswersTotal: gameState.wrongTaskAnswersTotal + 1,
      });
      setActiveTask({ ...activeTask, answered: true, passed: false });
      return;
    }

    if (isBlueBonusAvailable(gameState, activeTask.cellId)) {
      const nextTokens = Math.min(4, gameState.councilTokens + 1);
      setGameState({
        ...gameState,
        councilTokens: nextTokens,
        blueBonusCollectedCells: [...gameState.blueBonusCollectedCells, activeTask.cellId],
        ...appendLog(
          gameState,
          `Синяя клетка ${activeTask.cellId} ⭐ принесла команде +1 Жетон Совещания (${nextTokens} из 4)!`
        ),
      });
    }
    setActiveTask({ ...activeTask, answered: true, passed: true });
  };

  const handleClaimMedicine = (med: MedicineId, replaceSlotIndex?: number) => {
    if (
      !gameState ||
      !activeTask ||
      activeTask.rewardClaimed ||
      activeTask.rewardClaimedCount >= activeTask.rewardQuota
    ) {
      return;
    }
    playHealChord();

    const hadFullReplace =
      replaceSlotIndex !== undefined &&
      replaceSlotIndex >= 0 &&
      replaceSlotIndex < gameState.satchel.length;
    if (!hadFullReplace && gameState.satchel.length >= 4) return;

    const oldMed = hadFullReplace ? gameState.satchel[replaceSlotIndex!] : null;
    const nextSatchel = addMedicineToSatchel(gameState.satchel, med, replaceSlotIndex);
    const logText =
      hadFullReplace && oldMed
        ? `В Саквояже заменили ${MEDICINES[oldMed].emoji} ${MEDICINES[oldMed].name} на ${MEDICINES[med].emoji} ${MEDICINES[med].name}.`
        : `Вы положили: ${MEDICINES[med].emoji} ${MEDICINES[med].name}. Теперь в Саквояже: ${nextSatchel.length} из 4.`;

    const nextCount = activeTask.rewardClaimedCount + 1;
    const finishedRewards = nextCount >= activeTask.rewardQuota;

    setGameState({
      ...gameState,
      satchel: nextSatchel,
      gardenFirstHarvestDone:
        activeTask.cellId === 2 ? true : gameState.gardenFirstHarvestDone,
      ...appendLog(gameState, logText),
    });

    setActiveTask({
      ...activeTask,
      rewardClaimedCount: nextCount,
      rewardClaimed: finishedRewards,
    });
  };

  const handleDiscardMed = (slotIndex: number) => {
    if (!gameState || slotIndex < 0 || slotIndex >= gameState.satchel.length) return;
    const removed = gameState.satchel[slotIndex];
    playClothespinSnap(false);
    setGameState({
      ...gameState,
      satchel: removeMedicineFromSatchel(gameState.satchel, slotIndex),
      ...appendLog(gameState, `Из Саквояжа сброшено: ${MEDICINES[removed].emoji} ${MEDICINES[removed].name}.`),
    });
  };

  const applyHealPatient = (
    patient: PatientDef,
    useMiracleRecipe: boolean,
    wildcardMed?: MedicineId
  ) => {
    if (!gameState) return;
    playHealChord();
    const active = gameState.players[gameState.activePlayerIndex];
    const nextSatchel = consumeMedicinesForPatient(
      gameState.satchel,
      patient.needs,
      wildcardMed,
      useMiracleRecipe
    );

    let nextState: GameState = {
      ...gameState,
      satchel: nextSatchel,
      healedPatientIds: [...gameState.healedPatientIds, patient.id],
      players: gameState.players.map((p) =>
        p.id === active.id && useMiracleRecipe ? { ...p, superUsed: true } : p
      ),
      ...appendLog(
        gameState,
        `${patient.emoji} ${patient.name} вылечен!${useMiracleRecipe ? ' (Чудо-рецепт Айболита)' : ''}${patient.isWildcard ? ' (Бонус: Беда −2)' : ''}`
      ),
    };

    if (patient.isWildcard) {
      nextState = applyTroubleDelta(nextState, -2, 'Львёнок здоров!');
    }
    nextState = maybeUnlockTyanitolkay(nextState);
    checkTyanitolkayGift(gameState, nextState);
    setGameState(nextState);
  };

  const handleClaimClue = () => {
    if (
      !gameState ||
      !activeTask ||
      activeTask.rewardClaimed ||
      activeTask.rewardClaimedCount >= activeTask.rewardQuota ||
      gameState.keyStolen ||
      gameState.keySolved ||
      gameState.clueDeck.length === 0
    ) {
      return;
    }
    playCardFlip();
    const [revealed, ...rest] = gameState.clueDeck;
    const hDef = HIDEOUTS.find((h) => h.id === revealed);
    const nextRevealed = [...gameState.revealedClues, revealed];
    const nextCount = activeTask.rewardClaimedCount + 1;
    setGameState({
      ...gameState,
      clueDeck: rest,
      revealedClues: nextRevealed,
      ...appendLog(
        gameState,
        `Подсказка Поиска ключа: «${hDef?.name ?? revealed}» — там ключа точно НЕТ!`
      ),
    });
    setActiveTask({
      ...activeTask,
      rewardClaimedCount: nextCount,
      rewardClaimed: nextCount >= activeTask.rewardQuota,
    });
    setCluePopup({
      hideoutId: revealed,
      remainingSuspects: Math.max(1, HIDEOUTS.length - nextRevealed.length),
      sourceLabel: getYellowCellClueSource(activeTask.cellId),
    });
  };

  const handleClaimCell3Heal = () => {
    if (
      !gameState ||
      !activeTask ||
      activeTask.rewardClaimed ||
      activeTask.rewardClaimedCount >= activeTask.rewardQuota ||
      gameState.cell3HealUsed
    ) {
      return;
    }
    const nextCount = activeTask.rewardClaimedCount + 1;
    const next = applyTroubleDelta(
      { ...gameState, cell3HealUsed: true },
      -1,
      'Ваня и Таня помогли на тропинке!'
    );
    setGameState(next);
    setActiveTask({
      ...activeTask,
      rewardClaimedCount: nextCount,
      rewardClaimed: nextCount >= activeTask.rewardQuota,
    });
  };

  // Draw Mischief helper (shared by standard End Turn & after Bumba automatic scout)
  const openNextMischiefFromState = (sourceState: GameState) => {
    playCardFlip();
    const { card, deckIds, discardIds, reshuffled } = drawNextMischief(sourceState);
    const shieldHeroName = getMischiefShieldHero(sourceState, card);
    const nextLogs = reshuffled
      ? appendLog(sourceState, 'Колода Козней закончилась — сброс перемешан!')
      : {};
    setGameState({
      ...sourceState,
      mischiefDeckIds: deckIds,
      mischiefDiscardIds: discardIds,
      lastMischief: card,
      ...nextLogs,
    });
    setActiveMischief({ card, shieldHeroName });
  };

  // End Turn -> if Bumba, scout 2 cards first; otherwise draw Mischief immediately
  const handleEndTurn = () => {
    if (!gameState) return;
    const active = gameState.players[gameState.activePlayerIndex];
    if (active.heroId === 'bumba') {
      let current = gameState;
      if (current.mischiefDeckIds.length < 2) {
        // Ensure top 2 are available by merging discard if needed via drawNextMischief rules
        const allIds = Array.from({ length: 16 }, (_, i) => i + 1);
        const existing = new Set(current.mischiefDeckIds);
        const restShuffled = allIds.filter((id) => !existing.has(id));
        restShuffled.sort(() => Math.random() - 0.5);
        current = {
          ...current,
          mischiefDeckIds: [...current.mischiefDeckIds, ...restShuffled],
          mischiefDiscardIds: [],
          ...appendLog(current, 'Колода Козней закончилась — сброс перемешан!'),
        };
        setGameState(current);
      }
      playCardFlip();
      setShowBumbaScout(true);
      return;
    }
    openNextMischiefFromState(gameState);
  };

  const bumbaTopTwo = useMemo(() => {
    if (!gameState) return [];
    return gameState.mischiefDeckIds.slice(0, 2).map((id) => getMischiefById(id));
  }, [gameState]);

  const handleBumbaPickOrder = (putFirstOnTop: boolean) => {
    if (!gameState) return;
    const [first, second, ...rest] = gameState.mischiefDeckIds;
    const nextDeck = putFirstOnTop ? [first, ...rest, second] : [second, ...rest, first];
    const active = gameState.players[gameState.activePlayerIndex];
    const updated: GameState = {
      ...gameState,
      mischiefDeckIds: nextDeck.filter((x) => x !== undefined),
      players: gameState.players.map((p) =>
        p.id === active.id ? { ...p, bumbaScoutedTurn: gameState.turnNumber } : p
      ),
      ...appendLog(gameState, 'Сова Бумба выбрала верхнюю карту КОЗНИ!'),
    };
    setShowBumbaScout(false);
    openNextMischiefFromState(updated);
  };

  const advanceTurnAfterMischief = (baseState: GameState) => {
    let nextTurnPlayer: { playerName: string; heroId: HeroId } | null = null;
    let nextState = baseState;
    if (nextState.phase === 'playing') {
      const nextIdx = (nextState.activePlayerIndex + 1) % nextState.players.length;
      const np = nextState.players[nextIdx];
      nextTurnPlayer = { playerName: np.name, heroId: np.heroId };
      const weatherStep = advanceRoundWeather(
        nextState.weather,
        Boolean(nextState.rotateWeatherEveryRound),
        nextIdx === 0
      );
      nextState = {
        ...nextState,
        activePlayerIndex: nextIdx,
        turnNumber: nextState.turnNumber + 1,
        actionsLeft: 2,
        councilActiveThisTurn: false,
        weather: weatherStep.weather,
        ...(weatherStep.changed
          ? appendLog(
              nextState,
              `Новый круг! Погода сменилась на «${weatherStep.weather.name}» (${isGoodWeather(weatherStep.weather) ? 'Хорошая' : 'Тяжёлая'}).`
            )
          : {}),
      };
    }
    setGameState(nextState);
    setActiveMischief(null);
    setStepMode(false);
    if (nextTurnPlayer) setTurnToast(nextTurnPlayer);
  };

  const handleApplyMischief = (
    choice: 'default' | 'drop_med' | 'trouble_plus2' | 'reward_med' | 'reward_trouble',
    param?: number | MedicineId
  ) => {
    if (!gameState || !activeMischief) return;
    const { card, shieldHeroName } = activeMischief;
    let nextState = { ...gameState };

    if (shieldHeroName) {
      nextState = {
        ...nextState,
        ...appendLog(nextState, `${shieldHeroName} смягчил(а) кознь «${card.title}» (Беда +0).`),
      };
    } else if (choice === 'reward_med' && typeof param === 'string') {
      playHealChord();
      const nextSatchel = addMedicineToSatchel(nextState.satchel, param);
      nextState = {
        ...nextState,
        satchel: nextSatchel,
        ...appendLog(
          nextState,
          `Ласточка принесла ${MEDICINES[param].emoji} ${MEDICINES[param].name}! Теперь в Саквояже: ${nextSatchel.length} из 4.`
        ),
      };
    } else if (choice === 'reward_trouble') {
      nextState = applyTroubleDelta(nextState, -1, card.title);
    } else if (choice === 'drop_med' && typeof param === 'number') {
      const removed = nextState.satchel[param];
      const nextSatchel = removeMedicineFromSatchel(nextState.satchel, param);
      playClothespinSnap(false);
      nextState = {
        ...nextState,
        satchel: nextSatchel,
        ...appendLog(
          nextState,
          `По козни сброшено лекарство: ${MEDICINES[removed].emoji} ${MEDICINES[removed].name}.`
        ),
      };
    } else if (choice === 'trouble_plus2') {
      nextState = applyTroubleDelta(nextState, card.dropMedicineTroubleAlt ?? 2, card.title);
    } else {
      if (card.troubleDelta === 0) {
        nextState = {
          ...nextState,
          ...appendLog(nextState, `${card.title} — Беда не сдвинулась!`),
        };
      } else {
        nextState = applyTroubleDelta(nextState, card.troubleDelta, card.title);
      }
    }

    advanceTurnAfterMischief(nextState);
  };

  const handleAvvaSuperCancel = () => {
    if (!gameState || !activeMischief) return;
    const avva = gameState.players.find((p) => p.heroId === 'avva' && !p.superUsed);
    if (!avva) return;
    const nextState: GameState = {
      ...gameState,
      players: gameState.players.map((p) => (p.id === avva.id ? { ...p, superUsed: true } : p)),
      ...appendLog(
        gameState,
        `Собака Авва применила Суперсилу «Громкий лай» и отменила кознь «${activeMischief.card.title}»!`
      ),
    };
    advanceTurnAfterMischief(nextState);
  };

  const activePlayer = gameState ? gameState.players[gameState.activePlayerIndex] : null;
  const canAvvaSuperCancel = Boolean(
    gameState && gameState.players.some((p) => p.heroId === 'avva' && !p.superUsed)
  );
  const karudoPlayer = gameState?.players.find((p) => p.heroId === 'karudo');
  const hasKarudoSuper = Boolean(karudoPlayer && !karudoPlayer.superUsed);

  return (
    <div className="min-h-screen kraft-surface flex flex-col">
      {/* Compact Header with Music + Effects toggles + New Game */}
      <header className="no-print pt-safe sticky top-0 z-30 bg-[#EADBC0]/95 backdrop-blur-sm border-b-2 border-[#C9AE83]">
        <div className="max-w-[1220px] mx-auto px-3 sm:px-4 h-11 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigateScreen(gameState ? 'play' : 'setup')}
            className="flex items-center gap-1.5 min-w-0 cursor-pointer"
          >
            <SuitcaseEmblem className="w-7 h-7 shrink-0" />
            <span className="font-display font-extrabold text-sm sm:text-base text-[#3B2A1A] truncate">
              Айболит: Малакуча!
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {screen !== 'setup' && (
              <button
                type="button"
                onClick={handleRequestNewGameSetup}
                aria-label="Новая игра"
                title="Новая игра и выбор ролей"
                className="rounded-xl border border-[#B8986B] bg-[#FFF8EA] hover:bg-[#F5EBD6] px-2.5 py-1.5 text-[11px] font-extrabold text-[#3B2A1A] flex items-center gap-1 cursor-pointer min-h-[34px] whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#8C5A32]" />
                <span className="hidden sm:inline">Новая игра</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleMusic}
              aria-label={musicOn ? 'Выключить музыку' : 'Включить музыку'}
              aria-pressed={musicOn}
              className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer min-h-[34px] whitespace-nowrap transition ${
                musicOn
                  ? 'border-[#3C8D5B] bg-[#E6F4EB] text-[#173A24]'
                  : 'border-[#B8986B] bg-[#FFF8EA] text-[#7A6247]'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Музыка</span>
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={soundOn ? 'Выключить эффекты' : 'Включить эффекты'}
              aria-pressed={soundOn}
              className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer min-h-[34px] whitespace-nowrap transition ${
                soundOn
                  ? 'border-[#3C8D5B] bg-[#E6F4EB] text-[#173A24]'
                  : 'border-[#B8986B] bg-[#FFF8EA] text-[#7A6247]'
              }`}
            >
              {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">Эффекты</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {screen === 'setup' && (
          <SetupScreen
            hasSavedGame={Boolean(savedGame && savedGame.phase === 'playing')}
            savedTurn={savedGame?.turnNumber}
            onContinueSaved={handleContinueSaved}
            onStartGame={handleStartNewGame}
            onOpenRules={() => navigateScreen('rules')}
            initialCount={initialDraft?.count}
            initialNames={initialDraft?.names}
            initialHeroes={initialDraft?.heroes}
            initialRotateWeather={initialDraft?.rotateWeatherEveryRound}
            onDraftChange={handleDraftChange}
          />
        )}

        {screen === 'play' && gameState && (
          <BoardView
            state={gameState}
            stepMode={stepMode}
            onToggleStepMode={() => setStepMode((s) => !s)}
            onMoveToCell={handleMoveToCell}
            onDrawTask={handleDrawTask}
            onSailOffPierTogether={handleSailOffPierTogether}
            onEndTurn={handleEndTurn}
            onUseCouncil={() => {
              if (gameState.councilTokens <= 0 || gameState.councilActiveThisTurn) return;
              playHealChord();
              setGameState({
                ...gameState,
                councilTokens: gameState.councilTokens - 1,
                councilActiveThisTurn: true,
                ...appendLog(gameState, 'Жетон Совещания! Можно обсуждать ответ всей семьёй!'),
              });
            }}
            onOpenNotebook={() => setShowNotebook(true)}
            onOpenCheatSheet={() => setShowCheatSheet(true)}
            onOpenHistory={() => setShowHistory(true)}
            onOpenKeyMinigame={() => setShowKeyMinigame(true)}
            onOpenBridgeMinigame={() => setShowBridgeMinigame(true)}
            onOpenHeroSuperpower={() => setShowHeroSuperModal(true)}
            onOpenCheckpoint={(cellId) => setCheckpointCell(cellId)}
            onDiscardMed={handleDiscardMed}
            onDirectHeal={(patient, useMiracleRecipe, wildcardMed) =>
              applyHealPatient(patient, useMiracleRecipe, wildcardMed)
            }
            onStartFinalBlitz={() => setShowFinalBlitz(true)}
            onSandboxMoveActive={(cellId) => {
              playButtonStep();
              const nextPlayers = gameState.players.map((p, idx) =>
                idx === gameState.activePlayerIndex ? { ...p, position: cellId } : p
              );
              const after = maybeUnlockTyanitolkay({
                ...gameState,
                players: nextPlayers,
                ...appendLog(gameState, `[Песочница] Перемещено на клетку ${cellId}.`),
              });
              checkTyanitolkayGift(gameState, after);
              setGameState(after);
            }}
            onSandboxDeltaTrouble={(delta) =>
              setGameState(applyTroubleDelta(gameState, delta, '[Песочница] Шкала Беды'))
            }
            onSandboxAddMed={(med) => {
              if (gameState.satchel.length >= 4) return;
              playHealChord();
              setGameState({
                ...gameState,
                satchel: addMedicineToSatchel(gameState.satchel, med),
              });
            }}
            onSandboxUnlockAll={() => {
              playVictoryFanfare();
              setGameState({
                ...gameState,
                healedPatientIds: [
                  ...new Set([
                    ...gameState.healedPatientIds,
                    ...gameState.homePatients.map((p) => p.id),
                  ]),
                ],
                keySolved: true,
                keyStolen: true,
                bridgeCrossed: true,
                ...appendLog(gameState, '[Песочница] Все КПП открыты!'),
              });
            }}
            onSandboxToggleTyanitolkay={() => {
              const nextVal = !gameState.hasTyanitolkay;
              if (nextVal) {
                playVictoryFanfare();
                setShowTyanitolkayGift(true);
              } else {
                playHealChord();
              }
              setGameState({
                ...gameState,
                hasTyanitolkay: nextVal,
              });
            }}
            onSandboxTriggerVictory={() => {
              playVictoryFanfare();
              recordOutcomeStats(true, gameState, gameState.trouble);
              setGameState({ ...gameState, phase: 'victory', statsRecorded: true });
            }}
          />
        )}

        {screen === 'reference' && (
          <ReferenceView
            sandboxMode={Boolean(gameState?.sandboxMode)}
            hasActiveGame={Boolean(gameState)}
            playtestLog={playtestLog}
            onClearPlaytestLog={() => {
              clearPlaytestLog();
              setPlaytestLog([]);
            }}
            onToggleSandbox={() => {
              if (!gameState) return;
              setGameState({ ...gameState, sandboxMode: !gameState.sandboxMode });
            }}
          />
        )}

        {screen === 'rules' && (
          <RulesView
            stats={stats}
            seenTasksCount={seenTaskIds.length}
            onClearSeenTasks={() => {
              clearSeenTaskIds();
              setSeenTaskIds([]);
            }}
            soundEnabled={soundOn}
            onToggleSound={handleToggleSound}
            musicEnabled={musicOn}
            onToggleMusic={handleToggleMusic}
            onNewGame={handleRequestNewGameSetup}
            onResetGame={handleResetGame}
            hasActiveGame={Boolean(gameState || savedGame)}
          />
        )}
      </main>

      {/* Clean 3-tab Bottom Navigation with iPhone safe-area padding */}
      <nav
        aria-label="Основная навигация"
        className="no-print fixed bottom-0 left-0 right-0 z-30 bg-[#EADBC0]/95 backdrop-blur-md border-t-2 border-[#C9AE83] pb-nav-safe px-2.5 sm:px-3"
      >
        <div className="max-w-md mx-auto grid grid-cols-3 gap-1.5 pt-1">
          <NavButton
            active={screen === 'play' || (screen === 'setup' && !gameState && !savedGame)}
            icon={<Gamepad2 className="w-5 h-5" />}
            label="Чемодан"
            onClick={() => {
              if (!gameState && savedGame) {
                setGameState(savedGame);
                navigateScreen('play');
              } else if (gameState) {
                navigateScreen('play');
              } else {
                navigateScreen('setup');
              }
            }}
          />
          <NavButton
            active={screen === 'reference'}
            icon={<BookOpen className="w-5 h-5" />}
            label="База и Тест"
            onClick={() => navigateScreen('reference')}
          />
          <NavButton
            active={screen === 'rules'}
            icon={<ScrollText className="w-5 h-5" />}
            label="Правила"
            onClick={() => navigateScreen('rules')}
          />
        </div>
      </nav>

      {/* Active Modals (scoped to play screen so Reference/Rules tabs stay unobstructed) */}
      {screen === 'play' && gameState && activeTask && (
        <TaskCardModal
          task={activeTask}
          state={gameState}
          onAnswerResult={handleTaskAnswerResult}
          onAybolitRetry={(hint) =>
            setActiveTask({
              ...activeTask,
              aybolitRetryUsed: true,
              aybolitRetryHint: hint,
            })
          }
          onCouncilSwapCard={handleCouncilSwapCard}
          onClaimMedicine={handleClaimMedicine}
          onClaimHeal={(patient, useMiracleRecipe, wildcardMed) => {
            applyHealPatient(patient, useMiracleRecipe, wildcardMed);
            const nextCount = activeTask.rewardClaimedCount + 1;
            setActiveTask({
              ...activeTask,
              rewardClaimedCount: nextCount,
              rewardClaimed: nextCount >= activeTask.rewardQuota,
            });
          }}
          onClaimClue={handleClaimClue}
          onClaimCell3Heal={handleClaimCell3Heal}
          onClose={() => setActiveTask(null)}
        />
      )}

      {screen === 'play' && gameState && activeMischief && activePlayer && (
        <MischiefModal
          card={activeMischief.card}
          playerPosition={activePlayer.position}
          shieldHeroName={activeMischief.shieldHeroName}
          canAvvaSuperCancel={canAvvaSuperCancel}
          satchel={gameState.satchel}
          onAvvaSuperCancel={handleAvvaSuperCancel}
          onApply={handleApplyMischief}
          onClose={() => setActiveMischief(null)}
        />
      )}

      {screen === 'play' && gameState && showNotebook && (
        <NotebookModal state={gameState} onClose={() => setShowNotebook(false)} />
      )}

      {screen === 'play' && showCheatSheet && <CheatSheetModal onClose={() => setShowCheatSheet(false)} />}

      {/* Event History Modal */}
      {screen === 'play' && gameState && showHistory && (
        <div className="fixed inset-0 z-50 bg-[#2A1D12]/65 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" className="stitched-card rounded-3xl w-full max-w-md p-5 animate-card-reveal max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-extrabold text-[#3B2A1A]">
                История ходов (ход {gameState.turnNumber})
              </h2>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                aria-label="Закрыть историю"
                className="p-1.5 rounded-xl hover:bg-[#EADBC0] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul className="space-y-1.5 overflow-y-auto flex-1 pr-1">
              {gameState.eventLog.map((entry, idx) => (
                <li
                  key={idx}
                  className="text-xs text-[#3B2A1A] bg-[#F5ECD7] border border-[#DFC9A4] rounded-xl px-3 py-2"
                >
                  {entry}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {screen === 'play' && gameState && showBumbaScout && activePlayer && (
        <BumbaScoutModal
          topTwo={bumbaTopTwo}
          playerPosition={activePlayer.position}
          onPickOrder={handleBumbaPickOrder}
        />
      )}

      {screen === 'play' && gameState && showHeroSuperModal && activePlayer && !activePlayer.superUsed && (
        <HeroSuperpowerModal
          state={gameState}
          heroId={activePlayer.heroId}
          onBumbaChoice={(choice, med, replaceSlot) => {
            playHealChord();
            const nextTokens = Math.min(4, gameState.councilTokens + 1);
            let updated: GameState = {
              ...gameState,
              councilTokens: nextTokens,
              players: gameState.players.map((p) =>
                p.id === activePlayer.id ? { ...p, superUsed: true } : p
              ),
            };
            if (choice === 'trouble') {
              updated = applyTroubleDelta(
                updated,
                -1,
                'Сова Бумба («Вещая мудрость»): +1 Жетон Совещания и Беда −1'
              );
            } else if (!updated.keyStolen && updated.clueDeck.length > 0) {
              const [revealed, ...rest] = updated.clueDeck;
              const hDef = HIDEOUTS.find((h) => h.id === revealed);
              const nextRevealed = [...updated.revealedClues, revealed];
              updated = {
                ...updated,
                clueDeck: rest,
                revealedClues: nextRevealed,
                ...appendLog(
                  updated,
                  `Сова Бумба («Вещая мудрость»): +1 Совещание и Подсказка «${hDef?.name ?? revealed}»!`
                ),
              };
              setCluePopup({
                hideoutId: revealed,
                remainingSuspects: Math.max(1, HIDEOUTS.length - nextRevealed.length),
                sourceLabel: 'Сова Бумба',
              });
            } else if (med) {
              const nextSatchel = addMedicineToSatchel(updated.satchel, med, replaceSlot);
              updated = {
                ...updated,
                satchel: nextSatchel,
                ...appendLog(
                  updated,
                  `Сова Бумба («Вещая мудрость»): +1 Совещание и ${MEDICINES[med].emoji} ${MEDICINES[med].name} (${nextSatchel.length} из 4)!`
                ),
              };
            }
            setGameState(updated);
            setShowHeroSuperModal(false);
          }}
          onChichiBuildBridge={() => {
            playVictoryFanfare();
            setGameState({
              ...gameState,
              bridgeCrossed: true,
              players: gameState.players.map((p) =>
                p.id === activePlayer.id ? { ...p, superUsed: true } : p
              ),
              ...appendLog(
                gameState,
                'Обезьянка Чичи («Тропинка в кронах»): живой мост на клетке 11 построен сразу!'
              ),
            });
            setShowHeroSuperModal(false);
          }}
          onChichiMedicine={(med, replaceSlot) => {
            playHealChord();
            const nextSatchel = addMedicineToSatchel(gameState.satchel, med, replaceSlot);
            setGameState({
              ...gameState,
              satchel: nextSatchel,
              players: gameState.players.map((p) =>
                p.id === activePlayer.id ? { ...p, superUsed: true } : p
              ),
              ...appendLog(
                gameState,
                `Обезьянка Чичи принесла ${MEDICINES[med].emoji} ${MEDICINES[med].name}. В Саквояже: ${nextSatchel.length} из 4.`
              ),
            });
            setShowHeroSuperModal(false);
          }}
          onChichiReduceTrouble={() => {
            const updated = applyTroubleDelta(
              {
                ...gameState,
                players: gameState.players.map((p) =>
                  p.id === activePlayer.id ? { ...p, superUsed: true } : p
                ),
              },
              -1,
              'Обезьянка Чичи («Тропинка в кронах»)'
            );
            setGameState(updated);
            setShowHeroSuperModal(false);
          }}
          onCrocodilePullFriend={(friendId) => {
            playButtonStep();
            playHealChord();
            const friend = gameState.players.find((p) => p.id === friendId);
            const updated = maybeUnlockTyanitolkay({
              ...gameState,
              players: gameState.players.map((p) => {
                if (p.id === activePlayer.id) return { ...p, superUsed: true };
                if (p.id === friendId) return { ...p, position: activePlayer.position };
                return p;
              }),
              ...appendLog(
                gameState,
                `Крокодил («Рывок по волнам») перенёс игрока ${friend?.name ?? ''} на клетку ${activePlayer.position}!`
              ),
            });
            checkTyanitolkayGift(gameState, updated);
            setGameState(updated);
            setShowHeroSuperModal(false);
          }}
          onKarudoClue={() => {
            if (gameState.clueDeck.length === 0) return;
            playCardFlip();
            const [revealed, ...rest] = gameState.clueDeck;
            const hDef = HIDEOUTS.find((h) => h.id === revealed);
            const nextRevealed = [...gameState.revealedClues, revealed];
            setGameState({
              ...gameState,
              clueDeck: rest,
              revealedClues: nextRevealed,
              players: gameState.players.map((p) =>
                p.id === activePlayer.id ? { ...p, superUsed: true } : p
              ),
              ...appendLog(
                gameState,
                `Попугай Карудо («Ловкий клюв») открыл Подсказку: «${hDef?.name ?? revealed}»!`
              ),
            });
            setShowHeroSuperModal(false);
            setCluePopup({
              hideoutId: revealed,
              remainingSuspects: Math.max(1, HIDEOUTS.length - nextRevealed.length),
              sourceLabel: 'Попугай Карудо',
            });
          }}
          onKarudoMedicine={(med, replaceSlot) => {
            playHealChord();
            const nextSatchel = addMedicineToSatchel(gameState.satchel, med, replaceSlot);
            setGameState({
              ...gameState,
              satchel: nextSatchel,
              players: gameState.players.map((p) =>
                p.id === activePlayer.id ? { ...p, superUsed: true } : p
              ),
              ...appendLog(
                gameState,
                `Попугай Карудо («Ловкий клюв») принёс ${MEDICINES[med].emoji} ${MEDICINES[med].name}. В Саквояже: ${nextSatchel.length} из 4.`
              ),
            });
            setShowHeroSuperModal(false);
          }}
          onClose={() => setShowHeroSuperModal(false)}
        />
      )}

      {gameState && showStormModal && (
        <StormModal
          councilTokens={gameState.councilTokens}
          onUseCouncilReroll={() => {
            if (gameState.councilTokens <= 0) return;
            setGameState({
              ...gameState,
              councilTokens: gameState.councilTokens - 1,
              ...appendLog(gameState, 'Потрачен Жетон Совещания в Морской Буре!'),
            });
          }}
          onResult={(safe) => {
            if (!safe) {
              setGameState(applyTroubleDelta(gameState, 1, 'Морская буря накрыла лодку!'));
            } else {
              setGameState({
                ...gameState,
                ...appendLog(gameState, 'Экипаж справился с Морской бурей без потерь!'),
              });
            }
            setShowStormModal(false);
          }}
        />
      )}

      {screen === 'play' && gameState && showKeyMinigame && (
        <KeyMinigameModal
          state={gameState}
          hasKarudoSuper={hasKarudoSuper}
          onKarudoRevealClue={() => {
            if (!karudoPlayer || gameState.clueDeck.length === 0) return;
            const [revealed, ...rest] = gameState.clueDeck;
            const hDef = HIDEOUTS.find((h) => h.id === revealed);
            const nextRevealed = [...gameState.revealedClues, revealed];
            setGameState({
              ...gameState,
              clueDeck: rest,
              revealedClues: nextRevealed,
              players: gameState.players.map((p) =>
                p.id === karudoPlayer.id ? { ...p, superUsed: true, karudoFreeKeyUsed: true } : p
              ),
              ...appendLog(
                gameState,
                `Попугай Карудо («Ловкий клюв») открыл Подсказку: «${hDef?.name ?? revealed}»!`
              ),
            });
            setCluePopup({
              hideoutId: revealed,
              remainingSuspects: Math.max(1, HIDEOUTS.length - nextRevealed.length),
              sourceLabel: 'Попугай Карудо',
            });
          }}
          onWrongGuess={(hideoutId: HideoutId, usedKarudoSuper: boolean) => {
            let next: GameState = {
              ...gameState,
              revealedClues: gameState.revealedClues.includes(hideoutId)
                ? gameState.revealedClues
                : [...gameState.revealedClues, hideoutId],
              clueDeck: gameState.clueDeck.filter((id) => id !== hideoutId),
              players: gameState.players.map((p) =>
                karudoPlayer && p.id === karudoPlayer.id && usedKarudoSuper
                  ? { ...p, superUsed: true, karudoFreeKeyUsed: true }
                  : p
              ),
            };
            if (!usedKarudoSuper) {
              next = applyTroubleDelta(next, 1, 'Пустой тайник при поиске ключа');
            } else {
              next = {
                ...next,
                ...appendMultipleLogs(next, [
                  'Попугай Карудо («Ловкий клюв») спас от Беды при проверке тайника!',
                ]),
              };
            }
            setGameState(next);
          }}
          onSolvedHideout={() =>
            setGameState({
              ...gameState,
              keySolved: true,
              ...appendLog(gameState, 'Тайник разгадан! Осталось тихо вытащить ключ!'),
            })
          }
          onKeyStolen={() => {
            setGameState({
              ...gameState,
              keySolved: true,
              keyStolen: true,
              ...appendLog(gameState, 'Ключ выкраден у спящего Бармалея! Путь к мосту открыт!'),
            });
            setShowKeyMinigame(false);
          }}
          onClose={() => setShowKeyMinigame(false)}
        />
      )}

      {gameState && showBridgeMinigame && (
        <BridgeMinigameModal
          linksCount={gameState.balance.bridgeLinks}
          playerCount={gameState.playerCount}
          hasChichi={Boolean(
            gameState.players.find((p) => p.heroId === 'chichi' && !p.superUsed)
          )}
          onBridgeDone={(usedChichiSuper) => {
            const chichi = gameState.players.find((p) => p.heroId === 'chichi');
            setGameState({
              ...gameState,
              bridgeCrossed: true,
              players:
                usedChichiSuper && chichi
                  ? gameState.players.map((p) =>
                      p.id === chichi.id ? { ...p, superUsed: true } : p
                    )
                  : gameState.players,
              ...appendLog(
                gameState,
                usedChichiSuper
                  ? 'Обезьянка Чичи применила «Тропинку в кронах» — мост построен мгновенно!'
                  : 'Обезьяний мост построен! Дорога в джунгли свободна!'
              ),
            });
            setShowBridgeMinigame(false);
          }}
          onClose={() => setShowBridgeMinigame(false)}
        />
      )}

      {gameState && showFinalBlitz && (
        <FinalBlitzModal
          councilTokens={gameState.councilTokens}
          onUseCouncilBypass={() => {
            if (gameState.councilTokens <= 0) return;
            setGameState({
              ...gameState,
              councilTokens: gameState.councilTokens - 1,
              ...appendLog(gameState, 'Потрачен Жетон Совещания в финальном блице!'),
            });
          }}
          onVictory={() => {
            setShowFinalBlitz(false);
            recordOutcomeStats(true, gameState, gameState.trouble);
            setGameState({
              ...gameState,
              phase: 'victory',
              statsRecorded: true,
              ...appendLog(gameState, 'МАЛАКУЧА! Команда победила!'),
            });
          }}
        />
      )}

      {screen === 'play' && gameState && showStartCeremony && (
        <StartCeremonyModal
          state={gameState}
          onDone={() => {
            playHealChord();
            setShowStartCeremony(false);
          }}
        />
      )}

      {screen === 'play' && cluePopup && (
        <ClueDiscoveryModal
          hideoutId={cluePopup.hideoutId}
          remainingSuspects={cluePopup.remainingSuspects}
          sourceLabel={cluePopup.sourceLabel}
          onClose={() => setCluePopup(null)}
        />
      )}

      {screen === 'play' && showTyanitolkayGift && (
        <TyanitolkayGiftModal onClose={() => setShowTyanitolkayGift(false)} />
      )}

      {screen === 'play' &&
        turnToast &&
        !showStartCeremony &&
        !activeMischief &&
        !showBumbaScout &&
        !cluePopup &&
        !showTyanitolkayGift && (
          <TurnTransitionToast
            playerName={turnToast.playerName}
            heroId={turnToast.heroId}
            onSkip={() => setTurnToast(null)}
          />
        )}

      {screen === 'play' && gameState && checkpointCell !== null && (
        <CheckpointChecklistModal
          checklist={getCheckpointChecklist(gameState, checkpointCell)}
          onClose={() => setCheckpointCell(null)}
        />
      )}

      {screen === 'play' && gameState && (gameState.phase === 'victory' || gameState.phase === 'defeat') && (
        <OutcomeModal
          victory={gameState.phase === 'victory'}
          state={gameState}
          onRematch={() => {
            const names = gameState.players.map((p) => p.name);
            const heroes = gameState.players.map((p) => p.heroId);
            handleStartNewGame(names, heroes, Boolean(gameState.rotateWeatherEveryRound));
          }}
          onBackToSetup={() => {
            setGameState({ ...gameState, phase: 'playing' });
            navigateScreen('setup');
          }}
        />
      )}

      {/* Accidental New Game confirmation modal during active play */}
      {showNewGameConfirm && (
        <div className="fixed inset-0 z-[70] bg-[#2A1D12]/65 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-new-game-title"
            className="stitched-card rounded-3xl w-full max-w-sm p-5 text-center animate-card-reveal"
          >
            <h2 id="confirm-new-game-title" className="font-display text-lg font-extrabold text-[#3B2A1A]">
              Выйти к настройке новой игры?
            </h2>
            <p className="text-xs text-[#6E553B] mt-1.5 mb-4">
              Идёт активная партия (ход {gameState?.turnNumber ?? 1}). Вы всегда сможете вернуться кнопкой «Продолжить партию», пока не запустите новую.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <button
                type="button"
                onClick={() => setShowNewGameConfirm(false)}
                className="btn-secondary-craft rounded-xl px-4 py-2.5 text-xs font-extrabold cursor-pointer min-h-[44px]"
              >
                Остаться в игре
              </button>
              <button
                type="button"
                onClick={handleOpenNewGameSetup}
                className="btn-primary-craft rounded-xl px-4 py-2.5 text-xs font-extrabold cursor-pointer min-h-[44px]"
              >
                К выбору ролей
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NavButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl py-1 px-1 flex flex-col items-center justify-center gap-0.5 min-h-[42px] transition cursor-pointer ${
        active
          ? 'bg-[#8C5A32] text-[#FFF8EA] shadow-sm'
          : 'text-[#5A371C] hover:bg-[#DFC9A4]/60'
      }`}
    >
      {icon}
      <span className="text-[11px] font-extrabold whitespace-nowrap leading-none">
        {label}
      </span>
    </button>
  );
}

export type { HeroId };
export { DEFAULT_HERO_ORDER, HERO_MAP };
