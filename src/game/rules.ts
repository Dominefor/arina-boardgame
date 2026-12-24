import {
  AFRICA_PATIENTS_POOL,
  BOARD_CELLS,
  DEFAULT_HERO_ORDER,
  HIDEOUTS,
  HOME_PATIENTS_POOL,
  LION_PATIENT,
  MISCHIEF_DECK,
  SWALLOW_CIPHER_WORDS,
  TASK_DECK,
  WEATHER_CARDS,
} from './data';
import type {
  BalanceConfig,
  ButtonColor,
  GameState,
  HeroId,
  MedicineId,
  MischiefDef,
  PatientDef,
  PlayerState,
  TaskCardDef,
} from './types';

export function getBalanceConfig(playerCount: number): BalanceConfig {
  const count = Math.max(2, Math.min(5, Math.round(playerCount)));
  if (count === 2) {
    return {
      playerCount: 2,
      troubleMax: 10,
      troubleStart: 1,
      startMedicines: 1,
      pierPatientsRequired: 2,
      pierMedicinesRequired: 2,
      africaPatientsCount: 2,
      councilTokensStart: 2,
      bridgeLinks: 4,
    };
  }
  if (count === 3) {
    return {
      playerCount: 3,
      troubleMax: 10,
      troubleStart: 0,
      startMedicines: 1,
      pierPatientsRequired: 2,
      pierMedicinesRequired: 2,
      africaPatientsCount: 2,
      councilTokensStart: 3,
      bridgeLinks: 5,
    };
  }
  return {
    playerCount: count,
    troubleMax: 12,
    troubleStart: 0,
    startMedicines: 2,
    pierPatientsRequired: 3,
    pierMedicinesRequired: 3,
    africaPatientsCount: 3,
    councilTokensStart: 4,
    bridgeLinks: count + 1,
  };
}

export function shuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createInitialGameState(
  playerNames: string[],
  heroIds: HeroId[],
  rng: () => number = Math.random
): GameState {
  const playerCount = Math.max(2, Math.min(5, playerNames.length));
  const balance = getBalanceConfig(playerCount);

  const uniqueHeroes: HeroId[] = [];
  for (let i = 0; i < playerCount; i++) {
    const requested = heroIds[i];
    if (requested && !uniqueHeroes.includes(requested)) {
      uniqueHeroes.push(requested);
    } else {
      const fallback = DEFAULT_HERO_ORDER.find((h) => !uniqueHeroes.includes(h))!;
      uniqueHeroes.push(fallback);
    }
  }

  const players: PlayerState[] = Array.from({ length: playerCount }, (_, idx) => ({
    id: idx + 1,
    name: (playerNames[idx] || '').trim() || `Игрок ${idx + 1}`,
    heroId: uniqueHeroes[idx],
    position: 1,
    aybolitFreeHealUsed: false,
    karudoFreeKeyUsed: false,
    avvaSwapUsedStage: -1,
    bumbaScoutedTurn: -1,
  }));

  const allMeds: MedicineId[] = ['instrument', 'drops', 'bandage', 'mustard'];
  const startSatchel = shuffle(allMeds, rng).slice(0, balance.startMedicines);

  const weather = shuffle(WEATHER_CARDS, rng)[0];
  const homePatients = shuffle(HOME_PATIENTS_POOL, rng).slice(0, balance.pierPatientsRequired);
  const africaPatients = shuffle(AFRICA_PATIENTS_POOL, rng).slice(0, balance.africaPatientsCount);

  const hideoutOrder = shuffle(
    HIDEOUTS.map((h) => h.id),
    rng
  );
  const secretHideout = hideoutOrder[0];
  const clueDeck = hideoutOrder.slice(1);

  return {
    phase: 'playing',
    playerCount,
    balance,
    players,
    activePlayerIndex: 0,
    turnNumber: 1,
    actionsLeft: 2,
    trouble: balance.troubleStart,
    satchel: startSatchel,
    councilTokens: balance.councilTokensStart,
    councilActiveThisTurn: false,
    weather,
    homePatients,
    africaPatients,
    lionPatient: LION_PATIENT,
    healedPatientIds: [],
    secretHideout,
    clueDeck,
    revealedClues: [],
    keySolved: false,
    keyStolen: false,
    bridgeCrossed: false,
    hasTyanitolkay: false,
    cell3HealUsed: false,
    taskDeckIds: shuffle(
      TASK_DECK.map((c) => c.id),
      rng
    ),
    taskDiscardIds: [],
    mischiefDeckIds: shuffle(
      MISCHIEF_DECK.map((c) => Number(c.id.slice(1))),
      rng
    ),
    mischiefDiscardIds: [],
    lastMischief: null,
    lastEventLog: `Партия началась! Погода: «${weather.name}».`,
    eventLog: [`Партия началась! Погода: «${weather.name}».`],
    sandboxMode: false,
    statsRecorded: false,
  };
}

