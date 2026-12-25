import {
  AFRICA_PATIENTS_POOL,
  BOARD_CELLS,
  DEFAULT_HERO_ORDER,
  HIDEOUTS,
  HOME_PATIENTS_POOL,
  LION_PATIENT,
  MEDICINES,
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
  WeatherDef,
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
      pierMedicinesRequired: 1,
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
      pierMedicinesRequired: 1,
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
    pierMedicinesRequired: 2,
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

export function buildPrioritizedTaskQueue(
  seenTaskIds: number[] = [],
  rng: () => number = Math.random
): number[] {
  const seenSet = new Set(seenTaskIds);
  const allIds = TASK_DECK.map((c) => c.id);
  const unseen = shuffle(
    allIds.filter((id) => !seenSet.has(id)),
    rng
  );
  const seen = shuffle(
    allIds.filter((id) => seenSet.has(id)),
    rng
  );
  return [...unseen, ...seen];
}

export function addMedicineToSatchel(
  satchel: readonly MedicineId[],
  med: MedicineId,
  replaceSlotIndex?: number
): MedicineId[] {
  if (
    replaceSlotIndex !== undefined &&
    replaceSlotIndex >= 0 &&
    replaceSlotIndex < satchel.length
  ) {
    return satchel.map((m, idx) => (idx === replaceSlotIndex ? med : m));
  }
  if (satchel.length >= 4) {
    return [...satchel];
  }
  return [...satchel, med];
}

export function removeMedicineFromSatchel(
  satchel: readonly MedicineId[],
  slotIndex: number
): MedicineId[] {
  if (slotIndex < 0 || slotIndex >= satchel.length) return [...satchel];
  return satchel.filter((_, idx) => idx !== slotIndex);
}

export function createInitialGameState(
  playerNames: string[],
  heroIds: HeroId[],
  rng: () => number = Math.random,
  seenTaskIds: number[] = [],
  forcedWeather?: WeatherDef,
  rotateWeatherEveryRound: boolean = false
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
    superUsed: false,
    aybolitFreeHealUsed: false,
    karudoFreeKeyUsed: false,
    bumbaScoutedTurn: -1,
  }));

  const weather = forcedWeather || shuffle(WEATHER_CARDS, rng)[0];
  const rainbowBonus = weather.ruleTag === 'rainbow' ? 1 : 0;
  const startMedCount = Math.min(4, balance.startMedicines + rainbowBonus);

  const allMeds: MedicineId[] = ['instrument', 'drops', 'bandage', 'mustard'];
  const startSatchel = shuffle(allMeds, rng).slice(0, startMedCount);

  const homePatients = shuffle(HOME_PATIENTS_POOL, rng).slice(0, balance.pierPatientsRequired);
  const africaPatients = shuffle(AFRICA_PATIENTS_POOL, rng).slice(0, balance.africaPatientsCount);

  const hideoutOrder = shuffle(
    HIDEOUTS.map((h) => h.id),
    rng
  );
  const secretHideout = hideoutOrder[0];
  const clueDeck = hideoutOrder.slice(1);

  const startMedNames = startSatchel.map((m) => MEDICINES[m].name).join(', ');
  const startLog = `Партия началась! Погода: «${weather.name}»${rainbowBonus ? ' (+1 стартовое лекарство)' : ''}${rotateWeatherEveryRound ? ' (смена каждый круг)' : ''}. В Саквояже: ${startMedNames} (${startSatchel.length} из 4).`;

  return {
    phase: 'playing',
    playerCount,
    balance,
    players,
    activePlayerIndex: 0,
    turnNumber: 1,
    actionsLeft: 2,
    wrongTaskAnswersTotal: 0,
    trouble: balance.troubleStart,
    satchel: startSatchel,
    councilTokens: balance.councilTokensStart,
    councilActiveThisTurn: false,
    weather,
    rotateWeatherEveryRound,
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
    gardenFirstHarvestDone: false,
    blueBonusCollectedCells: [],
    taskDeckIds: buildPrioritizedTaskQueue(seenTaskIds, rng),
    taskDiscardIds: [],
    mischiefDeckIds: shuffle(
      MISCHIEF_DECK.map((c) => Number(c.id.slice(1))),
      rng
    ),
    mischiefDiscardIds: [],
    lastMischief: null,
    lastEventLog: startLog,
    eventLog: [startLog],
    sandboxMode: false,
    statsRecorded: false,
  };
}

