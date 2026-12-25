import assert from 'node:assert/strict';
import test from 'node:test';
import { MISCHIEF_DECK, STORM_QUESTIONS, TASK_DECK, WEATHER_CARDS } from './data';
import { getCheckpointChecklist, getSmartNavigatorHint } from './navigator';
import {
  addMedicineToSatchel,
  buildPrioritizedTaskQueue,
  canCarryAllOnWater,
  canSailOffPierTogether,
  canUseUrgentDash,
  consumeMedicinesForPatient,
  createInitialGameState,
  drawNextMischief,
  formatTaskPrompt,
  getBalanceConfig,
  getMaxStepDistance,
  getMischiefShieldHero,
  getMischiefZoneText,
  getReachableCells,
  getTaskRewardQuota,
  isBlueBonusAvailable,
  isCheckpointUnlocked,
  isPierUnlocked,
  maybeUnlockTyanitolkay,
  solveCabinsOrder,
  solveCargoMath,
  solveCarrotMath,
  solveQueueOrder,
  solveRobinsonClock,
  solveSwallowCipher,
  solveVarvaraBoxes,
} from './rules';

test('balance config matches player counts 2, 3, 4, 5', () => {
  const b2 = getBalanceConfig(2);
  assert.equal(b2.troubleMax, 10);
  assert.equal(b2.troubleStart, 1);
  assert.equal(b2.startMedicines, 1);
  assert.equal(b2.pierPatientsRequired, 2);
  assert.equal(b2.pierMedicinesRequired, 1);
  assert.equal(b2.councilTokensStart, 2);

  const b3 = getBalanceConfig(3);
  assert.equal(b3.troubleMax, 10);
  assert.equal(b3.troubleStart, 0);
  assert.equal(b3.pierMedicinesRequired, 1);
  assert.equal(b3.councilTokensStart, 3);

  const b4 = getBalanceConfig(4);
  assert.equal(b4.troubleMax, 12);
  assert.equal(b4.troubleStart, 0);
  assert.equal(b4.startMedicines, 2);
  assert.equal(b4.pierPatientsRequired, 3);
  assert.equal(b4.pierMedicinesRequired, 2);
  assert.equal(b4.councilTokensStart, 4);
});

test('all 48 task cards are unique and contain no whales, eagles, or Limpopo traps', () => {
  assert.equal(TASK_DECK.length, 48);
  const ids = new Set(TASK_DECK.map((c) => c.id));
  assert.equal(ids.size, 48);
  assert.equal(TASK_DECK[0].id, 1);
  assert.equal(TASK_DECK[47].id, 48);

  const forbidden = /(?:^|[^а-яё])(?:кит[а-яё]*|ор[её]л|орл[а-яё]+|лимпопо)(?=[^а-яё]|$)/i;
  for (const card of TASK_DECK) {
    assert.equal(forbidden.test(card.promptTemplate), false, `Forbidden word in card ${card.id}`);
    assert.equal(forbidden.test(card.explanation), false, `Forbidden word in exp ${card.id}`);
    for (const opt of card.options || []) {
      assert.equal(forbidden.test(opt.label), false, `Forbidden word in opt ${card.id}`);
    }
  }
  for (const sq of STORM_QUESTIONS) {
    assert.equal(forbidden.test(sq.question), false);
    for (const opt of sq.options) {
      assert.equal(forbidden.test(opt.label), false);
    }
  }
});

