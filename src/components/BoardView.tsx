import { useState } from 'react';
import {
  BookOpen,
  Compass,
  Eye,
  Footprints,
  HelpCircle,
  History,
  KeyRound,
  MessageCircle,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Zap,
} from 'lucide-react';
import { BOARD_CELLS, HERO_MAP, MEDICINES } from '../game/data';
import { getSmartNavigatorHint } from '../game/navigator';
import {
  getAfricaHealedCount,
  getHealablePatientsAtCell,
  getHomeHealedCount,
  getReachableCells,
} from '../game/rules';
import type { GameState, MedicineId, PatientDef } from '../game/types';
import { ClothespinToken } from './CraftIcons';
import { SatchelDiscardModal } from './GameCeremonyModals';
import { SuitcaseDiorama } from './SuitcaseDiorama';

interface BoardViewProps {
  state: GameState;
  stepMode: boolean;
  onToggleStepMode: () => void;
  onMoveToCell: (cellId: number, buddyPlayerId?: number | null) => void;
  onDrawTask: () => void;
  onEndTurn: () => void;
  onUseCouncil: () => void;
  onOpenNotebook: () => void;
  onOpenCheatSheet: () => void;
  onOpenHistory: () => void;
  onOpenKeyMinigame: () => void;
  onOpenBridgeMinigame: () => void;
  onOpenBumbaScout: () => void;
  onOpenCheckpoint: (cellId: 4 | 10 | 11 | 16) => void;
  onDiscardMed: (slotIndex: number) => void;
  onDirectHeal: (patient: PatientDef, useFreeAybolit: boolean, wildcardMed?: MedicineId) => void;
  onStartFinalBlitz: () => void;
  // Sandbox helpers
  onSandboxMoveActive: (cellId: number) => void;
  onSandboxDeltaTrouble: (delta: number) => void;
  onSandboxAddMed: (med: MedicineId) => void;
  onSandboxUnlockAll: () => void;
  onSandboxToggleTyanitolkay: () => void;
  onSandboxTriggerVictory: () => void;
}

