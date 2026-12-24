import { MEDICINES } from './data';
import {
  getAfricaHealedCount,
  getHealablePatientsAtCell,
  getHomeHealedCount,
  isPierUnlocked,
} from './rules';
import type { GameState, PatientDef, PlayerState } from './types';

export interface NavigatorHint {
  tone: 'info' | 'warn' | 'success' | 'action';
  icon: string;
  text: string;
}

export interface CheckpointCheckItem {
  ok: boolean;
  label: string;
  hint: string;
}

export interface CheckpointChecklist {
  cellId: 4 | 10 | 11 | 16;
  title: string;
  subtitle: string;
  unlocked: boolean;
  items: CheckpointCheckItem[];
}

function formatNeeds(patient: PatientDef): string {
  if (patient.isWildcard) return '1 любое';
  return patient.needs.map((m) => MEDICINES[m].emoji).join(' и ');
}

export function getSmartNavigatorHint(state: GameState, player: PlayerState): NavigatorHint {
  const pos = player.position;
  const homeHealed = getHomeHealedCount(state);
  const homeRequired = state.balance.pierPatientsRequired;
  const medsCount = state.satchel.length;
  const medsRequired = state.balance.pierMedicinesRequired;
  const africaHealed = getAfricaHealedCount(state);
  const africaRequired = state.africaPatients.length;
  const pierOpen = isPierUnlocked(state);

  const healables = getHealablePatientsAtCell(state, player);
  const readyHeal = healables.find((h) => h.hasMeds || h.canFreeHeal);

  if (state.hasTyanitolkay && state.players.every((p) => p.position === 16)) {
    return {
      tone: 'success',
      icon: '🎉',
      text: 'Все на корабле! Нажмите «Финальный блиц!», чтобы победить!',
    };
  }

  if (pos === 16) {
    const missingParts: string[] = [];
    if (!state.hasTyanitolkay) {
      if (africaHealed < africaRequired) {
        missingParts.push(`вылечите обезьян в Африке (${africaHealed}/${africaRequired}, кл. 13–14)`);
      }
      missingParts.push('заберите Тянитолкая на кл. 15');
    }
    const waitingPlayers = state.players.filter((p) => p.position !== 16);
    if (waitingPlayers.length > 0) {
      missingParts.push(
        `ждём ещё ${waitingPlayers.length} игр. на кл. 16 (${waitingPlayers.map((p) => p.name).join(', ')})`
      );
    }
    if (missingParts.length > 0) {
      return {
        tone: 'warn',
        icon: '⏳',
        text: `До победы осталось: ${missingParts.join(' · ')}.`,
      };
    }
  }

  if (readyHeal) {
    const p = readyHeal.patient;
    return {
      tone: 'success',
      icon: '💚',
      text: `Можно вылечить ${p.emoji} ${p.name}! Нажмите на светящуюся карточку в полосе «Цели»${readyHeal.canFreeHeal && !readyHeal.hasMeds ? ' (дар Айболита)' : ''}.`,
    };
  }

  if (pos === 10 && !state.keyStolen) {
    return {
      tone: 'warn',
      icon: '🔒',
      text: `Нужен ключ Бармалея! Открывайте Улики на жёлтых клетках (3, 8, 9) или нажмите «Добыть ключ!» (${state.revealedClues.length}/5 улик).`,
    };
  }

  if (pos === 11 && !state.bridgeCrossed) {
    return {
      tone: 'action',
      icon: '🐒',
      text:
        player.heroId === 'chichi'
          ? 'Переправа через реку! Нажмите «Мост Чичи (сразу!)», чтобы открыть путь в джунгли!'
          : 'Переправа через реку! Нажмите «Построить мост!», чтобы всей командой связать живой мост!',
    };
  }

  if (pos === 4 && !pierOpen) {
    const missingParts: string[] = [];
    const unhealedHome = state.homePatients.filter((p) => !state.healedPatientIds.includes(p.id));
    if (homeHealed < homeRequired) {
      const list = unhealedHome.map((p) => `${p.name} (${formatNeeds(p)})`).join(', ');
      missingParts.push(`вылечить: ${list}`);
    }
    if (medsCount < medsRequired) {
      missingParts.push(`в Саквояж ещё ${medsRequired - medsCount} л.`);
    }
    return {
      tone: 'warn',
      icon: '⛵',
      text: `Не отплыть! Не хватает: ${missingParts.join(' и ')}. Добывайте лекарства кнопкой ДЕЛО на кл. 1–4.`,
    };
  }

  if (state.actionsLeft === 0) {
    return {
      tone: 'action',
      icon: '✅',
      text: 'Действия закончились — нажмите «Конец хода», чтобы открыть карту КОЗНИ и передать ход.',
    };
  }

  if (pos <= 3) {
    const unhealedHome = state.homePatients.filter((p) => !state.healedPatientIds.includes(p.id));
    if (unhealedHome.length > 0) {
      const first = unhealedHome[0];
      return {
        tone: 'info',
        icon: '🧭',
        text: `Собирайте лекарства кнопкой ДЕЛО. Цель дома: ${first.emoji} ${first.name} (${formatNeeds(first)}).`,
      };
    }
    if (medsCount < medsRequired) {
      return {
        tone: 'info',
        icon: '🎒',
        text: `До отплытия нужно ещё ${medsRequired - medsCount} л. в Саквояж — выполните ДЕЛО.`,
      };
    }
    return {
      tone: 'success',
      icon: '⛵',
      text: 'Дом спасён и Саквояж готов! Шагайте на Пристань (кл. 4) и отплывайте в море!',
    };
  }

  if (pos >= 5 && pos <= 9) {
    return {
      tone: 'info',
      icon: '🗝️',
      text:
        pos === 6
          ? 'Внимание: зона Морской бури! Надёжнее идти с Крокодилом или шагать дальше к замку.'
          : 'Двигайтесь к замку Бармалея (кл. 10). На жёлтых клетках (8, 9) можно добыть Улики тайника!',
    };
  }

  if (pos === 12) {
    const lionHealed = state.healedPatientIds.includes(state.lionPatient.id);
    if (!lionHealed) {
      return {
        tone: 'info',
        icon: '🦁',
        text: 'Здесь Львёнок! Вылечите его любым 1 лекарством (Беда −2) или шагайте в Больницу (кл. 13).',
      };
    }
  }

  if (pos >= 13 && pos <= 15 && !state.hasTyanitolkay) {
    const unhealedAfrica = state.africaPatients.filter((p) => !state.healedPatientIds.includes(p.id));
    if (unhealedAfrica.length > 0) {
      const list = unhealedAfrica.map((p) => `${p.name} (${formatNeeds(p)})`).join(', ');
      return {
        tone: 'info',
        icon: '🌴',
        text: `Лечите обезьянок: ${list}. После лечения заберите Тянитолкая на кл. 15!`,
      };
    }
    return {
      tone: 'success',
      icon: '🦙',
      text: 'Все обезьянки здоровы! Шагайте на кл. 15, чтобы забрать Тянитолкая!',
    };
  }

  if (state.hasTyanitolkay) {
    return {
      tone: 'success',
      icon: '🚢',
      text: 'Тянитолкай с вами! Соберите всю команду на корабле (кл. 16), чтобы начать финальный блиц!',
    };
  }

  return {
    tone: 'info',
    icon: '🧭',
    text: `Ходит ${player.name}: нажмите «ШАГ» чтобы перейти на следующую пуговицу, или «ДЕЛО» для задания.`,
  };
}