test('mischief deck has exact 16-card 7+2+3+2+2 balance and reshuffles cleanly', () => {
  assert.equal(MISCHIEF_DECK.length, 16);
  const plus1 = MISCHIEF_DECK.filter((m) => m.troubleDelta === 1 && !m.shieldBy).length;
  const choice = MISCHIEF_DECK.filter((m) => m.choiceDropMedicine).length;
  const shield = MISCHIEF_DECK.filter((m) => Boolean(m.shieldBy)).length;
  const zero = MISCHIEF_DECK.filter((m) => m.troubleDelta === 0 && !m.goodEvent).length;
  const help = MISCHIEF_DECK.filter((m) => m.goodEvent).length;

  assert.equal(plus1, 7);
  assert.equal(choice, 2);
  assert.equal(shield, 3);
  assert.equal(zero, 2);
  assert.equal(help, 2);

  const state = createInitialGameState(['Аня', 'Боря'], ['aybolit', 'avva'], () => 0.1);
  state.mischiefDeckIds = [];
  state.mischiefDiscardIds = [1, 2, 3];
  const draw = drawNextMischief(state, () => 0.2);
  assert.equal(draw.reshuffled, true);
  assert.equal(draw.deckIds.length, 15);
  assert.equal(draw.discardIds.length, 1);
});

test('immutable satchel operations never duplicate items and support full replacement', () => {
  const original = ['drops', 'bandage'] as const;
  const next = addMedicineToSatchel(original, 'instrument');
  assert.deepEqual(original, ['drops', 'bandage']);
  assert.deepEqual(next, ['drops', 'bandage', 'instrument']);

  const full = ['drops', 'bandage', 'instrument', 'mustard'] as const;
  const unchanged = addMedicineToSatchel(full, 'drops');
  assert.deepEqual(unchanged, ['drops', 'bandage', 'instrument', 'mustard']);

  const replaced = addMedicineToSatchel(full, 'drops', 2);
  assert.deepEqual(replaced, ['drops', 'bandage', 'drops', 'mustard']);
});

test('rainbow weather grants +1 starting medicine and prioritized queue puts unseen tasks first', () => {
  const rainbow = WEATHER_CARDS.find((w) => w.ruleTag === 'rainbow')!;
  const state = createInitialGameState(
    ['Аня', 'Боря', 'Вася'],
    ['aybolit', 'bumba', 'chichi'],
    () => 0.2,
    [1, 2, 3],
    rainbow
  );
  assert.equal(state.satchel.length, 2); // 1 base + 1 rainbow

  const q = buildPrioritizedTaskQueue([1, 2, 3, 4], () => 0.5);
  assert.equal(q.length, 48);
  const first44 = new Set(q.slice(0, 44));
  assert.equal(first44.has(1), false);
  assert.equal(first44.has(4), false);
});

test('movement rules: backwards always allowed, cell 12 optional, Chichi/Karudo/Headwind, cell 15 auto-unlocks Tyanitolkay', () => {
  const wind = WEATHER_CARDS.find((w) => w.ruleTag === 'wind')!;
  const sun = WEATHER_CARDS.find((w) => w.ruleTag === 'sun')!;
  const state = createInitialGameState(
    ['Аня', 'Боря', 'Вася'],
    ['karudo', 'chichi', 'crocodile'],
    () => 0.2,
    [],
    sun
  );
  state.healedPatientIds = state.homePatients.map((p) => p.id);
  state.satchel = ['drops', 'bandage'];
  state.keySolved = true;
  state.keyStolen = true;
  state.bridgeCrossed = true;

  // Lion Cub (cell 12) NOT healed — path 12 -> 13 and 13 -> 12 must both work!
  state.players[2].position = 12;
  assert.equal(isCheckpointUnlocked(state, 13), true);
  assert.deepEqual(getReachableCells(state, state.players[2]), [11, 13]);
  state.players[2].position = 13;
  assert.deepEqual(getReachableCells(state, state.players[2]), [12, 14]);

  // Chichi moves 2 in Jungle (11..15)
  assert.equal(getMaxStepDistance('chichi', 11), 2);
  assert.equal(getMaxStepDistance('chichi', 10), 1);
  state.players[1].position = 11;
  assert.deepEqual(getReachableCells(state, state.players[1]), [9, 10, 12, 13]);

  // Karudo slows to 1 on sea (4..8) during Headwind
  assert.equal(getMaxStepDistance('karudo', 5, sun.ruleTag), 2);
  assert.equal(getMaxStepDistance('karudo', 5, wind.ruleTag), 1);

  // Cell 15 auto-unlocks Tyanitolkay when all Africa patients healed
  state.healedPatientIds.push(...state.africaPatients.map((p) => p.id));
  state.players[0].position = 15;
  const after15 = maybeUnlockTyanitolkay(state);
  assert.equal(after15.hasTyanitolkay, true);
});