export function getHomeHealedCount(state: GameState): number {
  return state.homePatients.filter((p) => state.healedPatientIds.includes(p.id)).length;
}

export function getAfricaHealedCount(state: GameState): number {
  return state.africaPatients.filter((p) => state.healedPatientIds.includes(p.id)).length;
}

export function isPierUnlocked(state: GameState): boolean {
  const healedHome = getHomeHealedCount(state);
  return (
    healedHome >= state.balance.pierPatientsRequired &&
    state.satchel.length >= state.balance.pierMedicinesRequired
  );
}

export function isCheckpointUnlocked(state: GameState, targetCell: number): boolean {
  if (state.sandboxMode) return true;
  if (targetCell >= 5 && !isPierUnlocked(state)) return false;
  if (targetCell >= 11 && !state.keyStolen) return false;
  if (targetCell >= 12 && !state.bridgeCrossed) return false;
  return true;
}

export function getMaxStepDistance(heroId: HeroId, currentCell: number): number {
  if (heroId === 'karudo') return 2;
  if (heroId === 'chichi' && currentCell >= 9 && currentCell <= 15) return 2;
  return 1;
}

export function getReachableCells(state: GameState, player: PlayerState): number[] {
  const cur = player.position;
  const maxStep = getMaxStepDistance(player.heroId, cur);
  const candidates = new Set<number>();

  for (let delta = -maxStep; delta <= maxStep; delta++) {
    if (delta === 0) continue;
    const target = cur + delta;
    if (target < 1 || target > 16) continue;

    // Karudo cannot fly OVER a locked STOP checkpoint (cells 4, 10, 11)
    if (Math.abs(delta) === 2) {
      const mid = cur + Math.sign(delta);
      const midCell = BOARD_CELLS[mid - 1];
      if (midCell?.isCheckpoint && mid !== 16) {
        continue;
      }
    }

    if (!isCheckpointUnlocked(state, target)) continue;
    candidates.add(target);
  }

  return Array.from(candidates).sort((a, b) => a - b);
}

export function canCarryAllOnWater(heroId: HeroId, fromCell: number, toCell: number): boolean {
  return heroId === 'crocodile' && fromCell >= 4 && fromCell <= 8 && toCell >= 4 && toCell <= 8;
}

export function hasCrocodileProtection(state: GameState, cellId: number): boolean {
  return state.players.some(
    (p) => p.heroId === 'crocodile' && Math.abs(p.position - cellId) <= 1
  );
}

export function hasHeroInTeam(state: GameState, heroId: HeroId): boolean {
  return state.players.some((p) => p.heroId === heroId);
}

export function getHealablePatientsAtCell(
  state: GameState,
  player: PlayerState
): { patient: PatientDef; canFreeHeal: boolean; hasMeds: boolean }[] {
  const cell = player.position;
  const list: PatientDef[] = [];

  if (cell >= 1 && cell <= 4) {
    list.push(...state.homePatients);
  } else if (cell === 12) {
    list.push(state.lionPatient);
  } else if (cell >= 13 && cell <= 15) {
    list.push(...state.africaPatients);
  }

  const canFreeHeal = player.heroId === 'aybolit' && !player.aybolitFreeHealUsed;

  return list
    .filter((p) => !state.healedPatientIds.includes(p.id))
    .map((patient) => ({
      patient,
      canFreeHeal,
      hasMeds: patient.isWildcard
        ? state.satchel.length >= 1
        : hasMedicinesForPatient(state.satchel, patient.needs),
    }));
}

