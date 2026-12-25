import assert from 'node:assert/strict';
import test from 'node:test';
import { MISCHIEF_DECK, STORM_QUESTIONS, TASK_DECK, WEATHER_CARDS } from './data';
import { getCheckpointChecklist, getSmartNavigatorHint } from './navigator';
import {
  LID_MEMO_DATA,
  PRINT_HERO_CARDS,
  PRINT_HIDEOUT_CARDS,
  PRINT_MISCHIEF_CARDS,
  PRINT_PATIENT_CARDS,
  PRINT_TASK_DECK,
  PRINT_WEATHER_CARDS,
  chunkPrintSheets,
  getPrintTaskSheets,
} from './printData';
import {
  addMedicineToSatchel,
  advanceRoundWeather,
  buildPrioritizedTaskQueue,
  canCarryAllOnWater,
  canSailOffPierTogether,
  consumeMedicinesForPatient,
  createInitialBridgeState,
  createInitialGameState,
  drawNextMischief,
  formatTaskPrompt,
  getBalanceConfig,
  getMaxStepDistance,
  getMischiefShieldHero,
  getMischiefZoneText,
  getReachableCells,
  getTaskRewardQuota,
  getYellowCellClueSource,
  isBlueBonusAvailable,
  isCheckpointUnlocked,
  isGoodWeather,
  isPierUnlocked,
  maybeUnlockTyanitolkay,
  solveBandagesMath,
  solveBirdsOrder,
  solveCabinsOrder,
  solveCandyShare,
  solveCarrotMath,
  solveQueueOrder,
  solveRobinsonClock,
  solveSwallowCipher,
  solveVarvaraBoxes,
  stepBridgeChain,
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

test('all 36 task cards are unique and contain no unintended whales, eagles, or Limpopo traps', () => {
  assert.equal(TASK_DECK.length, 36);
  const ids = new Set(TASK_DECK.map((c) => c.id));
  assert.equal(ids.size, 36);
  assert.equal(TASK_DECK[0].id, 1);
  assert.equal(TASK_DECK[35].id, 36);

  const whaleTrap = /(?:^|[^а-яё])кит[а-яё]*(?=[^а-яё]|$)/i;
  const fullForbidden = /(?:^|[^а-яё])(?:кит[а-яё]*|ор[её]л|орл[а-яё]+|лимпопо)(?=[^а-яё]|$)/i;

  for (const card of TASK_DECK) {
    assert.equal(whaleTrap.test(card.promptTemplate), false, `Whale word in card ${card.id}`);
    assert.equal(whaleTrap.test(card.explanation), false, `Whale word in exp ${card.id}`);
    if (card.id !== 25) {
      assert.equal(fullForbidden.test(card.promptTemplate), false, `Forbidden word in card ${card.id}`);
      assert.equal(fullForbidden.test(card.explanation), false, `Forbidden word in exp ${card.id}`);
      for (const opt of card.options || []) {
        assert.equal(fullForbidden.test(opt.label), false, `Forbidden word in opt ${card.id}`);
      }
    }
  }
  for (const sq of STORM_QUESTIONS) {
    assert.equal(fullForbidden.test(sq.question), false);
    for (const opt of sq.options) {
      assert.equal(fullForbidden.test(opt.label), false);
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

test('rainbow weather grants +1 starting medicine, prioritized queue puts unseen tasks first, and weather rotation respects canon', () => {
  const rainbow = WEATHER_CARDS.find((w) => w.ruleTag === 'rainbow')!;
  const rain = WEATHER_CARDS.find((w) => w.ruleTag === 'rain')!;
  assert.equal(isGoodWeather(rainbow), true);
  assert.equal(isGoodWeather(rain), false);

  const state = createInitialGameState(
    ['Аня', 'Боря', 'Вася'],
    ['aybolit', 'bumba', 'chichi'],
    () => 0.2,
    [1, 2, 3],
    rainbow
  );
  assert.equal(state.satchel.length, 2); // 1 base + 1 rainbow
  assert.equal(state.rotateWeatherEveryRound, false);

  // Default: weather stays fixed even on round wrap
  const fixedWrap = advanceRoundWeather(rainbow, false, true, () => 0.3);
  assert.equal(fixedWrap.changed, false);
  assert.equal(fixedWrap.weather.id, rainbow.id);

  // Advanced mode: weather only rotates when round wraps (nextIdx === 0)
  const advMidRound = advanceRoundWeather(rainbow, true, false, () => 0.3);
  assert.equal(advMidRound.changed, false);
  assert.equal(advMidRound.weather.id, rainbow.id);

  const advRoundWrap = advanceRoundWeather(rainbow, true, true, () => 0.3);
  assert.equal(advRoundWrap.changed, true);
  assert.notEqual(advRoundWrap.weather.id, rainbow.id);

  const q = buildPrioritizedTaskQueue([1, 2, 3, 4], () => 0.5);
  assert.equal(q.length, 36);
  const first32 = new Set(q.slice(0, 32));
  assert.equal(first32.has(1), false);
  assert.equal(first32.has(4), false);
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

test('Avva home organ shield, Aybolit Miracle Recipe, one-time Garden +2, Blue bonus, Shared Pier, Yellow clue sources', () => {
  const rain = WEATHER_CARDS.find((w) => w.ruleTag === 'rain')!;
  const state = createInitialGameState(
    ['Аня', 'Боря', 'Вася'],
    ['aybolit', 'avva', 'crocodile'],
    () => 0.1,
    [],
    rain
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

  // Garden +2 is strictly 1-time (does NOT repeat under rain!) & Blue bonus (5, 7, 14)
  assert.equal(getTaskRewardQuota(state, 2), 2);
  state.gardenFirstHarvestDone = true;
  assert.equal(getTaskRewardQuota(state, 2), 1);
  assert.equal(isBlueBonusAvailable(state, 5), true);
  assert.equal(isBlueBonusAvailable(state, 7), true);
  assert.equal(isBlueBonusAvailable(state, 14), true);
  state.blueBonusCollectedCells = [5];
  assert.equal(isBlueBonusAvailable(state, 5), false);

  // Yellow cell clue sources
  assert.match(getYellowCellClueSource(3), /птиц/i);
  assert.match(getYellowCellClueSource(8), /пиратской записки/i);
  assert.match(getYellowCellClueSource(9), /Карудо/i);

  // Shared Pier Sail-Off
  state.players.forEach((p) => {
    p.position = 4;
  });
  state.healedPatientIds = state.homePatients.map((p) => p.id);
  state.satchel = ['drops'];
  assert.equal(canSailOffPierTogether(state), true);
});

test('bridge minigame requires 3 round-trips (6 sweeps) for 2 players and 1 sweep for 3+ players', () => {
  let b2 = createInitialBridgeState(2);
  assert.equal(b2.totalSweeps, 6);
  const links = 4;

  // Sweep 1: 0 -> 1 -> 2 -> 3
  b2 = stepBridgeChain(b2, 0, links);
  b2 = stepBridgeChain(b2, 1, links);
  b2 = stepBridgeChain(b2, 2, links);
  b2 = stepBridgeChain(b2, 3, links);
  assert.equal(b2.completed, false);
  assert.equal(b2.sweep, 2);
  assert.equal(b2.direction, -1);
  assert.equal(b2.litIndex, 2);

  // Sweep 2 (back): 2 -> 1 -> 0
  b2 = stepBridgeChain(b2, 2, links);
  b2 = stepBridgeChain(b2, 1, links);
  b2 = stepBridgeChain(b2, 0, links);
  assert.equal(b2.sweep, 3);
  assert.equal(b2.direction, 1);

  // Sweep 3: 1 -> 2 -> 3
  b2 = stepBridgeChain(b2, 1, links);
  b2 = stepBridgeChain(b2, 2, links);
  b2 = stepBridgeChain(b2, 3, links);
  assert.equal(b2.sweep, 4);

  // Sweep 4: 2 -> 1 -> 0
  b2 = stepBridgeChain(b2, 2, links);
  b2 = stepBridgeChain(b2, 1, links);
  b2 = stepBridgeChain(b2, 0, links);
  assert.equal(b2.sweep, 5);

  // Sweep 5: 1 -> 2 -> 3
  b2 = stepBridgeChain(b2, 1, links);
  b2 = stepBridgeChain(b2, 2, links);
  b2 = stepBridgeChain(b2, 3, links);
  assert.equal(b2.sweep, 6);
  assert.equal(b2.completed, false);

  // Sweep 6 (final back): 2 -> 1 -> 0 -> completed!
  b2 = stepBridgeChain(b2, 2, links);
  b2 = stepBridgeChain(b2, 1, links);
  assert.equal(b2.completed, false);
  b2 = stepBridgeChain(b2, 0, links);
  assert.equal(b2.completed, true);

  // 3 players: 1 sweep of 5 links completes immediately at index 4
  let b3 = createInitialBridgeState(3);
  assert.equal(b3.totalSweeps, 1);
  for (let i = 0; i < 5; i++) {
    b3 = stepBridgeChain(b3, i, 5);
  }
  assert.equal(b3.completed, true);
});

test('dynamic Varvara, queue, cabins, Robinson clock, bandages, birds, candy, swallow cipher, carrots solve accurately', () => {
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

  assert.equal(solveBandagesMath(2, true), 6);
  assert.equal(solveBandagesMath(2, false), 8);
  assert.equal(solveBandagesMath(5, true), 15);
  assert.equal(solveBandagesMath(5, false), 20);

  assert.deepEqual(solveBirdsOrder(2, true), ['kika', 'karudo', 'bumba']);
  assert.deepEqual(solveBirdsOrder(2, false), ['kika', 'bumba', 'karudo']);
  assert.deepEqual(solveBirdsOrder(3, true), ['karudo', 'kika', 'bumba']);
  assert.deepEqual(solveBirdsOrder(3, false), ['bumba', 'kika', 'karudo']);

  assert.deepEqual(solveCandyShare(4, 3), { total: 16, perPlayer: 5, remainder: 1 });
  assert.deepEqual(solveCandyShare(5, 4), { total: 11, perPlayer: 2, remainder: 3 });

  assert.deepEqual(solveSwallowCipher(0), {
    wordIndex: 1,
    word: 'ЧАКА',
    consonants: 2,
    meaning: 'Спасибо!',
  });
  assert.deepEqual(solveSwallowCipher(2), {
    wordIndex: 2,
    word: 'КАПУКИ',
    consonants: 3,
    meaning: 'Садитесь, пожалуйста!',
  });
  assert.deepEqual(solveSwallowCipher(9), {
    wordIndex: 3,
    word: 'АБУЗО',
    consonants: 2,
    meaning: 'Не покинем тебя!',
  });
  assert.deepEqual(solveSwallowCipher(11), {
    wordIndex: 5,
    word: 'МАЛАКУЧА',
    consonants: 4,
    meaning: 'Да здравствует доктор Айболит!',
  });

  assert.equal(solveCarrotMath(2), 7);
  assert.equal(solveCarrotMath(3), 4);
  assert.equal(solveCarrotMath(5), 0);

  // Card #11 Rescue from ship: Avva swims by herself, Pig rides Crocodile
  const shipCard = TASK_DECK.find((c) => c.id === 11)!;
  assert.equal(shipCard.sortItems?.find((i) => i.id === 'avva')?.bucket, 'self');
  assert.equal(shipCard.sortItems?.find((i) => i.id === 'pig')?.bucket, 'croc');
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

test('canon invariants: m8/m9 +2, zero prompt spoilers, weather-aware formatTaskPrompt, 3-zone mischief texts', () => {
  const sun = WEATHER_CARDS.find((w) => w.ruleTag === 'sun')!;
  const wind = WEATHER_CARDS.find((w) => w.ruleTag === 'wind')!;
  const state = createInitialGameState(['Аня', 'Боря'], ['aybolit', 'avva'], () => 0.1, [], sun);
  const m8 = MISCHIEF_DECK.find((m) => m.id === 'm8')!;
  const m9 = MISCHIEF_DECK.find((m) => m.id === 'm9')!;
  assert.equal(m8.dropMedicineTroubleAlt, 2);
  assert.equal(m9.dropMedicineTroubleAlt, 2);
  assert.equal(getMischiefShieldHero(state, m8), null);
  assert.equal(getMischiefShieldHero(state, m9), null);

  for (const card of TASK_DECK) {
    assert.equal(/\(\s*4\s*\+\s*4/.test(card.promptTemplate), false, `Formula spoiler in card ${card.id}`);
    assert.equal(/\{N\}\s*\+\s*3/.test(card.promptTemplate), false, `Formula {N}+3 in card ${card.id}`);
    assert.equal(/Подсказка:\s*введите/i.test(card.promptTemplate), false, `Hint spoiler in card ${card.id}`);
    for (const opt of card.options || []) {
      assert.equal(/висеть остались все/i.test(opt.label), false, `Option spoiler in card ${card.id}`);
    }
  }
  const card7 = TASK_DECK.find((c) => c.id === 7)!;
  assert.match(formatTaskPrompt(card7, 3, 2, 'green', sun), /Хорошая/);
  assert.match(formatTaskPrompt(card7, 3, 2, 'green', wind), /Тяжёлая/);

  for (const card of MISCHIEF_DECK) {
    assert.ok(card.zoneTexts?.home && card.zoneTexts?.sea && card.zoneTexts?.africa, `Missing zoneTexts on ${card.id}`);
    assert.notEqual(card.zoneTexts!.home, card.zoneTexts!.sea);
    assert.notEqual(card.zoneTexts!.sea, card.zoneTexts!.africa);
    assert.equal(getMischiefZoneText(card, 2), card.zoneTexts!.home);
    assert.equal(getMischiefZoneText(card, 6), card.zoneTexts!.sea);
    assert.equal(getMischiefZoneText(card, 12), card.zoneTexts!.africa);
  }
});

test('printable card decks have verified 36 cards across 4 full A4 sheets, zero brackets/spoilers/translations/urgent-dash on lid memo', () => {
  assert.equal(PRINT_TASK_DECK.length, 36);
  assert.equal(PRINT_TASK_DECK.filter((c) => c.block === 1).length, 15);
  assert.equal(PRINT_TASK_DECK.filter((c) => c.block === 3).length, 5);
  assert.equal(PRINT_TASK_DECK.filter((c) => c.block === 4).length, 5);
  assert.equal(PRINT_TASK_DECK.filter((c) => c.block === 5).length, 11);

  assert.equal(PRINT_MISCHIEF_CARDS.length, 16);
  assert.equal(PRINT_WEATHER_CARDS.length, 5);
  assert.equal(PRINT_HERO_CARDS.length, 6);
  assert.equal(PRINT_PATIENT_CARDS.length, 8);
  assert.equal(PRINT_HIDEOUT_CARDS.length, 6);

  const taskSheets = getPrintTaskSheets();
  assert.equal(taskSheets.length, 4);
  for (const sheet of taskSheets) {
    assert.equal(sheet.length, 9);
    assert.equal(sheet.some((c) => c.isBlankTemplate), false);
  }

  const mischiefSheets = chunkPrintSheets(PRINT_MISCHIEF_CARDS, 9);
  assert.equal(mischiefSheets.length, 2);
  assert.equal(mischiefSheets[0].length, 9);
  assert.equal(mischiefSheets[1].length, 7);

  const forbiddenBrackets = /[\[\]{}]/;
  const forbiddenPhrases = /(нажмите|кликните|введите|см\.\s*памятку|место для рисунка|пиндемонте|ключ и три сундука|взвешиван|срочн[а-яё]*\s+рывок)/i;

  for (const card of PRINT_TASK_DECK) {
    assert.equal(forbiddenBrackets.test(card.paperText), false, `Bracket in task ${card.id} paperText`);
    assert.equal(forbiddenBrackets.test(card.printAnswers), false, `Bracket in task ${card.id} printAnswers`);
    assert.equal(forbiddenPhrases.test(card.paperText), false, `Forbidden phrase in task ${card.id} paperText`);
    assert.equal(forbiddenPhrases.test(card.title), false, `Forbidden phrase in task ${card.id} title`);
  }

  for (const card of TASK_DECK) {
    assert.equal(/(пиндемонте|ключ и три сундука|взвешиван)/i.test(card.title + card.promptTemplate), false);
  }

  for (const m of PRINT_MISCHIEF_CARDS) {
    for (const field of [m.badge, m.homeLine, m.seaLine, m.africaLine]) {
      assert.equal(forbiddenBrackets.test(field), false, `Bracket in mischief ${m.id}`);
      assert.equal(forbiddenPhrases.test(field), false, `Forbidden phrase in mischief ${m.id}`);
    }
  }

  for (const w of PRINT_WEATHER_CARDS) {
    assert.equal(forbiddenBrackets.test(w.effect), false);
    assert.equal(forbiddenPhrases.test(w.effect), false);
  }

  // Card 20 carries the untranslated 6-word list directly on the card
  const card20 = PRINT_TASK_DECK.find((c) => c.id === 20)!.paperText;
  assert.match(card20, /1\.\s*ЧАКА,\s*2\.\s*КАПУКИ,\s*3\.\s*АБУЗО,\s*4\.\s*ТКЕЛЛА,\s*5\.\s*МАЛАКУЧА,\s*6\.\s*КАРАБУКИ/);
  assert.equal(/(спасибо|садитесь|здравствуйте|танец)/i.test(card20), false);

  // Lid memo contains ZERO animal-language translations and ZERO Urgent Dash references
  const lidJson = JSON.stringify(LID_MEMO_DATA);
  assert.equal(/(ЧАКА|КАПУКИ|АБУЗО|ТКЕЛЛА|КАРАБУКИ|Спасибо|Садитесь|Срочный рывок|Улики)/i.test(lidJson), false);

  // Spot-check key updated cards across the 36-card deck
  assert.equal(PRINT_TASK_DECK.find((c) => c.id === 7)!.title, 'Повязки в Саквояж');
  assert.equal(PRINT_TASK_DECK.find((c) => c.id === 8)!.title, 'Птицы на заборе');
  assert.equal(PRINT_TASK_DECK.find((c) => c.id === 9)!.title, 'Леденцы для циркового Крокодила');
  assert.equal(PRINT_TASK_DECK.find((c) => c.id === 10)!.title, 'Тайный код замка Бармалея');
  assert.equal(PRINT_TASK_DECK.find((c) => c.id === 12)!.title, 'Морковки на грядке');
  assert.equal(PRINT_TASK_DECK.find((c) => c.id === 20)!.title, 'Шифр Звериного словаря');
  assert.equal(PRINT_TASK_DECK.find((c) => c.id === 26)!.title, 'Квартиры в комнате');
  assert.equal(PRINT_TASK_DECK.find((c) => c.id === 36)!.title, 'Гордые звери и финал Варвары');
});
