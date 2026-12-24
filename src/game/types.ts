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
  needs: MedicineId[]; // 2 for home/africa, 1 wildcard ('any') handled specially for lion
  isWildcard?: boolean;
  ailment: string;
  healedQuote: string;
}

export interface WeatherDef {
  id: string;
  name: string;
  emoji: string;
  effect: string;
  ruleTag: 'calm' | 'wind' | 'sun' | 'rain' | 'mist';
}

export interface MischiefDef {
  id: string;
  title: string;
  text: string;
  troubleDelta: number;
  choiceDropMedicine?: boolean;
  dropMedicineTroubleAlt?: number;
  shieldBy?: 'avva' | 'crocodile';
  goodEvent?: boolean;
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
  sortItems?: { id: string; label: string; emoji: string; bucket: 'self' | 'croc' }[];
  errorOptions?: { id: string; label: string; isError: boolean }[];
}

export interface PlayerState {
  id: number;
  name: string;
  heroId: HeroId;
  position: number; // 1..16
  aybolitFreeHealUsed: boolean;
  karudoFreeKeyUsed: boolean;
  avvaSwapUsedStage: number; // tracks stage/zone 0,1,2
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

export interface ActiveTaskState {
  card: TaskCardDef;
  cellColor: ButtonColor;
  troubleSnapshot: number;
  playerCountSnapshot: number;
  pantomimeScene?: string;
  answered: boolean;
  passed: boolean | null;
  rewardClaimed: boolean;
}

export interface GameState {
  phase: GamePhase;
  playerCount: number;
  balance: BalanceConfig;
  players: PlayerState[];
  activePlayerIndex: number;
  turnNumber: number;
  actionsLeft: number;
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

export const STORAGE_GAME_KEY = 'malakucha_game_state_v1';
export const STORAGE_STATS_KEY = 'malakucha_stats_v1';
export const STORAGE_SOUND_KEY = 'malakucha_sound_enabled_v1';
export const STORAGE_DRAFT_SETUP_KEY = 'malakucha_setup_draft_v1';