export function hasMedicinesForPatient(satchel: MedicineId[], needs: MedicineId[]): boolean {
  const pool = [...satchel];
  for (const med of needs) {
    const idx = pool.indexOf(med);
    if (idx === -1) return false;
    pool.splice(idx, 1);
  }
  return true;
}

export function consumeMedicinesForPatient(
  satchel: MedicineId[],
  needs: MedicineId[],
  wildcardChoice?: MedicineId
): MedicineId[] {
  const pool = [...satchel];
  if (needs.length === 0 && wildcardChoice) {
    const idx = pool.indexOf(wildcardChoice);
    if (idx !== -1) pool.splice(idx, 1);
    return pool;
  }
  for (const med of needs) {
    const idx = pool.indexOf(med);
    if (idx !== -1) pool.splice(idx, 1);
  }
  return pool;
}

export function getPlayerStage(position: number): number {
  if (position <= 4) return 0;
  if (position <= 10) return 1;
  return 2;
}

export function clampTrouble(value: number, max: number): number {
  return Math.max(0, Math.min(max, value));
}

export function checkAllReadyForFinish(state: GameState): boolean {
  const allAtFinish = state.players.every((p) => p.position === 16);
  return allAtFinish && state.hasTyanitolkay;
}

export function maybeUnlockTyanitolkay(state: GameState): GameState {
  if (state.hasTyanitolkay) return state;
  const africaDone = getAfricaHealedCount(state) >= state.africaPatients.length;
  if (!africaDone) return state;
  const anyoneAt15 = state.players.some((p) => p.position === 15);
  if (!anyoneAt15) return state;
  return {
    ...state,
    hasTyanitolkay: true,
    lastEventLog: 'Все обезьянки здоровы! Команда получила Тянитолкая!',
    eventLog: ['Все обезьянки здоровы! Команда получила Тянитолкая!', ...state.eventLog].slice(0, 20),
  };
}

export function drawNextMischief(
  state: GameState,
  rng: () => number = Math.random
): { card: MischiefDef; deckIds: number[]; discardIds: number[] } {
  let deckIds = [...state.mischiefDeckIds];
  let discardIds = [...state.mischiefDiscardIds];
  if (deckIds.length === 0) {
    deckIds = shuffle(
      MISCHIEF_DECK.map((c) => c.id),
      rng
    ).map((_, idx) => idx);
    // keep stable mapping using index in MISCHIEF_DECK
    deckIds = shuffle(
      MISCHIEF_DECK.map((c) => Number(c.id.slice(1))),
      rng
    );
    discardIds = [];
  }
  const nextId = deckIds.shift()!;
  discardIds.push(nextId);
  const card = MISCHIEF_DECK.find((m) => m.id === `m${nextId}`) || MISCHIEF_DECK[0];
  return { card, deckIds, discardIds };
}

export function getMischiefById(numericId: number): MischiefDef {
  return MISCHIEF_DECK.find((m) => m.id === `m${numericId}`) || MISCHIEF_DECK[0];
}

export function drawNextTask(
  state: GameState,
  rng: () => number = Math.random
): { card: TaskCardDef; deckIds: number[]; discardIds: number[] } {
  let deckIds = [...state.taskDeckIds];
  let discardIds = [...state.taskDiscardIds];
  if (deckIds.length === 0) {
    deckIds = shuffle(
      TASK_DECK.map((c) => c.id),
      rng
    );
    discardIds = [];
  }
  const nextId = deckIds.shift()!;
  discardIds.push(nextId);
  const card = TASK_DECK.find((t) => t.id === nextId) || TASK_DECK[0];
  return { card, deckIds, discardIds };
}

// =======================================================
// Dynamic Task Verification Helpers (Pure & Unit Tested!)
// =======================================================