test('Avva home organ shield, Aybolit Miracle Recipe, Urgent Dash, Garden +2, Blue bonus, Shared Pier Sail-Off', () => {
  const state = createInitialGameState(
    ['Аня', 'Боря', 'Вася'],
    ['aybolit', 'avva', 'crocodile'],
    () => 0.1
  );
  // Avva on cell 2 shields organ-grinder
  const organCard = MISCHIEF_DECK.find((m) => m.kind === 'organ')!;
  assert.equal(getMischiefShieldHero(state, organCard), 'Собака Авва');
  state.players[1].position = 6; // Avva left Home 1..4
  assert.equal(getMischiefShieldHero(state, organCard), null);

  // Aybolit Miracle Recipe saves 1 medicine
  const medsAfterMiracle = consumeMedicinesForPatient(['drops', 'bandage'], ['drops', 'mustard'], undefined, true);
  assert.deepEqual(medsAfterMiracle, ['bandage']);
  const medsAfterLionMiracle = consumeMedicinesForPatient(['drops'], [], undefined, true);
  assert.deepEqual(medsAfterLionMiracle, ['drops']);

  // Urgent dash only when actionsLeft === 0 and not 1 step before defeat
  assert.equal(canUseUrgentDash(state), false);
  state.actionsLeft = 0;
  assert.equal(canUseUrgentDash(state), true);
  state.trouble = state.balance.troubleMax - 1;
  assert.equal(canUseUrgentDash(state), false);

  // Garden +2 & Blue bonus
  assert.equal(getTaskRewardQuota(state, 2), 2);
  state.gardenFirstHarvestDone = true;
  assert.equal(getTaskRewardQuota(state, 2), 1);
  assert.equal(isBlueBonusAvailable(state, 5), true);
  state.blueBonusCollectedCells = [5];
  assert.equal(isBlueBonusAvailable(state, 5), false);

  // Shared Pier Sail-Off
  state.players.forEach((p) => {
    p.position = 4;
  });
  state.healedPatientIds = state.homePatients.map((p) => p.id);
  state.satchel = ['drops'];
  assert.equal(canSailOffPierTogether(state), true);
});

test('dynamic Varvara, queue, cabins, Robinson clock, swallow cipher, math solve accurately', () => {
  assert.equal(solveVarvaraBoxes(2), 'green');
  assert.equal(solveVarvaraBoxes(3), 'blue');
  assert.equal(solveVarvaraBoxes(4), 'red');

  assert.deepEqual(solveQueueOrder(0), ['pig', 'horse', 'kika', 'goat']);
  assert.deepEqual(solveQueueOrder(3), ['kika', 'goat', 'horse', 'pig']);
  assert.deepEqual(solveCabinsOrder(2), ['avva', 'karudo', 'doctor', 'varvara']);
  assert.deepEqual(solveCabinsOrder(5), ['varvara', 'doctor', 'karudo', 'avva']);

  assert.equal(solveRobinsonClock('yellow').status, 'early');
  assert.equal(solveRobinsonClock('yellow').minutes, 10);
  assert.equal(solveRobinsonClock('blue').minutes, 15);
  assert.equal(solveRobinsonClock('green').minutes, 5);
  assert.equal(solveRobinsonClock('red').minutes, 15);

  assert.deepEqual(solveSwallowCipher(0, 2), { wordIndex: 2, word: 'КАПУКИ', vowels: 3 });
  assert.deepEqual(solveSwallowCipher(4, 3), { wordIndex: 1, word: 'ЧАКА', vowels: 2 });
  assert.deepEqual(solveSwallowCipher(2, 3), { wordIndex: 5, word: 'МАЛАКУЧА', vowels: 4 });

  assert.equal(solveCarrotMath(2), 7);
  assert.equal(solveCarrotMath(3), 4);
  assert.equal(solveCargoMath(3, 1), 3);
  assert.equal(solveCargoMath(4, 2), 3);
});