export function BoardView({
  state,
  stepMode,
  onToggleStepMode,
  onMoveToCell,
  onDrawTask,
  onEndTurn,
  onUseCouncil,
  onOpenNotebook,
  onOpenCheatSheet,
  onOpenHistory,
  onOpenKeyMinigame,
  onOpenBridgeMinigame,
  onOpenBumbaScout,
  onOpenCheckpoint,
  onDiscardMed,
  onDirectHeal,
  onStartFinalBlitz,
  onSandboxMoveActive,
  onSandboxDeltaTrouble,
  onSandboxAddMed,
  onSandboxUnlockAll,
  onSandboxToggleTyanitolkay,
  onSandboxTriggerVictory,
}: BoardViewProps) {
  const activePlayer = state.players[state.activePlayerIndex];
  const activeHero = HERO_MAP[activePlayer.heroId];
  const currentCell = BOARD_CELLS[activePlayer.position - 1];
  const reachable = stepMode && state.actionsLeft > 0 ? getReachableCells(state, activePlayer) : [];
  const homeHealed = getHomeHealedCount(state);
  const africaHealed = getAfricaHealedCount(state);
  const homeDone = homeHealed >= state.balance.pierPatientsRequired;

  const [pendingStepCell, setPendingStepCell] = useState<number | null>(null);
  const [lionModalPatient, setLionModalPatient] = useState<PatientDef | null>(null);
  const [discardSlot, setDiscardSlot] = useState<{ idx: number; med: MedicineId } | null>(null);
  const [healedToast, setHealedToast] = useState<string | null>(null);

  const sameCellFriends = state.players.filter(
    (p) => p.id !== activePlayer.id && p.position === activePlayer.position
  );

  const canTakeBuddyPrompt =
    state.playerCount >= 3 &&
    sameCellFriends.length > 0 &&
    !(activePlayer.heroId === 'crocodile' && activePlayer.position >= 4 && activePlayer.position <= 8);

  const handleCellClick = (cellId: number) => {
    if (stepMode && reachable.includes(cellId)) {
      if (canTakeBuddyPrompt) {
        setPendingStepCell(cellId);
      } else {
        onMoveToCell(cellId, null);
      }
    }
  };

  const troubleMax = state.balance.troubleMax;
  // Position clothespin over exact active circle (1..max or 0..max)
  const troublePct = ((state.trouble + 0.5) / (troubleMax + 1)) * 100;

  const healableMap = new Map(
    getHealablePatientsAtCell(state, activePlayer).map((entry) => [entry.patient.id, entry])
  );

  // Show only active stage patients + bonus Lion Cub in one sleek strip
  const stagePatients: PatientDef[] = !homeDone
    ? [...state.homePatients, state.lionPatient]
    : [...state.africaPatients, state.lionPatient];

  const canUseBumbaScout =
    activePlayer.heroId === 'bumba' &&
    activePlayer.bumbaScoutedTurn !== state.turnNumber;
  const canFinishBlitz =
    state.hasTyanitolkay && state.players.every((p) => p.position === 16);

  const triggerHeal = (patient: PatientDef, useFreeAybolit: boolean, wildcardMed?: MedicineId) => {
    onDirectHeal(patient, useFreeAybolit, wildcardMed);
    setHealedToast(`${patient.emoji} ${patient.name} — Здоров!`);
    window.setTimeout(() => setHealedToast(null), 1500);
  };

  const handlePatientBadgeClick = (patient: PatientDef) => {
    const info = healableMap.get(patient.id);
    if (!info) return;
    if (info.canFreeHeal && !info.hasMeds) {
      triggerHeal(patient, true);
      return;
    }
    if (patient.isWildcard && info.hasMeds) {
      if (state.satchel.length === 1) {
        triggerHeal(patient, false, state.satchel[0]);
      } else {
        setLionModalPatient(patient);
      }
      return;
    }
    if (info.hasMeds) {
      triggerHeal(patient, false);
      return;
    }
    if (info.canFreeHeal) {
      triggerHeal(patient, true);
    }
  };

  const navHint = getSmartNavigatorHint(state, activePlayer);
  const navToneCls =
    navHint.tone === 'success'
      ? 'bg-[#E6F4EB] border-[#3C8D5B] text-[#173A24]'
      : navHint.tone === 'warn'
        ? 'bg-[#FDF3DF] border-[#D9A74A] text-[#5C3A14]'
        : navHint.tone === 'action'
          ? 'bg-[#FDECEA] border-[#C93F32]/70 text-[#7D2219]'
          : 'bg-[#F5ECD7] border-[#C9AE83] text-[#4A3621]';

  return (
    <div className="max-w-5xl mx-auto px-2.5 sm:px-4 pt-1 pb-28 lg:pb-[66px] space-y-1.5">
      {/* ================= TIER 1: КРЫШКА ЧЕМОДАНА ================= */}
      <section className="cardboard-surface rounded-3xl px-3 py-1.5 sm:px-4 sm:py-1.5">
        {/* Trouble Meter on twine rope with wooden clothespin */}
        <div className="relative flex items-center justify-between gap-2 mb-0.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="bg-[#FFFBF0] border border-[#9C7D53] rounded-md px-2 py-0.5 text-[10px] sm:text-xs font-extrabold text-[#3B2A1A] shadow-sm whitespace-nowrap">
              ШКАЛА БЕДЫ
            </span>
            <span className="text-[11px] sm:text-xs font-extrabold text-[#3B2A1A] tabular-nums">
              {state.trouble} из {troubleMax}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#3B2A1A] whitespace-nowrap">
            <span>
              {homeDone
                ? `В Африке вылечено: ${africaHealed} из ${state.africaPatients.length}`
                : `Дома вылечено: ${homeHealed} из ${state.balance.pierPatientsRequired}`}
            </span>
            {state.hasTyanitolkay && (
              <span className="bg-[#E6F6EC] border border-[#2F7A49] text-[#173A24] rounded-md px-1.5 py-0.5 text-[10px] font-extrabold">
                🦙 Тянитолкай
              </span>
            )}
          </div>
        </div>

        <div className="relative pt-3.5 pb-0.5 px-0.5">
          {/* Twine rope behind circles */}
          <div
            className="absolute left-3 right-3 top-[25px] sm:top-[27px] h-[2px] bg-[#6E4A27]/65 rounded-full pointer-events-none"
            aria-hidden="true"
          />
          {/* Animated wooden clothespin */}
          <div
            className="absolute top-0 z-20 -translate-x-1/2 transition-all duration-500 ease-out pointer-events-none"
            style={{ left: `calc(2px + ${troublePct / 100} * (100% - 4px))` }}
            aria-hidden="true"
          >
            <ClothespinToken className="w-4 h-5 sm:w-4 sm:h-6 drop-shadow" />
          </div>

          <div
            className="grid gap-1 relative z-10"
            style={{ gridTemplateColumns: `repeat(${troubleMax + 1}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: troubleMax + 1 }, (_, num) => {
              const isActive = num === state.trouble;
              let bg = 'bg-[#EED9B3] text-[#3B2A1A] border-[#9E784B]';
              if (num >= 11) bg = 'bg-[#D64032] text-[#FFF8EA] border-[#7D2219]';
              else if (num >= 8) bg = 'bg-[#E77F24] text-[#3B2A1A] border-[#9A4E0C]';
              return (
                <div key={num} className="flex justify-center">
                  <div
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-extrabold tabular-nums border-2 shadow-sm transition-transform ${bg} ${
                      isActive ? 'scale-112 ring-2 ring-[#FFF8EA]' : 'opacity-95'
                    }`}
                  >
                    {num}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Satchel 4 white felt circles + compact chips */}
        <div className="mt-1 pt-1 border-t border-dashed border-[#6E4A27]/35 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="bg-[#FFFBF0] border border-[#9C7D53] rounded-md px-1.5 py-0.5 text-[10px] font-extrabold text-[#3B2A1A] shadow-sm whitespace-nowrap">
              САКВОЯЖ
            </span>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: 4 }, (_, slotIdx) => {
                const medId = state.satchel[slotIdx];
                const med = medId ? MEDICINES[medId] : null;
                return med && medId ? (
                  <button
                    key={slotIdx}
                    type="button"
                    title={`${med.name} — нажмите, чтобы сбросить`}
                    aria-label={`${med.name}: сбросить`}
                    onClick={() => setDiscardSlot({ idx: slotIdx, med: medId })}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border-2 bg-[#FFFDF8] border-[#7A5833] shadow-sm hover:border-[#C93F32] hover:scale-105 active:scale-95 transition cursor-pointer"
                  >
                    <span className="text-base sm:text-lg leading-none" aria-hidden="true">
                      {med.emoji}
                    </span>
                  </button>
                ) : (
                  <div
                    key={slotIdx}
                    title="Пустая лунка"
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border-2 bg-[#F3EDE0]/85 border-dashed border-[#8E714B]/60"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#BFA682]/60" aria-hidden="true" />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="rounded-xl bg-[#FFFBF0]/95 border border-[#9C7D53] px-2 py-1 text-[11px] font-extrabold text-[#3B2A1A] flex items-center gap-1 shadow-sm whitespace-nowrap"
              title={state.weather.effect}
            >
              <span aria-hidden="true">{state.weather.emoji}</span>
              <span className="hidden sm:inline">{state.weather.name}</span>
            </span>

            <button
              type="button"
              onClick={onUseCouncil}
              disabled={state.councilTokens <= 0 || state.councilActiveThisTurn}
              className={`rounded-xl px-2.5 py-1 text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap min-h-[34px] border cursor-pointer transition shadow-sm ${
                state.councilActiveThisTurn
                  ? 'bg-[#3C8D5B] text-white border-[#1F4F31]'
                  : state.councilTokens > 0
                    ? 'bg-[#F2C94C] text-[#3B2A1A] border-[#8F6A10] hover:brightness-105'
                    : 'bg-[#EADBC0]/65 text-[#7A6247] border-[#9C7D53]/40 cursor-not-allowed'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {state.councilActiveThisTurn ? 'Совещание!' : `Совещание (${state.councilTokens})`}
            </button>

            <button
              type="button"
              onClick={onOpenNotebook}
              className="rounded-xl bg-[#FFFBF0] text-[#3B2A1A] hover:bg-[#F5EBD6] border border-[#9C7D53] px-2.5 py-1 text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap min-h-[34px] cursor-pointer shadow-sm"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#8C5A32]" />
              Улики ({state.revealedClues.length}/5)
            </button>

            <button
              type="button"
              onClick={onOpenCheatSheet}
              className="rounded-xl bg-[#FFFBF0] text-[#3B2A1A] hover:bg-[#F5EBD6] border border-[#9C7D53] px-2.5 py-1 text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap min-h-[34px] cursor-pointer shadow-sm"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#8C5A32]" />
              Памятка
            </button>
          </div>
        </div>
      </section>

      {/* ================= TIER 2: ЖИВАЯ SVG-ДИОРАМА + ПОЛОСА ПАЦИЕНТОВ ================= */}
      <SuitcaseDiorama
        state={state}
        reachableCells={reachable}
        onCellClick={handleCellClick}
        onOpenNotebook={onOpenNotebook}
        onOpenKeyMinigame={onOpenKeyMinigame}
        onOpenBridgeMinigame={onOpenBridgeMinigame}
        onOpenCheckpoint={onOpenCheckpoint}
      />

      {/* Compact Horizontal Patients Strip (clickable to heal right away!) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        <span className="text-[11px] font-extrabold text-[#6E553B] whitespace-nowrap shrink-0 pl-1">
          {homeDone ? 'Пациенты в Африке:' : 'Пациенты дома:'}
        </span>
        {stagePatients.map((patient) => {
          const healed = state.healedPatientIds.includes(patient.id);
          const info = healableMap.get(patient.id);
          const canHealNow = Boolean(!healed && info && (info.hasMeds || info.canFreeHeal));

          return (
            <button
              key={patient.id}
              type="button"
              disabled={!canHealNow}
              onClick={() => handlePatientBadgeClick(patient)}
              className={`shrink-0 rounded-2xl px-2.5 py-1 border-2 flex items-center gap-2 transition text-left min-h-[38px] sm:min-h-[40px] ${
                healed
                  ? 'bg-[#E6F4EB] border-[#3C8D5B] text-[#173A24] cursor-default'
                  : canHealNow
                    ? 'bg-[#E6F9EC] border-[#2F7A49] animate-heal-ready cursor-pointer active:scale-95'
                    : 'bg-[#FFF8EA] border-[#C9AE83] text-[#3B2A1A] cursor-default'
              }`}
            >
              <span className="text-xl leading-none" aria-hidden="true">
                {patient.emoji}
              </span>
              <div className="leading-tight">
                <p className="text-[11px] font-extrabold whitespace-nowrap">{patient.name}</p>
                {healed ? (
                  <p className="text-[10px] font-extrabold text-[#2F7A49] animate-stamp">
                    Здоров!
                  </p>
                ) : patient.isWildcard ? (
                  <p className="text-[10px] font-bold text-[#2F7A49] whitespace-nowrap">
                    {canHealNow ? 'Лечить! (−2)' : '1 любое лекарство · клетка 12'}
                  </p>
                ) : (
                  <div className="flex items-center gap-0.5 text-[11px]">
                    {patient.needs.map((med, i) => (
                      <span key={`${med}-${i}`} title={MEDICINES[med].name}>
                        {MEDICINES[med].emoji}
                      </span>
                    ))}
                    {canHealNow && (
                      <span className="ml-1 rounded-md bg-[#2F7A49] text-white px-1.5 py-0.5 text-[9.5px] font-extrabold whitespace-nowrap">
                        {info?.canFreeHeal && !info.hasMeds ? 'Дар!' : 'Лечить! (1⚡)'}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* ================= TIER 3: НИЖНЯЯ ПАНЕЛЬ АКТИВНОГО ХОДА ================= */}
      <section className="stitched-card rounded-3xl px-3.5 py-2 sm:px-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          {/* Active Hero compact identity */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-2xl shrink-0 border-2 shadow-sm"
              style={{ backgroundColor: activeHero.accent, borderColor: activeHero.color }}
              aria-hidden="true"
            >
              {activeHero.emoji}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#3B2A1A] truncate">
                <span className="truncate">{activePlayer.name}</span>
                <span className="text-[#8C5A32]">·</span>
                <span className="truncate text-[#6E553B] font-bold">{activeHero.shortName}</span>
                <span className="text-[#8C5A32]">·</span>
                <span className="text-[#6E553B] font-bold whitespace-nowrap">
                  клетка {activePlayer.position} ({currentCell.shortTitle})
                </span>
              </div>
              <p className="text-[11px] text-[#6E553B] truncate">
                {activeHero.powerShort}
              </p>
            </div>
            {/* Energy Bolts */}
            <div className="flex items-center gap-0.5 px-2 py-1.5 rounded-xl bg-[#EADBC0] border border-[#C9AE83] shrink-0">
              {[0, 1].map((i) => (
                <Zap
                  key={i}
                  className={`w-4 h-4 transition-all ${
                    i < state.actionsLeft
                      ? 'text-[#D97706] fill-[#FBBF24] scale-110'
                      : 'text-[#B59B78] opacity-40'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* 3 Primary Turn Buttons */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={state.actionsLeft <= 0}
              onClick={() => {
                setPendingStepCell(null);
                onToggleStepMode();
              }}
              className={`flex-1 sm:flex-initial rounded-xl px-3.5 py-2 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px] border-2 transition whitespace-nowrap ${
                stepMode && state.actionsLeft > 0
                  ? 'bg-[#F2C94C] text-[#3B2A1A] border-[#7A5618] shadow-[0_2px_0_#7A5618]'
                  : 'btn-secondary-craft'
              } ${state.actionsLeft <= 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <Footprints className="w-4 h-4" />
              {stepMode ? 'Куда?' : 'ШАГ'}
            </button>

            <button
              type="button"
              disabled={state.actionsLeft <= 0}
              onClick={() => {
                setPendingStepCell(null);
                onDrawTask();
              }}
              className="flex-1 sm:flex-initial btn-primary-craft rounded-xl px-3.5 py-2 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              ДЕЛО
            </button>

            <button
              type="button"
              onClick={() => {
                setPendingStepCell(null);
                onEndTurn();
              }}
              className={`flex-1 sm:flex-initial rounded-xl px-3.5 py-2 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px] whitespace-nowrap ${
                state.actionsLeft === 0 ? 'btn-emerald-craft' : 'btn-secondary-craft'
              }`}
            >
              <SkipForward className="w-4 h-4" />
              Конец хода
            </button>
          </div>
        </div>

        {/* Smart Navigator one-line contextual hint */}
        <div
          className={`mt-1.5 rounded-xl border px-2.5 py-1 flex items-start gap-2 text-[11px] sm:text-xs font-bold leading-snug ${navToneCls}`}
          role="status"
        >
          <span className="shrink-0 text-sm leading-none mt-0.5" aria-hidden="true">
            {navHint.icon}
          </span>
          <span>{navHint.text}</span>
        </div>

        {/* Contextual special buttons (only shown when actually usable!) */}
        {(canUseBumbaScout ||
          (activePlayer.position === 10 && !state.keyStolen) ||
          (activePlayer.position === 11 && !state.bridgeCrossed) ||
          canFinishBlitz) && (
          <div className="mt-2 pt-2 border-t border-dashed border-[#C9AE83] flex flex-wrap gap-1.5">
            {canUseBumbaScout && (
              <button
                type="button"
                onClick={onOpenBumbaScout}
                className="btn-secondary-craft rounded-xl px-3 py-1.5 text-xs font-bold flex items-center gap-1 cursor-pointer min-h-[38px]"
              >
                <Eye className="w-3.5 h-3.5 text-[#6C548E]" />
                Разведка Бумбы
              </button>
            )}
            {activePlayer.position === 10 && !state.keyStolen && (
              <button
                type="button"
                onClick={onOpenKeyMinigame}
                className="btn-emerald-craft rounded-xl px-3 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer min-h-[38px]"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Добыть ключ!
              </button>
            )}
            {activePlayer.position === 11 && !state.bridgeCrossed && (
              <button
                type="button"
                onClick={onOpenBridgeMinigame}
                className="btn-emerald-craft rounded-xl px-3 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer min-h-[38px]"
              >
                <Compass className="w-3.5 h-3.5" />
                {activePlayer.heroId === 'chichi' ? 'Мост Чичи (сразу!)' : 'Построить мост!'}
              </button>
            )}
            {canFinishBlitz && (
              <button
                type="button"
                onClick={onStartFinalBlitz}
                className="btn-emerald-craft rounded-xl px-3 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer min-h-[38px] animate-target-ring"
              >
                Финальный блиц!
              </button>
            )}
          </div>
        )}

        {/* Inline Buddy Hitchhiker Prompt */}
        {pendingStepCell !== null && (
          <div className="mt-2.5 rounded-2xl bg-[#FDF3DF] border-2 border-[#D9A74A] p-2.5">
            <p className="text-xs font-extrabold text-[#3B2A1A] mb-1.5">
              Взять 1 попутчика на пуговицу №{pendingStepCell}?
            </p>
            <div className="flex flex-wrap gap-1.5">
              {sameCellFriends.map((friend) => (
                <button
                  key={friend.id}
                  type="button"
                  onClick={() => {
                    onMoveToCell(pendingStepCell, friend.id);
                    setPendingStepCell(null);
                  }}
                  className="btn-emerald-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                >
                  {HERO_MAP[friend.heroId].emoji} {friend.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  onMoveToCell(pendingStepCell, null);
                  setPendingStepCell(null);
                }}
                className="btn-secondary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer"
              >
                Один
              </button>
              <button
                type="button"
                onClick={() => setPendingStepCell(null)}
                className="text-xs font-bold text-[#6E553B] underline px-1.5 cursor-pointer"
              >
                Отмена
              </button>
            </div>
          </div>
        )}

        {/* Single-line clickable event ribbon */}
        <button
          type="button"
          onClick={onOpenHistory}
          className="mt-1.5 w-full text-left rounded-xl bg-[#F5ECD7] hover:bg-[#EDE0C6] border border-[#DFC9A4] px-2.5 py-1 flex items-center justify-between gap-2 text-[11px] font-semibold text-[#5E462F] cursor-pointer transition"
          aria-label="Открыть историю ходов"
        >
          <span className="truncate">{state.lastEventLog}</span>
          <History className="w-3.5 h-3.5 shrink-0 text-[#8C5A32]" />
        </button>
      </section>

      {/* Lion cub medicine picker mini modal */}
      {lionModalPatient && (
        <div className="fixed inset-0 z-50 bg-[#2A1D12]/65 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" className="stitched-card rounded-3xl w-full max-w-sm p-5 text-center animate-card-reveal">
            <p className="text-3xl mb-1">{lionModalPatient.emoji}</p>
            <h3 className="font-display text-lg font-extrabold text-[#3B2A1A]">
              Чем вылечить Львёнка?
            </h3>
            <p className="text-xs text-[#6E553B] mt-1 mb-3">
              Выберите 1 любое лекарство из Саквояжа (Беда −2):
            </p>
            <div className="flex flex-wrap justify-center gap-2 mb-3">
              {state.satchel.map((med, i) => (
                <button
                  key={`${med}-${i}`}
                  type="button"
                  onClick={() => {
                    triggerHeal(lionModalPatient, false, med);
                    setLionModalPatient(null);
                  }}
                  className="btn-emerald-craft rounded-xl px-3 py-2 text-xs font-extrabold cursor-pointer"
                >
                  {MEDICINES[med].emoji} {MEDICINES[med].name}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setLionModalPatient(null)}
              className="text-xs font-bold text-[#8C5A32] underline cursor-pointer"
            >
              Отмена
            </button>
          </div>
        </div>
      )}

      {/* Discard confirmation modal when tapping a satchel medicine */}
      {discardSlot && (
        <SatchelDiscardModal
          med={discardSlot.med}
          slotIndex={discardSlot.idx}
          onConfirm={(idx) => {
            onDiscardMed(idx);
            setDiscardSlot(null);
          }}
          onCancel={() => setDiscardSlot(null)}
        />
      )}

      {/* Crisp green "Здоров!" stamp toast */}
      {healedToast && (
        <div className="fixed inset-x-0 top-16 z-50 flex justify-center pointer-events-none px-4">
          <div className="bg-[#2F7A49] text-[#FFF8EA] border-2 border-[#FFF8EA] rounded-2xl px-4 py-2 font-display text-base font-extrabold shadow-xl animate-stamp">
            ✅ {healedToast}
          </div>
        </div>
      )}

      {/* Optional Author Sandbox Panel */}
      {state.sandboxMode && (
        <section className="rounded-3xl border-2 border-dashed border-[#6C548E] bg-[#F4F0FA] p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xs font-extrabold text-[#4B366B] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              Песочница (тест баланса и мини-игр)
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => onSandboxMoveActive(4)} className="btn-secondary-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">→ Пристань</button>
            <button type="button" onClick={() => onSandboxMoveActive(10)} className="btn-secondary-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">→ Ключ</button>
            <button type="button" onClick={() => onSandboxMoveActive(11)} className="btn-secondary-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">→ Мост</button>
            <button type="button" onClick={() => onSandboxMoveActive(12)} className="btn-secondary-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">→ Львёнок</button>
            <button type="button" onClick={() => onSandboxMoveActive(16)} className="btn-secondary-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">→ Финиш</button>
            <button type="button" onClick={() => onSandboxDeltaTrouble(-1)} className="btn-secondary-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">Беда −1</button>
            <button type="button" onClick={() => onSandboxDeltaTrouble(1)} className="btn-secondary-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">Беда +1</button>
            <button type="button" onClick={() => onSandboxAddMed('drops')} className="btn-secondary-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">+💧</button>
            <button type="button" onClick={() => onSandboxAddMed('bandage')} className="btn-secondary-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">+🩹</button>
            <button type="button" onClick={() => onSandboxAddMed('instrument')} className="btn-secondary-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">+👓</button>
            <button type="button" onClick={() => onSandboxAddMed('mustard')} className="btn-secondary-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">+🔥</button>
            <button type="button" onClick={onSandboxUnlockAll} className="btn-emerald-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">Открыть КПП</button>
            <button type="button" onClick={onSandboxToggleTyanitolkay} className="btn-secondary-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">Тянитолкай</button>
            <button type="button" onClick={onSandboxTriggerVictory} className="btn-primary-craft rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer">Тест Победы</button>
          </div>
        </section>
      )}
    </div>
  );
}
