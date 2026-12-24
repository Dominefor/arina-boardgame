import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Eye,
  Footprints,
  HelpCircle,
  KeyRound,
  Lock,
  MessageCircle,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Zap,
} from 'lucide-react';
import { BOARD_CELLS, HERO_MAP, MEDICINES } from '../game/data';
import {
  getAfricaHealedCount,
  getHealablePatientsAtCell,
  getHomeHealedCount,
  getPlayerStage,
  getReachableCells,
  isPierUnlocked,
} from '../game/rules';
import type { GameState, MedicineId, PatientDef, PlayerState } from '../game/types';
import { ClothespinToken, SewingButtonFace } from './CraftIcons';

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
  onOpenKeyMinigame: () => void;
  onOpenBridgeMinigame: () => void;
  onOpenBumbaScout: () => void;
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
  onOpenKeyMinigame,
  onOpenBridgeMinigame,
  onOpenBumbaScout,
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
  const pierOpen = isPierUnlocked(state);

  const [pendingStepCell, setPendingStepCell] = useState<number | null>(null);
  const [selectedCellInfo, setSelectedCellInfo] = useState<number | null>(null);
  const [lionWildcardMed, setLionWildcardMed] = useState<MedicineId | null>(null);

  const sameCellFriends = state.players.filter(
    (p) => p.id !== activePlayer.id && p.position === activePlayer.position
  );

  const canTakeBuddyPrompt =
    state.playerCount >= 3 &&
    sameCellFriends.length > 0 &&
    !(activePlayer.heroId === 'crocodile' && activePlayer.position >= 4 && activePlayer.position <= 8);

  const handleButtonClick = (cellId: number) => {
    if (stepMode && reachable.includes(cellId)) {
      if (canTakeBuddyPrompt) {
        setPendingStepCell(cellId);
      } else {
        onMoveToCell(cellId, null);
      }
      return;
    }
    setSelectedCellInfo(selectedCellInfo === cellId ? null : cellId);
  };

  const troubleMax = state.balance.troubleMax;
  const troublePct = ((state.trouble + 0.5) / (troubleMax + 1)) * 100;

  const healableHere = getHealablePatientsAtCell(state, activePlayer);
  const canUseBumbaScout =
    activePlayer.heroId === 'bumba' &&
    activePlayer.bumbaScoutedTurn !== state.turnNumber;
  const canFinishBlitz =
    state.hasTyanitolkay && state.players.every((p) => p.position === 16);

  const stage = getPlayerStage(activePlayer.position);
  const showSandbox = state.sandboxMode;

  const zoneBgClass = (zone: string) => {
    if (zone === 'home') return 'bg-[#3F7A4D]';
    if (zone === 'sea') return 'bg-[#2D6F9E]';
    if (zone === 'shore') return 'bg-[#C4963D]';
    if (zone === 'jungle') return 'bg-[#2C6440]';
    return 'bg-[#8E352B]';
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-5 pt-3 pb-28 space-y-4">
      {/* Top Lid: Trouble Meter, Satchel, Weather, Council, Notebook, Cheat Sheet */}
      <section className="leather-panel rounded-3xl p-3 sm:p-4 text-[#FFF8EA]">
        <div className="leather-trim-stitch rounded-2xl p-3 space-y-3">
          {/* Trouble Meter with animated wooden clothespin */}
          <div>
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-[#F5DEC0]">Шкала Беды Бармалея</span>
              <span className="tabular-nums text-sm font-extrabold">
                {state.trouble} / {troubleMax}
              </span>
            </div>
            <div className="relative pt-6 pb-1 px-1">
              {/* Animated wooden clothespin */}
              <div
                className="absolute top-0 z-20 -translate-x-1/2 transition-all duration-500 ease-out pointer-events-none"
                style={{ left: `calc(4px + ${troublePct / 100} * (100% - 8px))` }}
                aria-hidden="true"
              >
                <ClothespinToken className="w-5 h-7 drop-shadow" />
              </div>

              <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${troubleMax + 1}, minmax(0, 1fr))` }}>
                {Array.from({ length: troubleMax + 1 }, (_, num) => {
                  const isActive = num === state.trouble;
                  let bg = 'bg-[#EADBC0] text-[#3B2A1A]';
                  if (num >= 11) bg = 'bg-[#C93F32] text-[#FFF8EA]';
                  else if (num >= 8) bg = 'bg-[#DF7E2E] text-[#FFF8EA]';
                  return (
                    <div
                      key={num}
                      className={`h-7 sm:h-8 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-extrabold tabular-nums border transition-transform ${bg} ${
                        isActive ? 'scale-110 ring-2 ring-[#FFF8EA] border-[#3B2A1A]' : 'border-[#5A371C]/35 opacity-85'
                      }`}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 2: Satchel + Utilities */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 pt-1 border-t border-[#FFF8EA]/15">
            {/* 4-Slot Satchel */}
            <div className="lg:col-span-5 flex items-center gap-2">
              <span className="text-xs font-bold text-[#F5DEC0] whitespace-nowrap">
                Саквояж ({state.satchel.length}/4):
              </span>
              <div className="grid grid-cols-4 gap-1.5 flex-1">
                {Array.from({ length: 4 }, (_, slotIdx) => {
                  const medId = state.satchel[slotIdx];
                  const med = medId ? MEDICINES[medId] : null;
                  return (
                    <div
                      key={slotIdx}
                      title={med ? med.name : 'Пустая лунка'}
                      className={`h-10 rounded-xl flex flex-col items-center justify-center border-2 text-center ${
                        med
                          ? 'bg-[#FFF8EA] text-[#3B2A1A] border-[#D9A74A] shadow-inner'
                          : 'bg-[#5A371C]/45 text-[#F5DEC0]/50 border-dashed border-[#E8CCA0]/35'
                      }`}
                    >
                      {med ? (
                        <span className="text-lg leading-none" aria-label={med.name}>
                          {med.emoji}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold">—</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Weather & Action Buttons */}
            <div className="lg:col-span-7 flex flex-wrap items-center justify-between sm:justify-end gap-1.5">
              <div
                className="flex items-center gap-1.5 rounded-xl bg-[#5A371C]/50 px-2.5 py-1.5 text-xs border border-[#E8CCA0]/25"
                title={state.weather.effect}
              >
                <span className="text-base leading-none" aria-hidden="true">
                  {state.weather.emoji}
                </span>
                <span className="font-bold whitespace-nowrap">{state.weather.name}</span>
              </div>

              <button
                type="button"
                onClick={onUseCouncil}
                disabled={state.councilTokens <= 0 || state.councilActiveThisTurn}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-bold flex items-center gap-1 whitespace-nowrap min-h-[38px] border cursor-pointer transition ${
                  state.councilActiveThisTurn
                    ? 'bg-[#3C8D5B] text-white border-[#1F4F31]'
                    : state.councilTokens > 0
                      ? 'bg-[#D9A74A] text-[#3B2A1A] border-[#7A5618] hover:brightness-105'
                      : 'bg-[#5A371C]/40 text-[#F5DEC0]/50 border-transparent cursor-not-allowed'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {state.councilActiveThisTurn
                  ? 'Совещание!'
                  : `Совещание (${state.councilTokens})`}
              </button>

              <button
                type="button"
                onClick={onOpenNotebook}
                className="rounded-xl bg-[#FFF8EA] text-[#3B2A1A] hover:bg-[#F3E6CE] px-2.5 py-1.5 text-xs font-bold flex items-center gap-1 whitespace-nowrap min-h-[38px] cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#8C5A32]" />
                Улики ({state.revealedClues.length}/5)
              </button>

              <button
                type="button"
                onClick={onOpenCheatSheet}
                className="rounded-xl bg-[#FFF8EA] text-[#3B2A1A] hover:bg-[#F3E6CE] px-2.5 py-1.5 text-xs font-bold flex items-center gap-1 whitespace-nowrap min-h-[38px] cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#8C5A32]" />
                Памятка
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Active Player Turn Console */}
      <section className="stitched-card rounded-3xl p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-13 h-13 rounded-2xl flex items-center justify-center text-3xl shrink-0 border-2 shadow-sm"
              style={{ backgroundColor: activeHero.accent, borderColor: activeHero.color }}
              aria-hidden="true"
            >
              {activeHero.emoji}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#6E553B] flex-wrap">
                <span>Ход {state.turnNumber}</span>
                <span aria-hidden="true">·</span>
                <span className="font-bold text-[#3B2A1A]">{activePlayer.name}</span>
                <span aria-hidden="true">·</span>
                <span>Клетка {activePlayer.position}: {currentCell.shortTitle}</span>
              </div>
              <h2 className="font-display text-lg font-extrabold text-[#3B2A1A] leading-tight">
                {activeHero.name}
              </h2>
              <p className="text-xs text-[#6E553B] truncate max-w-md">{activeHero.powerShort}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 px-3 py-2 rounded-xl bg-[#EADBC0] border border-[#C9AE83]">
              <span className="text-xs font-bold text-[#6E553B] mr-1">Действия:</span>
              {[0, 1].map((i) => (
                <Zap
                  key={i}
                  className={`w-5 h-5 transition-all ${
                    i < state.actionsLeft
                      ? 'text-[#D97706] fill-[#FBBF24] scale-110'
                      : 'text-[#B59B78] opacity-40'
                  }`}
                />
              ))}
            </div>
            {state.hasTyanitolkay && (
              <div
                className="px-2.5 py-2 rounded-xl bg-[#E0F2E7] border border-[#3C8D5B] text-xs font-extrabold text-[#1F5432] whitespace-nowrap"
                title="Двухголовый Тянитолкай с вами!"
              >
                🦙 Тянитолкай!
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-3 pt-3 border-t border-dashed border-[#C9AE83] flex flex-wrap gap-2">
          <button
            type="button"
            disabled={state.actionsLeft <= 0}
            onClick={() => {
              setPendingStepCell(null);
              onToggleStepMode();
            }}
            className={`rounded-xl px-4 py-2.5 text-sm font-extrabold flex items-center gap-1.5 cursor-pointer min-h-[44px] border-2 transition whitespace-nowrap ${
              stepMode && state.actionsLeft > 0
                ? 'bg-[#D9A74A] text-[#3B2A1A] border-[#7A5618] shadow-[0_2px_0_#7A5618]'
                : 'btn-secondary-craft'
            } ${state.actionsLeft <= 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Footprints className="w-4 h-4" />
            {stepMode ? 'Выберите пуговицу ↑↓' : 'ШАГ (1 ⚡)'}
          </button>

          <button
            type="button"
            disabled={state.actionsLeft <= 0}
            onClick={() => {
              setPendingStepCell(null);
              onDrawTask();
            }}
            className="btn-primary-craft rounded-xl px-4 py-2.5 text-sm font-extrabold flex items-center gap-1.5 cursor-pointer min-h-[44px] whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            ДЕЛО: карта (1 ⚡)
          </button>

          {canUseBumbaScout && (
            <button
              type="button"
              onClick={onOpenBumbaScout}
              className="btn-secondary-craft rounded-xl px-3.5 py-2.5 text-sm font-bold flex items-center gap-1.5 cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              <Eye className="w-4 h-4 text-[#6C548E]" />
              Разведка Бумбы
            </button>
          )}

          {activePlayer.position === 10 && !state.keyStolen && (
            <button
              type="button"
              onClick={onOpenKeyMinigame}
              className="btn-emerald-craft rounded-xl px-4 py-2.5 text-sm font-extrabold flex items-center gap-1.5 cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              <KeyRound className="w-4 h-4" />
              Добыть ключ!
            </button>
          )}

          {activePlayer.position === 11 && !state.bridgeCrossed && (
            <button
              type="button"
              onClick={onOpenBridgeMinigame}
              className="btn-emerald-craft rounded-xl px-4 py-2.5 text-sm font-extrabold flex items-center gap-1.5 cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              <Compass className="w-4 h-4" />
              {activePlayer.heroId === 'chichi' ? 'Мост Чичи (сразу!)' : 'Построить мост!'}
            </button>
          )}

          {canFinishBlitz && (
            <button
              type="button"
              onClick={onStartFinalBlitz}
              className="btn-emerald-craft rounded-xl px-4 py-2.5 text-sm font-extrabold flex items-center gap-1.5 cursor-pointer min-h-[44px] whitespace-nowrap animate-target-ring"
            >
              Финальный блиц!
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setPendingStepCell(null);
              onEndTurn();
            }}
            className={`rounded-xl px-4 py-2.5 text-sm font-extrabold flex items-center gap-1.5 cursor-pointer min-h-[44px] whitespace-nowrap ml-auto ${
              state.actionsLeft === 0 ? 'btn-emerald-craft' : 'btn-secondary-craft'
            }`}
          >
            <SkipForward className="w-4 h-4" />
            Завершить ход + Кознь
          </button>
        </div>

        {/* Direct free Aybolit heal or quick heal if standing with matching meds */}
        {healableHere.some((h) => h.canFreeHeal || h.hasMeds) && (
          <div className="mt-3 pt-2.5 border-t border-[#EADBC0] flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#3C8D5B]">Можно вылечить прямо здесь:</span>
            {healableHere
              .filter((h) => h.canFreeHeal || h.hasMeds)
              .map(({ patient, canFreeHeal, hasMeds }) => (
                <div key={patient.id} className="flex items-center gap-1.5">
                  {canFreeHeal && (
                    <button
                      type="button"
                      onClick={() => onDirectHeal(patient, true)}
                      className="rounded-lg bg-[#E0F2E7] border border-[#3C8D5B] text-[#1F5432] px-2.5 py-1.5 text-xs font-bold cursor-pointer hover:brightness-95"
                    >
                      {patient.emoji} {patient.name} (дар Айболита!)
                    </button>
                  )}
                  {!canFreeHeal && hasMeds && patient.isWildcard && state.satchel.length > 0 && (
                    <div className="flex items-center gap-1">
                      <select
                        aria-label="Выбрать лекарство для Львёнка"
                        value={lionWildcardMed || state.satchel[0]}
                        onChange={(e) => setLionWildcardMed(e.target.value as MedicineId)}
                        className="rounded-lg border border-[#C9AE83] bg-[#FFFDF8] px-2 py-1 text-xs font-bold"
                      >
                        {state.satchel.map((m, i) => (
                          <option key={`${m}-${i}`} value={m}>
                            {MEDICINES[m].emoji} {MEDICINES[m].name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          onDirectHeal(patient, false, lionWildcardMed || state.satchel[0])
                        }
                        className="rounded-lg bg-[#3C8D5B] text-white px-2.5 py-1 text-xs font-bold cursor-pointer"
                      >
                        Лечить Львёнка
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}

        {/* Buddy Hitchhiker Prompt */}
        {pendingStepCell !== null && (
          <div className="mt-3 rounded-2xl bg-[#FDF3DF] border-2 border-[#D9A74A] p-3">
            <p className="text-sm font-extrabold text-[#3B2A1A] mb-2">
              Взять 1 попутчика бесплатно на пуговицу №{pendingStepCell}?
            </p>
            <div className="flex flex-wrap gap-2">
              {sameCellFriends.map((friend) => (
                <button
                  key={friend.id}
                  type="button"
                  onClick={() => {
                    onMoveToCell(pendingStepCell, friend.id);
                    setPendingStepCell(null);
                  }}
                  className="btn-emerald-craft rounded-xl px-3 py-2 text-xs font-bold cursor-pointer"
                >
                  {HERO_MAP[friend.heroId].emoji} Взять {friend.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  onMoveToCell(pendingStepCell, null);
                  setPendingStepCell(null);
                }}
                className="btn-secondary-craft rounded-xl px-3 py-2 text-xs font-bold cursor-pointer"
              >
                Пойти одному
              </button>
              <button
                type="button"
                onClick={() => setPendingStepCell(null)}
                className="text-xs font-bold text-[#6E553B] underline px-2 cursor-pointer"
              >
                Отмена
              </button>
            </div>
          </div>
        )}

        {/* Event Log single-line toast */}
        <p className="mt-2.5 text-xs font-semibold text-[#6E553B] bg-[#F5ECD7] rounded-xl px-3 py-2 border border-[#DFC9A4]">
          {state.lastEventLog}
        </p>
      </section>

      {/* Center Map: 16 Interactive 3D Sewing Buttons on Felt Patches */}
      <section className="rounded-3xl border-4 border-[#5A371C] shadow-xl overflow-hidden bg-[#3B2A1A]">
        <div className="px-4 py-2.5 bg-[#5A371C] text-[#FFF8EA] flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span>Карта маршрута · 16 пуговиц (слева направо)</span>
          <div className="flex items-center gap-3">
            <span>
              Пристань: {homeHealed}/{state.balance.pierPatientsRequired} зв. ·{' '}
              {state.satchel.length}/{state.balance.pierMedicinesRequired} лек.
            </span>
            <span aria-hidden="true">·</span>
            <span>Африка: {africaHealed}/{state.africaPatients.length} зв.</span>
          </div>
        </div>

        <div className="felt-board p-3 sm:p-5">
          {/* Row 1–4 of 4 buttons (clean mobile grid, 8x2 on desktop) */}
          <div className="grid grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3.5">
            {BOARD_CELLS.map((cell) => {
              const occupants = state.players.filter((p) => p.position === cell.id);
              const isReachable = reachable.includes(cell.id);
              const isSelected = selectedCellInfo === cell.id;
              const isActiveCell = activePlayer.position === cell.id;

              let checkpointStatus = '';
              let locked = false;
              if (cell.id === 4) {
                locked = !pierOpen;
                checkpointStatus = `${homeHealed}/${state.balance.pierPatientsRequired} · ${state.satchel.length}/${state.balance.pierMedicinesRequired}`;
              } else if (cell.id === 10) {
                locked = !state.keyStolen;
                checkpointStatus = state.keyStolen ? 'Ключ!' : 'Заперто';
              } else if (cell.id === 11) {
                locked = !state.bridgeCrossed;
                checkpointStatus = state.bridgeCrossed ? 'Мост!' : 'Река';
              } else if (cell.id === 16) {
                locked = !state.hasTyanitolkay;
                checkpointStatus = state.hasTyanitolkay ? 'Финал!' : 'Нужен зверь';
              }

              return (
                <button
                  key={cell.id}
                  type="button"
                  onClick={() => handleButtonClick(cell.id)}
                  aria-label={`Клетка ${cell.id}: ${cell.title}`}
                  className={`relative rounded-2xl p-2 flex flex-col items-center justify-start min-h-[112px] sm:min-h-[124px] transition-all cursor-pointer border-2 ${zoneBgClass(
                    cell.zone
                  )} ${
                    isReachable
                      ? 'animate-target-ring border-[#FDE68A] scale-[1.03] z-10'
                      : isActiveCell
                        ? 'border-[#FFF8EA] shadow-md'
                        : isSelected
                          ? 'border-[#F4CE6A]'
                          : 'border-white/20 hover:border-white/50'
                  }`}
                >
                  {/* Tactile 3D Button */}
                  <div className={`sewing-btn ${isReachable ? 'scale-105' : ''}`}>
                    <SewingButtonFace color={cell.color} size={50}>
                      <span className="text-sm font-extrabold text-[#FFF8EA] drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] tabular-nums">
                        {cell.id}
                      </span>
                      {cell.isCheckpoint && locked && (
                        <Lock className="w-3 h-3 text-[#FFF8EA] drop-shadow" />
                      )}
                      {cell.isCheckpoint && !locked && (
                        <CheckCircle2 className="w-3 h-3 text-[#FFF8EA] drop-shadow" />
                      )}
                    </SewingButtonFace>
                  </div>

                  {/* Cell short label */}
                  <span className="mt-1.5 text-[11px] font-extrabold text-[#FFF8EA] leading-tight text-center drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)] line-clamp-1">
                    {cell.shortTitle}
                  </span>

                  {/* Checkpoint progress micro label */}
                  {checkpointStatus && (
                    <span className="mt-0.5 text-[10px] font-bold text-[#FCE9B6] leading-tight whitespace-nowrap">
                      {checkpointStatus}
                    </span>
                  )}

                  {/* Player tokens sitting on this button */}
                  {occupants.length > 0 && (
                    <div className="mt-auto pt-1 flex flex-wrap items-center justify-center gap-0.5">
                      {occupants.map((p: PlayerState) => (
                        <span
                          key={p.id}
                          title={`${p.name} (${HERO_MAP[p.heroId].shortName})`}
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-sm bg-[#FFF8EA] border-2 shadow-sm transition-transform ${
                            p.id === activePlayer.id
                              ? 'scale-115 border-[#D97706] z-10'
                              : 'border-[#5A371C]'
                          }`}
                        >
                          {HERO_MAP[p.heroId].emoji}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected cell info drawer inside board */}
          {selectedCellInfo !== null && (
            <div className="mt-3 rounded-2xl bg-[#FFF8EA] text-[#3B2A1A] p-3 border-2 border-[#C9AE83] flex items-start justify-between gap-3 animate-card-reveal">
              <div>
                <h3 className="font-display font-extrabold text-sm">
                  №{selectedCellInfo}. {BOARD_CELLS[selectedCellInfo - 1].title}
                </h3>
                <p className="text-xs text-[#6E553B] mt-0.5">
                  {BOARD_CELLS[selectedCellInfo - 1].description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCellInfo(null)}
                className="text-xs font-bold text-[#8C5A32] underline whitespace-nowrap cursor-pointer"
              >
                Скрыть
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Patients Tray: Home, Lion Cub, Africa */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <PatientGroupCard
          title="Пациенты Дома (клетки 1–4)"
          subtitle={`${homeHealed} из ${state.homePatients.length} здоровы`}
          patients={state.homePatients}
          healedIds={state.healedPatientIds}
        />
        <PatientGroupCard
          title="Бонус: Логово Льва (клетка 12)"
          subtitle={
            state.healedPatientIds.includes(state.lionPatient.id)
              ? 'Львёнок здоров! Беда −2'
              : '1 любое лекарство → Беда −2'
          }
          patients={[state.lionPatient]}
          healedIds={state.healedPatientIds}
        />
        <PatientGroupCard
          title="Пациенты Африки (клетки 13–15)"
          subtitle={`${africaHealed} из ${state.africaPatients.length} здоровы`}
          patients={state.africaPatients}
          healedIds={state.healedPatientIds}
        />
      </section>

      {/* Team strip (compact roster) */}
      <section className="stitched-card rounded-3xl p-4">
        <h3 className="font-display text-sm font-extrabold text-[#3B2A1A] mb-2.5">
          Команда (этап {stage + 1} из 3)
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {state.players.map((p, idx) => {
            const h = HERO_MAP[p.heroId];
            const isActive = idx === state.activePlayerIndex;
            return (
              <div
                key={p.id}
                className={`rounded-2xl p-2.5 border-2 flex items-center gap-2 ${
                  isActive
                    ? 'bg-[#FDF3DF] border-[#D9A74A]'
                    : 'bg-[#FFFDF8] border-[#DFC9A4]'
                }`}
              >
                <span className="text-xl shrink-0" aria-hidden="true">
                  {h.emoji}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#3B2A1A] truncate">{p.name}</p>
                  <p className="text-[11px] text-[#6E553B] truncate">
                    {h.shortName} · кл. {p.position}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Optional Author Sandbox Panel */}
      {showSandbox && (
        <section className="rounded-3xl border-2 border-dashed border-[#6C548E] bg-[#F4F0FA] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-extrabold text-[#4B366B] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              Режим «Песочница» (тест баланса и мини-игр)
            </h3>
            <span className="text-[11px] font-bold text-[#6C548E]">Отключается во вкладке «База и Тест»</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => onSandboxMoveActive(4)} className="btn-secondary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">→ Кл. 4 Пристань</button>
            <button type="button" onClick={() => onSandboxMoveActive(10)} className="btn-secondary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">→ Кл. 10 Ключ</button>
            <button type="button" onClick={() => onSandboxMoveActive(11)} className="btn-secondary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">→ Кл. 11 Мост</button>
            <button type="button" onClick={() => onSandboxMoveActive(12)} className="btn-secondary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">→ Кл. 12 Львёнок</button>
            <button type="button" onClick={() => onSandboxMoveActive(16)} className="btn-secondary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">→ Кл. 16 Финиш</button>
            <button type="button" onClick={() => onSandboxDeltaTrouble(-1)} className="btn-secondary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">Беда −1</button>
            <button type="button" onClick={() => onSandboxDeltaTrouble(1)} className="btn-secondary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">Беда +1</button>
            <button type="button" onClick={() => onSandboxAddMed('drops')} className="btn-secondary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">+💧</button>
            <button type="button" onClick={() => onSandboxAddMed('bandage')} className="btn-secondary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">+🩹</button>
            <button type="button" onClick={() => onSandboxAddMed('instrument')} className="btn-secondary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">+👓</button>
            <button type="button" onClick={() => onSandboxAddMed('mustard')} className="btn-secondary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">+🔥</button>
            <button type="button" onClick={onSandboxUnlockAll} className="btn-emerald-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">Открыть все КПП</button>
            <button type="button" onClick={onSandboxToggleTyanitolkay} className="btn-secondary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">Взять Тянитолкая</button>
            <button type="button" onClick={onSandboxTriggerVictory} className="btn-primary-craft rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer">Тест Победы</button>
          </div>
        </section>
      )}
    </div>
  );
}

function PatientGroupCard({
  title,
  subtitle,
  patients,
  healedIds,
}: {
  title: string;
  subtitle: string;
  patients: PatientDef[];
  healedIds: string[];
}) {
  return (
    <div className="stitched-card rounded-3xl p-4">
      <h3 className="font-display text-sm font-extrabold text-[#3B2A1A]">{title}</h3>
      <p className="text-xs text-[#6E553B] mb-2.5">{subtitle}</p>
      <div className="space-y-2">
        {patients.map((p) => {
          const healed = healedIds.includes(p.id);
          return (
            <div
              key={p.id}
              className={`relative rounded-2xl p-2.5 border flex items-center justify-between gap-2 overflow-hidden ${
                healed
                  ? 'bg-[#E6F4EB] border-[#3C8D5B]'
                  : 'bg-[#FFFDF8] border-[#DFC9A4]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-2xl shrink-0" aria-hidden="true">
                  {p.emoji}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#3B2A1A] truncate">{p.name}</p>
                  <p className="text-[11px] text-[#6E553B] leading-tight line-clamp-1">
                    {healed ? p.healedQuote : p.ailment}
                  </p>
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-1">
                {healed ? (
                  <span className="animate-stamp text-[11px] font-extrabold text-[#1F5432] border-2 border-[#3C8D5B] rounded-lg px-1.5 py-0.5 bg-[#FFF8EA]">
                    Здоров!
                  </span>
                ) : p.isWildcard ? (
                  <span className="text-[11px] font-bold text-[#8C5A32]">1 любое</span>
                ) : (
                  p.needs.map((medId, i) => (
                    <span
                      key={`${medId}-${i}`}
                      title={MEDICINES[medId].name}
                      className="w-7 h-7 rounded-lg bg-[#F5ECD7] border border-[#C9AE83] flex items-center justify-center text-sm"
                    >
                      {MEDICINES[medId].emoji}
                    </span>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