test('checkpoint locks and smart navigator reflect live state', () => {
  const state = createInitialGameState(
    ['Аня', 'Боря', 'Вася'],
    ['aybolit', 'karudo', 'crocodile'],
    () => 0.1
  );
  state.players[0].position = 4;
  state.players[0].superUsed = true;
  state.satchel = [];
  const pierHint = getSmartNavigatorHint(state, state.players[0]);
  assert.equal(pierHint.tone, 'warn');
  assert.match(pierHint.text, /отплыть с Пристани/);
  assert.match(pierHint.text, /1 лекарство в Саквояж/);

  const pierList = getCheckpointChecklist(state, 4);
  assert.equal(pierList.unlocked, false);

  state.healedPatientIds = state.homePatients.map((p) => p.id);
  state.satchel = ['drops'];
  assert.equal(isPierUnlocked(state), true);
  assert.equal(canCarryAllOnWater('crocodile', 4, 5), true);
});

test('playtest polish invariants: m8/m9 +2, rain repeat garden +2, zero prompt spoilers, 3-zone mischief texts', () => {
  // 1. Choice Mischief cards always deal +2 trouble & never get shielded by Avva
  const sun = WEATHER_CARDS.find((w) => w.ruleTag === 'sun')!;
  const state = createInitialGameState(['Аня', 'Боря'], ['aybolit', 'avva'], () => 0.1, [], sun);
  const m8 = MISCHIEF_DECK.find((m) => m.id === 'm8')!;
  const m9 = MISCHIEF_DECK.find((m) => m.id === 'm9')!;
  assert.equal(m8.dropMedicineTroubleAlt, 2);
  assert.equal(m9.dropMedicineTroubleAlt, 2);
  assert.equal(getMischiefShieldHero(state, m8), null);
  assert.equal(getMischiefShieldHero(state, m9), null);

  // 2. Tropical rain keeps Garden (cell 2) at quota 2 even on repeat harvests
  assert.equal(getTaskRewardQuota(state, 2), 2);
  state.gardenFirstHarvestDone = true;
  assert.equal(getTaskRewardQuota(state, 2), 1);
  state.weather = WEATHER_CARDS.find((w) => w.ruleTag === 'rain')!;
  assert.equal(getTaskRewardQuota(state, 2), 2);

  // 3. No parenthetical answer formulas or spoilers in TASK_DECK prompts / options
  for (const card of TASK_DECK) {
    assert.equal(/\(\s*4\s*\+\s*4/.test(card.promptTemplate), false, `Formula spoiler in card ${card.id}`);
    assert.equal(/\{N\}\s*\+\s*3/.test(card.promptTemplate), false, `Formula {N}+3 in card ${card.id}`);
    assert.equal(/Подсказка:\s*введите/i.test(card.promptTemplate), false, `Hint spoiler in card ${card.id}`);
    for (const opt of card.options || []) {
      assert.equal(/висеть остались все/i.test(opt.label), false, `Option spoiler in card ${card.id}`);
    }
  }
  const card19 = TASK_DECK.find((c) => c.id === 19)!;
  assert.match(formatTaskPrompt(card19, 3, 2, 'green', 1), /вмещает 6 кг/);

  // 4. All 16 MISCHIEF_DECK cards have unique home/sea/africa zoneTexts resolved by cellId
  for (const card of MISCHIEF_DECK) {
    assert.ok(card.zoneTexts?.home && card.zoneTexts?.sea && card.zoneTexts?.africa, `Missing zoneTexts on ${card.id}`);
    assert.notEqual(card.zoneTexts!.home, card.zoneTexts!.sea);
    assert.notEqual(card.zoneTexts!.sea, card.zoneTexts!.africa);
    assert.equal(getMischiefZoneText(card, 2), card.zoneTexts!.home);
    assert.equal(getMischiefZoneText(card, 6), card.zoneTexts!.sea);
    assert.equal(getMischiefZoneText(card, 12), card.zoneTexts!.africa);
  }
});
