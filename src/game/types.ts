export type HeroId = 'aybolit' | 'karudo' | 'crocodile' | 'avva' | 'chichi' | 'bumba';

export type MedicineId = 'instrument' | 'drops' | 'bandage' | 'mustard';

export type ButtonColor = 'green' | 'blue' | 'yellow' | 'red';

export type ZoneType = 'home' | 'sea' | 'shore' | 'jungle' | 'finish';

export type HideoutId =
  | 'pillow'
  | 'boot'
  | 'barrel'
  | 'chandelier'
  | 'cage'
  | 'bag';

export type AppScreen = 'setup' | 'play' | 'reference' | 'rules';

export type GamePhase =
  | 'playing'
  | 'final_blitz'
  | 'victory'
  | 'defeat';

export interface HeroDef {
  id: HeroId;
  name: string;
  shortName: string;
  roleTitle: string;
  color: string;
  accent: string;
  powerShort: string;
  powerDetail: string;
  passiveTitle: string;
  passiveDesc: string;
  superTitle: string;
  superDesc: string;
  emoji: string;
}

export interface MedicineDef {
  id: MedicineId;
  name: string;
  shortName: string;
  emoji: string;
  color: string;
  bg: string;
}

export interface CellDef {
  id: number; // 1..16
  title: string;
  shortTitle: string;
  color: ButtonColor;
  zone: ZoneType;
  isCheckpoint?: boolean;
  checkpointKind?: 'pier' | 'key' | 'bridge' | 'finish';
  description: string;
}

export interface PatientDef {
  id: string;
  name: string;
  emoji: string;
  zone: 'home' | 'lion' | 'africa';
  needs: MedicineId[]; // 2 for home/africa, 0 for wildcard Lion
  isWildcard?: boolean;
  ailment: string;
  healedQuote: string;
}

export interface WeatherDef {
  id: string;
  name: string;
  emoji: string;
  effect: string;
  ruleTag: 'rainbow' | 'wind' | 'sun' | 'rain' | 'mist';
}

export interface MischiefDef {
  id: string;
  title: string;
  text: string;
  zoneTexts?: {
    home: string;
    sea: string;
    africa: string;
  };
  troubleDelta: number;
  choiceDropMedicine?: boolean;
  dropMedicineTroubleAlt?: number;
  shieldBy?: 'avva' | 'crocodile';
  shieldHomeOnly?: boolean;
  goodEvent?: boolean;
  rewardMedicine?: boolean;
  kind: 'barmaley' | 'bandit' | 'organ' | 'storm' | 'helper' | 'trick';
}

export interface HideoutDef {
  id: HideoutId;
  name: string;
  emoji: string;
  clueText: string;
}

export type TaskKind =
  | 'boxes_logic'
  | 'queue_order'
  | 'clock_logic'
  | 'cabins_order'
  | 'swallow_cipher'
  | 'choice'
  | 'number_input'
  | 'cargo_math'
  | 'sort_ship'
  | 'timer_blitz'
  | 'fix_errors';

export interface TaskCardDef {
  id: number;
  block: 'A' | 'B' | 'C';
  blockTitle: string;
  title: string;
  kind: TaskKind;
  promptTemplate: string; // Supports {N}, {TROUBLE}, {COLOR}, {MED_COUNT}
  hint?: string;
  options?: { id: string; label: string }[];
  correctOptionId?: string;
  correctOptionIds?: string[]; // multiple valid
  correctNumber?: number;
  timerSeconds?: number;
  pantomimeScenes?: string[];
  explanation: string;
  printAnswers?: string;
  sortItems?: { id: string; label: string; emoji: string; bucket: 'self' | 'croc' }[];
  errorOptions?: { id: string; label: string; isError: boolean }[];
}

export interface PlayerState {
  id: number;
  name: string;
  heroId: HeroId;
  position: number; // 1..16
  superUsed: boolean;
  aybolitFreeHealUsed: boolean;
  karudoFreeKeyUsed: boolean;
  bumbaScoutedTurn: number;
}

export interface BalanceConfig {
  playerCount: number;
  troubleMax: number;
  troubleStart: number;
  startMedicines: number;
  pierPatientsRequired: number;
  pierMedicinesRequired: number;
  africaPatientsCount: number;
  councilTokensStart: number;
  bridgeLinks: number;
}

export interface GameStats {
  wins: number;
  losses: number;
  totalGames: number;
  bestTroubleRemaining: number | null;
}

export interface PlaytestEntry {
  id: string;
  dateIso: string;
  playerCount: number;
  weatherName: string;
  heroes: HeroId[];
  outcome: 'victory' | 'defeat';
  finalTrouble: number;
  troubleMax: number;
  turns: number;
  urgentDashesUsed: number;
  wrongTaskAnswers: number;
}

export interface ActiveTaskState {
  card: TaskCardDef;
  cellId: number;
  cellColor: ButtonColor;
  troubleSnapshot: number;
  playerCountSnapshot: number;
  pantomimeScene?: string;
  answered: boolean;
  passed: boolean | null;
  rewardQuota: number; // 1 normal, 2 on first Garden (cell 2) success
  rewardClaimedCount: number;
  rewardClaimed: boolean;
  aybolitRetryUsed?: boolean;
  aybolitRetryHint?: string;
}

export interface GameState {
  phase: GamePhase;
  playerCount: number;
  balance: BalanceConfig;
  players: PlayerState[];
  activePlayerIndex: number;
  turnNumber: number;
  actionsLeft: number;
  urgentDashUsedThisTurn: boolean;
  urgentDashesUsedTotal: number;
  wrongTaskAnswersTotal: number;
  trouble: number;
  satchel: MedicineId[]; // max 4
  councilTokens: number;
  councilActiveThisTurn: boolean;
  weather: WeatherDef;
  homePatients: PatientDef[];
  africaPatients: PatientDef[];
  lionPatient: PatientDef;
  healedPatientIds: string[];
  secretHideout: HideoutId;
  clueDeck: HideoutId[];
  revealedClues: HideoutId[];
  keySolved: boolean;
  keyStolen: boolean;
  bridgeCrossed: boolean;
  hasTyanitolkay: boolean;
  cell3HealUsed: boolean;
  gardenFirstHarvestDone: boolean;
  blueBonusCollectedCells: number[];
  taskDeckIds: number[];
  taskDiscardIds: number[];
  mischiefDeckIds: number[];
  mischiefDiscardIds: number[];
  lastMischief: MischiefDef | null;
  lastEventLog: string;
  eventLog: string[];
  sandboxMode: boolean;
  statsRecorded: boolean;
}

export const STORAGE_GAME_KEY = 'malakucha_game_state_v2';
export const STORAGE_STATS_KEY = 'malakucha_stats_v1';
export const STORAGE_SOUND_KEY = 'malakucha_sound_enabled_v1';
export const STORAGE_DRAFT_SETUP_KEY = 'malakucha_setup_draft_v1';
export const STORAGE_SEEN_TASKS_KEY = 'malakucha_seen_tasks_v1';
export const STORAGE_PLAYTEST_LOG_KEY = 'malakucha_playtest_log_v1';