export function isGoodWeather(weather: Pick<WeatherDef, 'ruleTag'>): boolean {
  return weather.ruleTag === 'rainbow' || weather.ruleTag === 'sun';
}

export function advanceRoundWeather(
  currentWeather: WeatherDef,
  rotateWeatherEveryRound: boolean,
  isNewRoundStart: boolean,
  rng: () => number = Math.random
): { weather: WeatherDef; changed: boolean } {
  if (!rotateWeatherEveryRound || !isNewRoundStart) {
    return { weather: currentWeather, changed: false };
  }
  const candidates = WEATHER_CARDS.filter((w) => w.id !== currentWeather.id);
  const next = shuffle(candidates, rng)[0] || currentWeather;
  return { weather: next, changed: next.id !== currentWeather.id };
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

export function canSailOffPierTogether(state: GameState): boolean {
  return (
    isPierUnlocked(state) &&
    state.players.every((p) => p.position === 4)
  );
}

export function isCheckpointUnlocked(state: GameState, targetCell: number): boolean {
  if (state.sandboxMode) return true;
  if (targetCell >= 5 && !isPierUnlocked(state)) return false;
  if (targetCell >= 11 && !state.keyStolen) return false;
  if (targetCell >= 12 && !state.bridgeCrossed) return false;
  return true;
}

export function getMaxStepDistance(
  heroId: HeroId,
  currentCell: number,
  weatherTag?: WeatherDef['ruleTag']
): number {
  if (heroId === 'karudo') {
    if (weatherTag === 'wind' && currentCell >= 4 && currentCell <= 8) {
      return 1;
    }
    return 2;
  }
  if (heroId === 'chichi' && currentCell >= 11 && currentCell <= 15) {
    return 2;
  }
  return 1;
}

export function getReachableCells(state: GameState, player: PlayerState): number[] {
  const cur = player.position;
  const maxStep = getMaxStepDistance(player.heroId, cur, state.weather.ruleTag);
  const candidates = new Set<number>();

  for (let delta = -maxStep; delta <= maxStep; delta++) {
    if (delta === 0) continue;
    const target = cur + delta;
    if (target < 1 || target > 16) continue;

    // Never jump forward OVER a locked STOP checkpoint (cells 4, 10, 11)
    if (delta === 2) {
      const mid = cur + 1;
      const midCell = BOARD_CELLS[mid - 1];
      if (midCell?.isCheckpoint && !isCheckpointUnlocked(state, mid + 1)) {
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

export function getYellowCellClueSource(cellId: number): string {
  if (cellId === 3) return 'Весть от птиц о привычках Бармалея.';
  if (cellId === 8) return 'Обрывок пиратской записки на песке.';
  if (cellId === 9) return 'Разведка Карудо сквозь решётку.';
  return 'Жёлтая пуговица маршрута.';
}

export type MischiefZoneKey = 'home' | 'sea' | 'africa';

export function getMischiefZoneByCell(cellId: number): MischiefZoneKey {
  if (cellId <= 4) return 'home';
  if (cellId <= 8) return 'sea';
  return 'africa';
}

export function getMischiefZoneLabel(zone: MischiefZoneKey): string {
  if (zone === 'home') return 'Дом (клетки 1–4)';
  if (zone === 'sea') return 'Море (клетки 5–8)';
  return 'Замок и Африка (клетки 9–16)';
}

export function getMischiefZoneText(card: MischiefDef, cellId: number): string {
  const zone = getMischiefZoneByCell(cellId);
  return card.zoneTexts?.[zone] ?? card.text;
}

export function getMischiefShieldHero(state: GameState, card: MischiefDef): string | null {
  if (card.shieldBy === 'crocodile' && hasHeroInTeam(state, 'crocodile')) {
    return 'Крокодил';
  }
  if (card.shieldBy === 'avva') {
    const avva = state.players.find((p) => p.heroId === 'avva');
    if (avva && (!card.shieldHomeOnly || (avva.position >= 1 && avva.position <= 4))) {
      return 'Собака Авва';
    }
  }
  return null;
}

export function getHealablePatientsAtCell(
  state: GameState,
  player: PlayerState
): {
  patient: PatientDef;
  hasMeds: boolean;
  canMiracleHeal: boolean;
}[] {
  const cell = player.position;
  const list: PatientDef[] = [];

  if (cell >= 1 && cell <= 4) {
    list.push(...state.homePatients);
  } else if (cell === 12) {
    list.push(state.lionPatient);
  } else if (cell >= 13 && cell <= 15) {
    list.push(...state.africaPatients);
  }

  const aybolitSuperAvailable =
    player.heroId === 'aybolit' && !player.superUsed;

  return list
    .filter((p) => !state.healedPatientIds.includes(p.id))
    .map((patient) => ({
      patient,
      hasMeds: patient.isWildcard
        ? state.satchel.length >= 1
        : hasMedicinesForPatient(state.satchel, patient.needs),
      canMiracleHeal:
        aybolitSuperAvailable &&
        (patient.isWildcard
          ? true
          : hasAtLeastOneMedicineForPatient(state.satchel, patient.needs)),
    }));
}

export function hasAtLeastOneMedicineForPatient(
  satchel: readonly MedicineId[],
  needs: readonly MedicineId[]
): boolean {
  return needs.some((med) => satchel.includes(med));
}

export function hasMedicinesForPatient(
  satchel: readonly MedicineId[],
  needs: readonly MedicineId[]
): boolean {
  const pool = [...satchel];
  for (const med of needs) {
    const idx = pool.indexOf(med);
    if (idx === -1) return false;
    pool.splice(idx, 1);
  }
  return true;
}

export function consumeMedicinesForPatient(
  satchel: readonly MedicineId[],
  needs: readonly MedicineId[],
  wildcardChoice?: MedicineId,
  miracleMinusOne: boolean = false
): MedicineId[] {
  const pool = [...satchel];
  if (needs.length === 0) {
    if (miracleMinusOne) {
      return pool; // 1 any medicine - 1 = free!
    }
    if (wildcardChoice) {
      const idx = pool.indexOf(wildcardChoice);
      if (idx !== -1) pool.splice(idx, 1);
    }
    return pool;
  }

  if (miracleMinusOne) {
    // Consume at most 1 matching medicine (saving 1 medicine!)
    for (const med of needs) {
      const idx = pool.indexOf(med);
      if (idx !== -1) {
        pool.splice(idx, 1);
        break;
      }
    }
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
  const msg = 'Все обезьянки здоровы! Команда получила Тянитолкая на 15-й клетке!';
  return {
    ...state,
    hasTyanitolkay: true,
    lastEventLog: msg,
    eventLog: [msg, ...state.eventLog].slice(0, 30),
  };
}

export function drawNextMischief(
  state: GameState,
  rng: () => number = Math.random
): { card: MischiefDef; deckIds: number[]; discardIds: number[]; reshuffled: boolean } {
  let deckIds = [...state.mischiefDeckIds];
  let discardIds = [...state.mischiefDiscardIds];
  let reshuffled = false;
  if (deckIds.length === 0) {
    deckIds = shuffle(
      MISCHIEF_DECK.map((c) => Number(c.id.slice(1))),
      rng
    );
    discardIds = [];
    reshuffled = true;
  }
  const nextId = deckIds.shift()!;
  discardIds = [...discardIds, nextId];
  const card = MISCHIEF_DECK.find((m) => m.id === `m${nextId}`) || MISCHIEF_DECK[0];
  return { card, deckIds, discardIds, reshuffled };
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
  discardIds = [...discardIds, nextId];
  const card = TASK_DECK.find((t) => t.id === nextId) || TASK_DECK[0];
  return { card, deckIds, discardIds };
}

// Physical one-time bonus on Garden (cell 2): +2 on first harvest, then regular +1
export function getTaskRewardQuota(state: GameState, cellId: number): number {
  return cellId === 2 && !state.gardenFirstHarvestDone ? 2 : 1;
}

export function isBlueBonusAvailable(state: GameState, cellId: number): boolean {
  return [5, 7, 14].includes(cellId) && !state.blueBonusCollectedCells.includes(cellId);
}

// =======================================================
// Bridge Chain Helper (Pure & Unit Tested!)
// =======================================================

export interface BridgeChainState {
  litIndex: number;
  direction: 1 | -1;
  sweep: number; // 1..totalSweeps (6 for 2 players = 3 round trips, 1 for 3+ players)
  totalSweeps: number;
  completed: boolean;
}

export function createInitialBridgeState(playerCount: number): BridgeChainState {
  return {
    litIndex: 0,
    direction: 1,
    sweep: 1,
    totalSweeps: playerCount === 2 ? 6 : 1,
    completed: false,
  };
}

export function stepBridgeChain(
  current: BridgeChainState,
  tappedIndex: number,
  linksCount: number
): BridgeChainState {
  if (current.completed || tappedIndex !== current.litIndex) {
    return current;
  }

  if (current.direction === 1) {
    if (tappedIndex + 1 >= linksCount) {
      if (current.sweep >= current.totalSweeps) {
        return { ...current, completed: true };
      }
      return {
        ...current,
        direction: -1,
        sweep: current.sweep + 1,
        litIndex: Math.max(0, linksCount - 2),
      };
    }
    return { ...current, litIndex: tappedIndex + 1 };
  }

  // Backward sweep (←)
  if (tappedIndex - 1 < 0) {
    if (current.sweep >= current.totalSweeps) {
      return { ...current, completed: true };
    }
    return {
      ...current,
      direction: 1,
      sweep: current.sweep + 1,
      litIndex: Math.min(linksCount - 1, 1),
    };
  }
  return { ...current, litIndex: tappedIndex - 1 };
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
  if (color === 'yellow') return { status: 'early', minutes: 10, label: 'Успеем с запасом 10 минут' };
  if (color === 'blue') return { status: 'late', minutes: 15, label: 'Опоздаем на 15 минут' };
  if (color === 'green') return { status: 'late', minutes: 5, label: 'Опоздаем на 5 минут' };
  return { status: 'early', minutes: 15, label: 'Успеем с запасом 15 минут' };
}

export function solveCabinsOrder(trouble: number): string[] {
  if (trouble % 2 === 0) {
    return ['avva', 'karudo', 'doctor', 'varvara'];
  }
  return ['varvara', 'doctor', 'karudo', 'avva'];
}

export function solveBandagesMath(playerCount: number, goodWeather: boolean): number {
  return playerCount * (2 + (goodWeather ? 1 : 2));
}

export function solveBirdsOrder(trouble: number, goodWeather: boolean): string[] {
  const even = trouble % 2 === 0;
  if (even && goodWeather) return ['kika', 'karudo', 'bumba'];
  if (even && !goodWeather) return ['kika', 'bumba', 'karudo'];
  if (!even && goodWeather) return ['karudo', 'kika', 'bumba'];
  return ['bumba', 'kika', 'karudo'];
}

export function solveCandyShare(trouble: number, playerCount: number): {
  total: number;
  perPlayer: number;
  remainder: number;
} {
  const total = trouble <= 4 ? 16 : 11;
  return {
    total,
    perPlayer: Math.floor(total / playerCount),
    remainder: total % playerCount,
  };
}

export function countRussianConsonants(word: string): number {
  const vowels = new Set(['А', 'Е', 'Ё', 'И', 'О', 'У', 'Ы', 'Э', 'Ю', 'Я', 'Ь', 'Ъ']);
  return word
    .toUpperCase()
    .split('')
    .filter((ch) => /[А-ЯЁ]/.test(ch) && !vowels.has(ch)).length;
}

const SWALLOW_WORD_MEANINGS: Record<string, string> = {
  ЧАКА: 'Спасибо!',
  КАПУКИ: 'Садитесь, пожалуйста!',
  АБУЗО: 'Не покинем тебя!',
  ТКЕЛЛА: 'Танец обезьянок',
  МАЛАКУЧА: 'Да здравствует доктор Айболит!',
  КАРАБУКИ: 'Ведь ты лучший наш друг!',
};

export function solveSwallowCipher(trouble: number): {
  wordIndex: number; // 1..6
  word: string;
  consonants: number;
  meaning: string;
} {
  const wordIndex = trouble <= 0 ? 1 : trouble > 6 ? ((trouble - 1) % 6) + 1 : trouble;
  const word = SWALLOW_CIPHER_WORDS[wordIndex - 1];
  return {
    wordIndex,
    word,
    consonants: countRussianConsonants(word),
    meaning: SWALLOW_WORD_MEANINGS[word] || '',
  };
}

export function solveCarrotMath(playerCount: number): number {
  return Math.max(0, 13 - 3 * playerCount);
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
  weather?: WeatherDef
): string {
  const parity = trouble % 2 === 0 ? 'чётное' : 'нечётное';
  const goodWeather = weather ? isGoodWeather(weather) : true;
  const weatherClass = goodWeather ? 'Хорошая' : 'Тяжёлая';
  const weatherName = weather?.name ?? 'Тёплое солнце';
  const truthRule =
    playerCount <= 2
      ? 'все 3 записки ВРУТ'
      : playerCount === 3
        ? 'правдивы ровно 2 записки'
        : 'правдивы все 3 записки';
  const clockRule =
    color === 'yellow'
      ? 'спешат на 15 минут'
      : color === 'blue'
        ? 'отстают на 10 минут'
        : color === 'green'
          ? 'идут точно'
          : 'спешат на 20 минут';

  return card.promptTemplate
    .replaceAll('{N}', String(playerCount))
    .replaceAll('{TROUBLE}', String(trouble))
    .replaceAll('{PARITY}', parity)
    .replaceAll('{PIG_POS}', trouble % 2 === 0 ? '1-й' : '4-й')
    .replaceAll('{AVVA_POS}', trouble % 2 === 0 ? '1' : '4')
    .replaceAll('{KIKA_POS}', trouble % 2 === 0 ? '1' : '2')
    .replaceAll('{BUMBA_POS}', goodWeather ? 'правее Карудо' : 'левее Карудо')
    .replaceAll('{TRUTH_RULE}', truthRule)
    .replaceAll('{COLOR_RU}', getColorLabelRu(color))
    .replaceAll('{CLOCK_RULE}', clockRule)
    .replaceAll('{WEATHER_NAME}', weatherName)
    .replaceAll('{WEATHER_CLASS}', weatherClass)
    .replaceAll('{BANDAGE_EXTRA}', goodWeather ? '1 запасной' : '2 запасные')
    .replaceAll('{CANDY_TOTAL}', trouble <= 4 ? '16' : '11')
    .replaceAll(
      '{CIPHER_INSTRUCTION}',
      goodWeather ? 'переведите это слово!' : 'покажите жестом и выберите число согласных букв!'
    );
}

export function getNormalizedInitialMischiefIds(rng: () => number = Math.random): number[] {
  return shuffle(
    MISCHIEF_DECK.map((m) => Number(m.id.slice(1))),
    rng
  );
}
