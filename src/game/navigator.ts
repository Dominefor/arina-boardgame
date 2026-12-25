import { MEDICINES } from './data';
import {
  canSailOffPierTogether,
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

export function pluralRussian(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const mod10 = abs % 10;
  if (abs > 10 && abs < 20) return `${n} ${many}`;
  if (mod10 === 1) return `${n} ${one}`;
  if (mod10 >= 2 && mod10 <= 4) return `${n} ${few}`;
  return `${n} ${many}`;
}

export function pluralMeds(n: number): string {
  return pluralRussian(n, 'лекарство', 'лекарства', 'лекарств');
}

export function pluralBeastsGenitive(n: number): string {
  return pluralRussian(n, 'зверя', 'зверей', 'зверей');
}

export function pluralPlayersGenitive(n: number): string {
  return pluralRussian(n, 'игрока', 'игроков', 'игроков');
}

export function pluralLinks(n: number): string {
  return pluralRussian(n, 'звено', 'звена', 'звеньев');
}

function formatNeeds(patient: PatientDef): string {
  if (patient.isWildcard) return '1 любое лекарство';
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
  const readyHeal = healables.find((h) => h.hasMeds || h.canMiracleHeal);

  if (state.hasTyanitolkay && state.players.every((p) => p.position === 16)) {
    return {
      tone: 'success',
      icon: '🎉',
      text: 'Все на корабле! Нажмите «Финальный блиц!», чтобы победить!',
    };
  }

  if (canSailOffPierTogether(state)) {
    return {
      tone: 'success',
      icon: '⛵',
      text: 'Вся команда на Пристани и готова к плаванию! Нажмите «Отплыть всей командой!»',
    };
  }

  if (pos === 16) {
    const missingParts: string[] = [];
    if (!state.hasTyanitolkay) {
      if (africaHealed < africaRequired) {
        missingParts.push(
          `вылечите обезьянок в Африке (${africaHealed} из ${africaRequired}, клетки 13–14)`
        );
      }
      missingParts.push('заберите Тянитолкая на клетке 15');
    }
    const waitingPlayers = state.players.filter((p) => p.position !== 16);
    if (waitingPlayers.length > 0) {
      missingParts.push(
        `ждём ещё ${pluralPlayersGenitive(waitingPlayers.length)} на клетке 16 (${waitingPlayers.map((p) => p.name).join(', ')})`
      );
    }
    if (missingParts.length > 0) {
      return {
        tone: 'warn',
        icon: '⏳',
        text: `До победы осталось: ${missingParts.join(' и ')}.`,
      };
    }
  }

  if (readyHeal) {
    const p = readyHeal.patient;
    return {
      tone: 'success',
      icon: '💚',
      text: `Можно вылечить ${p.emoji} ${p.name} бесплатно по действиям! Нажмите на светящуюся зелёным карточку под полем!`,
    };
  }

  if (pos === 10 && !state.keyStolen) {
    return {
      tone: 'warn',
      icon: '🔒',
      text: `Нужен ключ Бармалея! Открывайте Улики на жёлтых клетках (3, 8, 9) или нажмите «Добыть ключ!» (открыто ${state.revealedClues.length} из 5 улик).`,
    };
  }

  if (pos === 11 && !state.bridgeCrossed) {
    return {
      tone: 'action',
      icon: '🐒',
      text:
        player.heroId === 'chichi' && !player.superUsed
          ? 'Переправа через реку! Активируйте Суперсилу Чичи «Тропинка в кронах» или нажмите «Построить мост!»'
          : 'Переправа через реку! Нажмите «Построить мост!», чтобы всей командой связать живой мост!',
    };
  }

  if (pos === 4 && !pierOpen) {
    const missingParts: string[] = [];
    const unhealedHome = state.homePatients.filter((p) => !state.healedPatientIds.includes(p.id));
    if (homeHealed < homeRequired) {
      const list = unhealedHome.map((p) => `${p.name} (${formatNeeds(p)})`).join(', ');
      missingParts.push(`вылечить ${pluralBeastsGenitive(homeRequired - homeHealed)}: ${list}`);
    }
    if (medsCount < medsRequired) {
      missingParts.push(`положить ещё ${pluralMeds(medsRequired - medsCount)} в Саквояж`);
    }
    return {
      tone: 'warn',
      icon: '⛵',
      text: `Чтобы отплыть с Пристани, нужно ${missingParts.join(' и ')} — нажмите ДЕЛО на клетках 1–4!`,
    };
  }

  if (state.actionsLeft === 0) {
    return {
      tone: 'action',
      icon: '✅',
      text: 'Действия закончились — нажмите «Конец хода» или используйте «Срочный рывок» (+1 действие за +1 Беды).',
    };
  }

  if (pos <= 3) {
    if (pos === 2 && !state.gardenFirstHarvestDone) {
      return {
        tone: 'success',
        icon: '🥕',
        text: 'Вы на Огороде! Нажмите «ДЕЛО»: первый успешный сбор здесь принесёт сразу 2 лекарства на выбор!',
      };
    }
    const unhealedHome = state.homePatients.filter((p) => !state.healedPatientIds.includes(p.id));
    if (unhealedHome.length > 0) {
      const first = unhealedHome[0];
      return {
        tone: 'info',
        icon: '🧭',
        text: `Добывайте лекарства кнопкой ДЕЛО на клетках 1–4. Пациент дома: ${first.emoji} ${first.name} (${formatNeeds(first)}).`,
      };
    }
    if (medsCount < medsRequired) {
      return {
        tone: 'info',
        icon: '🎒',
        text: `Чтобы отплыть с Пристани, положите ещё ${pluralMeds(medsRequired - medsCount)} в Саквояж — нажмите ДЕЛО на клетках 1–4!`,
      };
    }
    return {
      tone: 'success',
      icon: '⛵',
      text: 'Звери дома вылечены и Саквояж готов! Собирайтесь на Пристани (клетка 4) и отплывайте всей командой!',
    };
  }

  if (pos >= 5 && pos <= 9) {
    return {
      tone: 'info',
      icon: '🗝️',
      text:
        pos === 6
          ? 'Зона Морской бури! Надёжнее плыть с Крокодилом или шагать дальше к замку Бармалея.'
          : state.keyStolen
            ? 'Замок уже открыт! На жёлтых и синих клетках собирайте лекарства в дорогу.'
            : 'Двигайтесь к замку Бармалея (клетка 10). На жёлтых клетках (8 и 9) можно добыть Улики тайника!',
    };
  }

  if (pos === 12) {
    const lionHealed = state.healedPatientIds.includes(state.lionPatient.id);
    if (!lionHealed) {
      return {
        tone: 'info',
        icon: '🦁',
        text: 'Здесь Львёнок (бонус)! Вылечите его 1 любым лекарством (Беда −2) или шагайте прямо в Больницу (клетка 13).',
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
        text: `Лечите обезьянок на клетках 13–14: ${list}. После этого заберите Тянитолкая на клетке 15!`,
      };
    }
    return {
      tone: 'success',
      icon: '🦙',
      text: 'Все обезьянки здоровы! Шагайте на клетку 15, чтобы забрать Тянитолкая!',
    };
  }

  if (state.hasTyanitolkay) {
    return {
      tone: 'success',
      icon: '🚢',
      text: 'Тянитолкай с вами! Соберите всю команду на корабле (клетка 16), чтобы начать финальный блиц!',
    };
  }

  return {
    tone: 'info',
    icon: '🧭',
    text: `Ходит ${player.name}: нажмите «ШАГ» для перехода на соседнюю пуговицу или «ДЕЛО» для задания.`,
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
      subtitle: 'Условия отплытия на клетки 5 и далее',
      unlocked: isPierUnlocked(state),
      items: [
        {
          ok: homeHealed >= homeReq,
          label: `Звери дома вылечены (${homeHealed} из ${homeReq})`,
          hint:
            homeHealed >= homeReq
              ? 'Все домашние звери здоровы!'
              : `Осталось вылечить: ${unhealed.map((p) => `${p.emoji} ${p.name} (${formatNeeds(p)})`).join(', ')}`,
        },
        {
          ok: medsCount >= medsReq,
          label: `В саквояже: ${medsCount} из ${medsReq} лекарств`,
          hint:
            medsCount >= medsReq
              ? 'Запас лекарств в дорогу собран!'
              : `Нажмите «ДЕЛО» на клетках 1–4, чтобы положить ещё ${pluralMeds(medsReq - medsCount)}.`,
        },
      ],
    };
  }

  if (cellId === 10) {
    return {
      cellId: 10,
      title: 'СТОП! КЛЮЧ БАРМАЛЕЯ',
      subtitle: 'Условия прохода к Обезьяньему мосту (клетка 11 и далее)',
      unlocked: state.keyStolen,
      items: [
        {
          ok: state.keySolved,
          label: `Тайник разгадан (открыто ${state.revealedClues.length} из 5 улик)`,
          hint: state.keySolved
            ? 'Тайник найден!'
            : 'Открывайте Улики на жёлтых клетках (3, 8, 9) или угадайте на клетке 10.',
        },
        {
          ok: state.keyStolen,
          label: 'Ключ тихо выкраден у спящего Бармалея',
          hint: state.keyStolen
            ? 'Решётка открыта — можно идти на мост!'
            : 'Встаньте на клетку 10 и нажмите «Добыть ключ!» для мини-игры тишины.',
        },
      ],
    };
  }

  if (cellId === 11) {
    return {
      cellId: 11,
      title: 'СТОП! ОБЕЗЬЯНИЙ МОСТ',
      subtitle: 'Условия переправы в джунгли (клетка 12 и далее)',
      unlocked: state.bridgeCrossed,
      items: [
        {
          ok: state.bridgeCrossed,
          label: `Живой мост из обезьянок построен (${pluralLinks(state.balance.bridgeLinks)})`,
          hint: state.bridgeCrossed
            ? 'Мост натянут — дорога в джунгли свободна!'
            : 'Встаньте на клетку 11 и нажмите «Построить мост!» (или примените Суперсилу Чичи).',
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
        label: `Обезьянки в Африке вылечены (${africaHealed} из ${africaReq})`,
        hint:
          africaHealed >= africaReq
            ? 'Все больные звери в джунглях здоровы!'
            : `Лечите на клетках 13–14: ${unhealedAfrica.map((p) => `${p.emoji} ${p.name}`).join(', ')}`,
      },
      {
        ok: state.hasTyanitolkay,
        label: 'Тянитолкай спасён (клетка 15)',
        hint: state.hasTyanitolkay
          ? 'Тянитолкай на борту!'
          : 'После лечения обезьянок зайдите на пуговицу №15.',
      },
      {
        ok: allOn16,
        label: `Вся команда на корабле (${state.players.length - missingPlayers.length} из ${state.players.length})`,
        hint: allOn16
          ? 'Все в сборе — жмите «Финальный блиц!»'
          : `Ещё в пути: ${missingPlayers.join(', ')}`,
      },
    ],
  };
}
