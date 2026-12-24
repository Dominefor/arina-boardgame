import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Gamepad2,
  ScrollText,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BoardView } from './components/BoardView';
import { SuitcaseEmblem } from './components/CraftIcons';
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
import {
  canCarryAllOnWater,
  clampTrouble,
  consumeMedicinesForPatient,
  createInitialGameState,
  drawNextMischief,
  drawNextTask,
  getMischiefById,
  getPlayerStage,
  hasCrocodileProtection,
  hasHeroInTeam,
  maybeUnlockTyanitolkay,
} from './game/rules';
import {
  isSoundEnabled,
  playButtonStep,
  playCardFlip,
  playClothespinSnap,
  playHealChord,
  playOopsTone,
  playVictoryFanfare,
  setSoundEnabled,
} from './game/sound';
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
} from './game/types';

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

function loadDraft(): { count: number; names: string[]; heroes: HeroId[] } | null {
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
    eventLog: [msg, ...state.eventLog].slice(0, 20),
  };
}

export default function App() {
  const initialDraft = useMemo(() => loadDraft(), []);
  const [savedGame, setSavedGame] = useState<GameState | null>(() => loadSavedGame());
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [screen, setScreen] = useState<AppScreen>('setup');
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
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
  const [showKeyMinigame, setShowKeyMinigame] = useState(false);
  const [showBridgeMinigame, setShowBridgeMinigame] = useState(false);
  const [showStormModal, setShowStormModal] = useState(false);
  const [showBumbaScout, setShowBumbaScout] = useState(false);
  const [showFinalBlitz, setShowFinalBlitz] = useState(false);

  // Support ?autostart=1 to jump straight into an active 3-player game
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !gameState) {
      const fresh = createInitialGameState(
        ['Аня', 'Боря', 'Даша'],
        ['aybolit', 'karudo', 'crocodile']
      );
      setGameState(fresh);
      setSavedGame(fresh);
      setScreen('play');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playButtonStep();
  };

  const handleDraftChange = useCallback((count: number, names: string[], heroes: HeroId[]) => {
    try {
      localStorage.setItem(STORAGE_DRAFT_SETUP_KEY, JSON.stringify({ count, names, heroes }));
    } catch {
      // ignore
    }
  }, []);

  const recordOutcomeStats = useCallback((victory: boolean, state: GameState) => {
    if (state.statsRecorded) return;
    setStats((prev) => {
      const rem = state.balance.troubleMax - state.trouble;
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
          `${reason} (Беда: ${state.trouble} → ${nextTrouble}/${state.balance.troubleMax})`
        ),
      };
      if (isDefeat && !state.statsRecorded) {
        playOopsTone();
        recordOutcomeStats(false, state);
        nextState.statsRecorded = true;
      }
      return nextState;
    },
    [recordOutcomeStats]
  );

  const handleStartNewGame = (names: string[], heroes: HeroId[]) => {
    const fresh = createInitialGameState(names, heroes);
    setGameState(fresh);
    setSavedGame(fresh);
    setStepMode(false);
    setActiveTask(null);
    setActiveMischief(null);
    navigateScreen('play');
  };

  const handleContinueSaved = () => {
    if (!savedGame) return;
    setGameState(savedGame);
    setStepMode(false);
    navigateScreen('play');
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

  // Movement on 16-button map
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
        `${movedNames.join(', ')} → пуговица №${targetCellId}${carryAllWater && movedNames.length > 1 ? ' (на спине Крокодила!)' : ''}.`
      ),
    };

    updated = maybeUnlockTyanitolkay(updated);
    setGameState(updated);
    setStepMode(false);

    // Special arrival triggers
    if (targetCellId === 6 && !hasCrocodileProtection(updated, 6) && !updated.sandboxMode) {
      setShowStormModal(true);
    } else if (targetCellId === 10 && !updated.keyStolen) {
      setShowKeyMinigame(true);
    } else if (targetCellId === 11 && !updated.bridgeCrossed) {
      setShowBridgeMinigame(true);
    }
  };

  // Draw Task Card
  const handleDrawTask = () => {
    if (!gameState || gameState.actionsLeft <= 0) return;
    playCardFlip();
    const active = gameState.players[gameState.activePlayerIndex];
    const { card, deckIds, discardIds } = drawNextTask(gameState);
    const cellColor = (
      [1, 2, 12, 13, 15].includes(active.position)
        ? 'green'
        : [5, 7, 14].includes(active.position)
          ? 'blue'
          : [3, 8, 9].includes(active.position)
            ? 'yellow'
            : 'red'
    ) as ActiveTaskState['cellColor'];

    const scene =
      card.pantomimeScenes && card.pantomimeScenes.length > 0
        ? card.pantomimeScenes[Math.floor(Math.random() * card.pantomimeScenes.length)]
        : undefined;

    setGameState({
      ...gameState,
      actionsLeft: Math.max(0, gameState.actionsLeft - 1),
      taskDeckIds: deckIds,
      taskDiscardIds: discardIds,
      taskCardLogFix: undefined,
    } as GameState);

    setActiveTask({
      card,
      cellColor,
      troubleSnapshot: gameState.trouble,
      playerCountSnapshot: gameState.playerCount,
      pantomimeScene: scene,
      answered: false,
      passed: null,
      rewardClaimed: false,
    });
    setStepMode(false);
  };

  const handleAvvaSwap = () => {
    if (!gameState || !activeTask) return;
    playCardFlip();
    const active = gameState.players[gameState.activePlayerIndex];
    const stage = getPlayerStage(active.position);
    const { card, deckIds, discardIds } = drawNextTask(gameState);
    const scene =
      card.pantomimeScenes && card.pantomimeScenes.length > 0
        ? card.pantomimeScenes[Math.floor(Math.random() * card.pantomimeScenes.length)]
        : undefined;

    setGameState({
      ...gameState,
      taskDeckIds: deckIds,
      taskDiscardIds: discardIds,
      players: gameState.players.map((p) =>
        p.id === active.id ? { ...p, avvaSwapUsedStage: stage } : p
      ),
      ...appendLog(gameState, 'Собака Авва заменила карту Задания на новую!'),
    });

    setActiveTask({
      ...activeTask,
      card,
      pantomimeScene: scene,
      answered: false,
      passed: null,
      rewardClaimed: false,
    });
  };

  const handleClaimMedicine = (med: MedicineId) => {
    if (!gameState || !activeTask) return;
    if (gameState.satchel.length >= 4) return;
    playHealChord();
    setGameState({
      ...gameState,
      satchel: [...gameState.satchel, med],
      ...appendLog(gameState, `В Саквояж добавлено: ${MEDICINES[med].emoji} ${MEDICINES[med].name}.`),
    });
    setActiveTask({ ...activeTask, rewardClaimed: true });
  };

  const applyHealPatient = (
    patient: PatientDef,
    useFreeAybolit: boolean,
    wildcardMed?: MedicineId
  ) => {
    if (!gameState) return;
    playHealChord();
    const active = gameState.players[gameState.activePlayerIndex];
    const nextSatchel = useFreeAybolit
      ? gameState.satchel
      : consumeMedicinesForPatient(gameState.satchel, patient.needs, wildcardMed);

    let nextState: GameState = {
      ...gameState,
      satchel: nextSatchel,
      healedPatientIds: [...gameState.healedPatientIds, patient.id],
      players: gameState.players.map((p) =>
        p.id === active.id && useFreeAybolit ? { ...p, aybolitFreeHealUsed: true } : p
      ),
      ...appendLog(
        gameState,
        `${patient.emoji} ${patient.name} вылечен!${patient.isWildcard ? ' (Бонус: Беда −2)' : ''}`
      ),
    };

    if (patient.isWildcard) {
      nextState = applyTroubleDelta(nextState, -2, 'Львёнок здоров!');
    }
    nextState = maybeUnlockTyanitolkay(nextState);
    setGameState(nextState);
  };

  const handleClaimClue = () => {
    if (!gameState || !activeTask || gameState.clueDeck.length === 0) return;
    playCardFlip();
    const [revealed, ...rest] = gameState.clueDeck;
    const hDef = HIDEOUTS.find((h) => h.id === revealed);
    setGameState({
      ...gameState,
      clueDeck: rest,
      revealedClues: [...gameState.revealedClues, revealed],
      ...appendLog(
        gameState,
        `Улика: «${hDef?.name ?? revealed}» — там ключа точно НЕТ!`
      ),
    });
    setActiveTask({ ...activeTask, rewardClaimed: true });
  };

  const handleClaimCell3Heal = () => {
    if (!gameState || !activeTask || gameState.cell3HealUsed) return;
    const next = applyTroubleDelta(
      { ...gameState, cell3HealUsed: true },
      -1,
      'Ваня и Таня помогли на тропинке!'
    );
    setGameState(next);
    setActiveTask({ ...activeTask, rewardClaimed: true });
  };

  // End Turn -> Draw Mischief card
  const handleEndTurn = () => {
    if (!gameState) return;
    playCardFlip();
    const { card, deckIds, discardIds } = drawNextMischief(gameState);
    let shieldHeroName: string | null = null;
    if (card.shieldBy === 'avva' && hasHeroInTeam(gameState, 'avva')) {
      shieldHeroName = 'Собака Авва';
    } else if (card.shieldBy === 'crocodile' && hasHeroInTeam(gameState, 'crocodile')) {
      shieldHeroName = 'Крокодил';
    }
    setGameState({
      ...gameState,
      mischiefDeckIds: deckIds,
      mischiefDiscardIds: discardIds,
      lastMischief: card,
    });
    setActiveMischief({ card, shieldHeroName });
  };

  const handleApplyMischief = (
    choice: 'default' | 'drop_med' | 'trouble_plus2',
    medIndex?: number
  ) => {
    if (!gameState || !activeMischief) return;
    const { card, shieldHeroName } = activeMischief;
    let nextState = { ...gameState };

    if (shieldHeroName) {
      nextState = {
        ...nextState,
        ...appendLog(nextState, `${shieldHeroName} отменил(а) кознь «${card.title}».`),
      };
    } else if (choice === 'drop_med' && medIndex !== undefined) {
      const removed = nextState.satchel[medIndex];
      const nextSatchel = nextState.satchel.filter((_, i) => i !== medIndex);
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
      nextState = applyTroubleDelta(nextState, 2, card.title);
    } else {
      nextState = applyTroubleDelta(nextState, card.troubleDelta, card.title);
    }

    // Advance turn if not defeated
    if (nextState.phase === 'playing') {
      const nextIdx = (nextState.activePlayerIndex + 1) % nextState.players.length;
      nextState = {
        ...nextState,
        activePlayerIndex: nextIdx,
        turnNumber: nextState.turnNumber + 1,
        actionsLeft: 2,
        councilActiveThisTurn: false,
      };
    }

    setGameState(nextState);
    setActiveMischief(null);
    setStepMode(false);
  };

  // Bumba Scout top 2 mischief cards
  const bumbaTopTwo = useMemo(() => {
    if (!gameState) return [];
    return gameState.mischiefDeckIds.slice(0, 2).map((id) => getMischiefById(id));
  }, [gameState]);

  const handleBumbaPickOrder = (putFirstOnTop: boolean) => {
    if (!gameState) return;
    const [first, second, ...rest] = gameState.mischiefDeckIds;
    const nextDeck = putFirstOnTop ? [first, ...rest, second] : [second, ...rest, first];
    const active = gameState.players[gameState.activePlayerIndex];
    setGameState({
      ...gameState,
      mischiefDeckIds: nextDeck.filter((x) => x !== undefined),
      players: gameState.players.map((p) =>
        p.id === active.id ? { ...p, bumbaScoutedTurn: gameState.turnNumber } : p
      ),
      ...appendLog(gameState, 'Сова Бумба навела порядок в колоде КОЗНИ!'),
    });
    setShowBumbaScout(false);
  };

  const activePlayer = gameState ? gameState.players[gameState.activePlayerIndex] : null;
  const canAvvaSwap = Boolean(
    activePlayer &&
      activePlayer.heroId === 'avva' &&
      activePlayer.avvaSwapUsedStage !== getPlayerStage(activePlayer.position)
  );
  const hasFreeKarudoTry = Boolean(
    activePlayer && activePlayer.heroId === 'karudo' && !activePlayer.karudoFreeKeyUsed
  );

  return (
    <div className="min-h-screen kraft-surface flex flex-col">
      {/* Compact safe top bar */}
      <header className="pt-safe sticky top-0 z-30 bg-[#EADBC0]/95 backdrop-blur-sm border-b-2 border-[#C9AE83]">
        <div className="max-w-6xl mx-auto px-3 sm:px-5 h-13 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigateScreen(gameState ? 'play' : 'setup')}
            className="flex items-center gap-2 min-w-0 cursor-pointer"
          >
            <SuitcaseEmblem className="w-8 h-8 shrink-0" />
            <span className="font-display font-extrabold text-sm sm:text-base text-[#3B2A1A] truncate">
              Айболит: Малакуча!
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={soundOn ? 'Выключить звук' : 'Включить звук'}
            className="rounded-xl border border-[#B8986B] bg-[#FFF8EA] px-2.5 py-1.5 text-xs font-extrabold text-[#3B2A1A] flex items-center gap-1.5 cursor-pointer min-h-[36px] whitespace-nowrap shrink-0"
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-[#3C8D5B]" /> : <VolumeX className="w-4 h-4 text-[#A85B4F]" />}
            <span className="hidden sm:inline">{soundOn ? 'Звук' : 'Без звука'}</span>
          </button>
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
            onOpenKeyMinigame={() => setShowKeyMinigame(true)}
            onOpenBridgeMinigame={() => setShowBridgeMinigame(true)}
            onOpenBumbaScout={() => setShowBumbaScout(true)}
            onDirectHeal={(patient, useFreeAybolit, wildcardMed) =>
              applyHealPatient(patient, useFreeAybolit, wildcardMed)
            }
            onStartFinalBlitz={() => setShowFinalBlitz(true)}
            onSandboxMoveActive={(cellId) => {
              playButtonStep();
              const nextPlayers = gameState.players.map((p, idx) =>
                idx === gameState.activePlayerIndex ? { ...p, position: cellId } : p
              );
              setGameState(
                maybeUnlockTyanitolkay({
                  ...gameState,
                  players: nextPlayers,
                  ...appendLog(gameState, `[Песочница] Перемещено на пуговицу №${cellId}.`),
                })
              );
            }}
            onSandboxDeltaTrouble={(delta) =>
              setGameState(applyTroubleDelta(gameState, delta, '[Песочница] Шкала Беды'))
            }
            onSandboxAddMed={(med) => {
              if (gameState.satchel.length >= 4) return;
              playHealChord();
              setGameState({
                ...gameState,
                satchel: [...gameState.satchel, med],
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
              playHealChord();
              setGameState({
                ...gameState,
                hasTyanitolkay: !gameState.hasTyanitolkay,
              });
            }}
            onSandboxTriggerVictory={() => {
              playVictoryFanfare();
              recordOutcomeStats(true, gameState);
              setGameState({ ...gameState, phase: 'victory', statsRecorded: true });
            }}
          />
        )}

        {screen === 'reference' && (
          <ReferenceView
            sandboxMode={Boolean(gameState?.sandboxMode)}
            hasActiveGame={Boolean(gameState)}
            onToggleSandbox={() => {
              if (!gameState) return;
              setGameState({ ...gameState, sandboxMode: !gameState.sandboxMode });
            }}
          />
        )}

        {screen === 'rules' && (
          <RulesView
            stats={stats}
            soundEnabled={soundOn}
            onToggleSound={handleToggleSound}
            onResetGame={handleResetGame}
            hasActiveGame={Boolean(gameState || savedGame)}
          />
        )}
      </main>

      {/* Bottom Thumb Navigation with iPhone safe-area padding */}
      <nav
        aria-label="Основная навигация"
        className="fixed bottom-0 left-0 right-0 z-30 bg-[#EADBC0]/95 backdrop-blur-md border-t-2 border-[#C9AE83] pb-nav-safe px-2.5 sm:px-3"
      >
        <div className="max-w-lg mx-auto grid grid-cols-4 gap-1 pt-1.5">
          <NavButton
            active={screen === 'setup'}
            icon={<Users className="w-5 h-5" />}
            label="Команда"
            onClick={() => navigateScreen('setup')}
          />
          <NavButton
            active={screen === 'play'}
            icon={<Gamepad2 className="w-5 h-5" />}
            label="Чемодан"
            disabled={!gameState && !savedGame}
            onClick={() => {
              if (!gameState && savedGame) setGameState(savedGame);
              navigateScreen('play');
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

      {/* Active Modals */}
      {gameState && activeTask && (
        <TaskCardModal
          task={activeTask}
          state={gameState}
          canAvvaSwap={canAvvaSwap}
          onAvvaSwap={handleAvvaSwap}
          onAnswerResult={(passed) => setActiveTask({ ...activeTask, answered: true, passed })}
          onClaimMedicine={handleClaimMedicine}
          onClaimHeal={(patient, useFreeAybolit, wildcardMed) => {
            applyHealPatient(patient, useFreeAybolit, wildcardMed);
            setActiveTask({ ...activeTask, rewardClaimed: true });
          }}
          onClaimClue={handleClaimClue}
          onClaimCell3Heal={handleClaimCell3Heal}
          onClose={() => setActiveTask(null)}
        />
      )}

      {gameState && activeMischief && (
        <MischiefModal
          card={activeMischief.card}
          shieldHeroName={activeMischief.shieldHeroName}
          satchel={gameState.satchel}
          onApply={handleApplyMischief}
          onClose={() => setActiveMischief(null)}
        />
      )}

      {gameState && showNotebook && (
        <NotebookModal state={gameState} onClose={() => setShowNotebook(false)} />
      )}

      {showCheatSheet && <CheatSheetModal onClose={() => setShowCheatSheet(false)} />}

      {gameState && showBumbaScout && (
        <BumbaScoutModal
          topTwo={bumbaTopTwo}
          onPickOrder={handleBumbaPickOrder}
          onClose={() => setShowBumbaScout(false)}
        />
      )}

      {gameState && showStormModal && (
        <StormModal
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

      {gameState && showKeyMinigame && (
        <KeyMinigameModal
          state={gameState}
          hasFreeKarudoTry={hasFreeKarudoTry}
          onWrongGuess={(hideoutId: HideoutId, usedFreeKarudo: boolean) => {
            const active = gameState.players[gameState.activePlayerIndex];
            let next: GameState = {
              ...gameState,
              revealedClues: gameState.revealedClues.includes(hideoutId)
                ? gameState.revealedClues
                : [...gameState.revealedClues, hideoutId],
              clueDeck: gameState.clueDeck.filter((id) => id !== hideoutId),
              players: gameState.players.map((p) =>
                p.id === active.id && usedFreeKarudo ? { ...p, karudoFreeKeyUsed: true } : p
              ),
            };
            if (!usedFreeKarudo) {
              next = applyTroubleDelta(next, 1, 'Пустой тайник при поиске ключа');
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
          hasChichi={hasHeroInTeam(gameState, 'chichi')}
          onBridgeDone={() => {
            setGameState({
              ...gameState,
              bridgeCrossed: true,
              ...appendLog(gameState, 'Обезьяний мост построен! Дорога в джунгли свободна!'),
            });
            setShowBridgeMinigame(false);
          }}
          onClose={() => setShowBridgeMinigame(false)}
        />
      )}

      {gameState && showFinalBlitz && (
        <FinalBlitzModal
          onVictory={() => {
            setShowFinalBlitz(false);
            recordOutcomeStats(true, gameState);
            setGameState({
              ...gameState,
              phase: 'victory',
              statsRecorded: true,
              ...appendLog(gameState, 'МАЛАКУЧА! Команда победила!'),
            });
          }}
        />
      )}

      {gameState && (gameState.phase === 'victory' || gameState.phase === 'defeat') && (
        <OutcomeModal
          victory={gameState.phase === 'victory'}
          state={gameState}
          onRematch={() => {
            const names = gameState.players.map((p) => p.name);
            const heroes = gameState.players.map((p) => p.heroId);
            handleStartNewGame(names, heroes);
          }}
          onBackToSetup={() => {
            setGameState({ ...gameState, phase: 'playing' });
            navigateScreen('setup');
          }}
        />
      )}
    </div>
  );
}

function NavButton({
  active,
  icon,
  label,
  disabled,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-2xl py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 min-h-[46px] transition cursor-pointer ${
        active
          ? 'bg-[#8C5A32] text-[#FFF8EA] shadow-sm'
          : disabled
            ? 'text-[#A6927A] opacity-55 cursor-not-allowed'
            : 'text-[#5A371C] hover:bg-[#DFC9A4]/60'
      }`}
    >
      {icon}
      <span className="text-[10px] sm:text-[11px] font-extrabold whitespace-nowrap leading-none">
        {label}
      </span>
    </button>
  );
}

// Keep unused import check clean
export type { HeroId };
export { DEFAULT_HERO_ORDER, HERO_MAP };