export function getCheckpointChecklist(
  state: GameState,
  cellId: 4 | 10 | 11 | 16
): CheckpointChecklist {
  if (cellId === 4) {
    const homeHealed = getHomeHealedCount(state);
    const homeReq = state.balance.pierPatientsRequired;
    const medsCount = state.satchel.length;
    const medsReq = state.balance.pierMedicinesRequired;
    const unhealed = state.homePatients.filter((p) => !state.healedPatientIds.includes(p.id));
    return {
      cellId: 4,
      title: 'СТОП! ПРИСТАНЬ',
      subtitle: 'Условия отплытия на клетки 5+',
      unlocked: isPierUnlocked(state),
      items: [
        {
          ok: homeHealed >= homeReq,
          label: `Пациенты Дома вылечены (${homeHealed}/${homeReq})`,
          hint:
            homeHealed >= homeReq
              ? 'Все домашние звери здоровы!'
              : `Осталось: ${unhealed.map((p) => `${p.emoji} ${p.name} (${formatNeeds(p)})`).join(', ')}`,
        },
        {
          ok: medsCount >= medsReq,
          label: `Лекарств в Саквояже (${medsCount}/${medsReq})`,
          hint:
            medsCount >= medsReq
              ? 'Запас в дорогу собран!'
              : `Нажмите «ДЕЛО» на кл. 1–4, чтобы добрать ещё ${medsReq - medsCount} л.`,
        },
      ],
    };
  }

  if (cellId === 10) {
    return {
      cellId: 10,
      title: 'СТОП! КЛЮЧ БАРМАЛЕЯ',
      subtitle: 'Условия прохода к Обезьяньему мосту (кл. 11+)',
      unlocked: state.keyStolen,
      items: [
        {
          ok: state.keySolved,
          label: `Тайник разгадан (${state.revealedClues.length}/5 улик)`,
          hint: state.keySolved
            ? 'Тайник найден!'
            : 'Открывайте Улики на жёлтых клетках (3, 8, 9) или угадайте на кл. 10.',
        },
        {
          ok: state.keyStolen,
          label: 'Ключ тихо выкраден у спящего Бармалея',
          hint: state.keyStolen
            ? 'Решётка открыта — можно идти на мост!'
            : 'Встаньте на кл. 10 и нажмите «Добыть ключ!» для мини-игры тишины.',
        },
      ],
    };
  }

  if (cellId === 11) {
    return {
      cellId: 11,
      title: 'СТОП! ОБЕЗЬЯНИЙ МОСТ',
      subtitle: 'Условия переправы в джунгли (кл. 12+)',
      unlocked: state.bridgeCrossed,
      items: [
        {
          ok: state.bridgeCrossed,
          label: `Живой мост из обезьянок построен (${state.balance.bridgeLinks} зв.)`,
          hint: state.bridgeCrossed
            ? 'Мост натянут — дорога в джунгли свободна!'
            : 'Встаньте на кл. 11 и нажмите «Построить мост!» (Чичи строит сразу).',
        },
      ],
    };
  }

  const africaHealed = getAfricaHealedCount(state);
  const africaReq = state.africaPatients.length;
  const allOn16 = state.players.every((p) => p.position === 16);
  const missingPlayers = state.players.filter((p) => p.position !== 16).map((p) => p.name);
  const unhealedAfrica = state.africaPatients.filter((p) => !state.healedPatientIds.includes(p.id));
  return {
    cellId: 16,
    title: 'ФИНИШ: КОРАБЛЬ БАРМАЛЕЯ',
    subtitle: 'Условия победы и финального блица',
    unlocked: state.hasTyanitolkay && allOn16,
    items: [
      {
        ok: africaHealed >= africaReq,
        label: `Обезьянки в Африке вылечены (${africaHealed}/${africaReq})`,
        hint:
          africaHealed >= africaReq
            ? 'Все больные в джунглях здоровы!'
            : `Лечите на кл. 13–14: ${unhealedAfrica.map((p) => `${p.emoji} ${p.name}`).join(', ')}`,
      },
      {
        ok: state.hasTyanitolkay,
        label: 'Тянитолкай спасён (кл. 15)',
        hint: state.hasTyanitolkay
          ? 'Тянитолкай на борту!'
          : 'После лечения обезьянок зайдите на пуговицу №15.',
      },
      {
        ok: allOn16,
        label: `Вся команда на корабле (${state.players.length - missingPlayers.length}/${state.players.length})`,
        hint: allOn16
          ? 'Все в сборе — жмите «Финальный блиц!»'
          : `Ещё в пути: ${missingPlayers.join(', ')}`,
      },
    ],
  };
}