export function solveVarvaraBoxes(playerCount: number): 'red' | 'blue' | 'green' {
  if (playerCount <= 2) return 'green';
  if (playerCount === 3) return 'blue';
  return 'red';
}

export function solveQueueOrder(trouble: number): string[] {
  if (trouble % 2 === 0) {
    return ['pig', 'horse', 'kika', 'goat'];
  }
  return ['kika', 'goat', 'horse', 'pig'];
}

export function solveRobinsonClock(color: ButtonColor): {
  status: 'early' | 'late';
  minutes: number;
  label: string;
} {
  if (color === 'yellow') return { status: 'early', minutes: 10, label: 'Успеем с запасом 10 мин' };
  if (color === 'blue') return { status: 'late', minutes: 15, label: 'Опоздаем на 15 мин' };
  if (color === 'green') return { status: 'late', minutes: 5, label: 'Опоздаем на 5 мин' };
  return { status: 'early', minutes: 15, label: 'Успеем с запасом 15 мин' };
}

export function solveCabinsOrder(trouble: number): string[] {
  // 1..4 order
  if (trouble % 2 === 0) {
    return ['avva', 'karudo', 'doctor', 'varvara'];
  }
  return ['varvara', 'doctor', 'karudo', 'avva'];
}

export function countRussianVowels(word: string): number {
  const vowels = new Set(['А', 'Е', 'Ё', 'И', 'О', 'У', 'Ы', 'Э', 'Ю', 'Я']);
  return word
    .toUpperCase()
    .split('')
    .filter((ch) => vowels.has(ch)).length;
}

export function solveSwallowCipher(trouble: number, playerCount: number): {
  wordIndex: number; // 1..6
  word: string;
  vowels: number;
} {
  let num = trouble + playerCount;
  while (num > 6) num -= 6;
  if (num < 1) num = 1;
  const word = SWALLOW_CIPHER_WORDS[num - 1];
  return {
    wordIndex: num,
    word,
    vowels: countRussianVowels(word),
  };
}

export function solveCarrotMath(playerCount: number): number {
  return 13 - 3 * playerCount;
}

export function solveCargoMath(playerCount: number, medCount: number): number {
  return Math.max(0, playerCount + 3 - medCount - 2);
}

export function getColorLabelRu(color: ButtonColor): string {
  switch (color) {
    case 'yellow':
      return 'Жёлтой';
    case 'blue':
      return 'Синей';
    case 'green':
      return 'Зелёной';
    case 'red':
      return 'Красной';
  }
}

export function formatTaskPrompt(
  card: TaskCardDef,
  playerCount: number,
  trouble: number,
  color: ButtonColor,
  medCount: number
): string {
  const parity = trouble % 2 === 0 ? 'чётное' : 'нечётное';
  const truthRule =
    playerCount <= 2
      ? 'все 3 шкатулки ВРУТ'
      : playerCount === 3
        ? 'правдивы ровно 2 шкатулки'
        : 'правдивы все 3 шкатулки';
  const clockRule =
    color === 'yellow'
      ? 'спешат на 15 мин'
      : color === 'blue'
        ? 'отстают на 10 мин'
        : color === 'green'
          ? 'идут точно'
          : 'спешат на 20 мин';

  return card.promptTemplate
    .replaceAll('{N}', String(playerCount))
    .replaceAll('{TROUBLE}', String(trouble))
    .replaceAll('{PARITY}', parity)
    .replaceAll('{PIG_POS}', trouble % 2 === 0 ? '1-я' : '4-я')
    .replaceAll('{AVVA_POS}', trouble % 2 === 0 ? '1' : '4')
    .replaceAll('{TRUTH_RULE}', truthRule)
    .replaceAll('{COLOR_RU}', getColorLabelRu(color))
    .replaceAll('{CLOCK_RULE}', clockRule)
    .replaceAll('{BOTTLES}', playerCount <= 2 ? '8' : '9')
    .replaceAll('{MED_COUNT}', String(medCount));
}

export function getNormalizedInitialMischiefIds(rng: () => number = Math.random): number[] {
  return shuffle(
    MISCHIEF_DECK.map((m) => Number(m.id.slice(1))),
    rng
  );
}
