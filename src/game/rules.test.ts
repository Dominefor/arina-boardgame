import assert from 'node:assert/strict';
import test from 'node:test';
import { TASK_DECK } from './data';
import { getCheckpointChecklist, getSmartNavigatorHint } from './navigator';
import {
  canCarryAllOnWater,
  createInitialGameState,
  getBalanceConfig,
  getReachableCells,
  isPierUnlocked,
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
  assert.equal(b2.councilTokensStart, 2);

  const b3 = getBalanceConfig(3);
  assert.equal(b3.troubleMax, 10);
  assert.equal(b3.troubleStart, 0);
  assert.equal(b3.councilTokensStart, 3);

  const b4 = getBalanceConfig(4);
  assert.equal(b4.troubleMax, 12);
  assert.equal(b4.troubleStart, 0);
  assert.equal(b4.startMedicines, 2);
  assert.equal(b4.pierPatientsRequired, 3);
  assert.equal(b4.councilTokensStart, 4);
});

test('all 28 task cards are present with unique ids', () => {
  assert.equal(TASK_DECK.length, 28);
  const ids = new Set(TASK_DECK.map((c) => c.id));
  assert.equal(ids.size, 28);
});

test('dynamic Varvara boxes puzzle solves correctly for 2, 3, 4+ players', () => {
  assert.equal(solveVarvaraBoxes(2), 'green');
  assert.equal(solveVarvaraBoxes(3), 'blue');
  assert.equal(solveVarvaraBoxes(4), 'red');
  assert.equal(solveVarvaraBoxes(5), 'red');
});

test('dynamic queue order and cabins depend on Trouble Meter parity', () => {
  assert.deepEqual(solveQueueOrder(0), ['pig', 'horse', 'kika', 'goat']);
  assert.deepEqual(solveQueueOrder(3), ['kika', 'goat', 'horse', 'pig']);
  assert.deepEqual(solveCabinsOrder(2), ['avva', 'karudo', 'doctor', 'varvara']);
  assert.deepEqual(solveCabinsOrder(5), ['varvara', 'doctor', 'karudo', 'avva']);
});

test('Robinson clock depends on current button color', () => {
  assert.deepEqual(solveRobinsonClock('yellow').status, 'early');
  assert.equal(solveRobinsonClock('yellow').minutes, 10);
  assert.deepEqual(solveRobinsonClock('blue').status, 'late');
  assert.equal(solveRobinsonClock('blue').minutes, 15);
  assert.equal(solveRobinsonClock('green').minutes, 5);
  assert.equal(solveRobinsonClock('red').minutes, 15);
});

test('swallow cipher wraps around 1..6 and counts Russian vowels', () => {
  assert.deepEqual(solveSwallowCipher(0, 2), { wordIndex: 2, word: 'КАПУКИ', vowels: 3 });
  assert.deepEqual(solveSwallowCipher(4, 3), { wordIndex: 1, word: 'ЧАКА', vowels: 2 });
  assert.deepEqual(solveSwallowCipher(2, 3), { wordIndex: 5, word: 'МАЛАКУЧА', vowels: 4 });
});

test('carrot math and cargo math compute accurately', () => {
  assert.equal(solveCarrotMath(2), 7);
  assert.equal(solveCarrotMath(3), 4);
  assert.equal(solveCargoMath(3, 1), 3); // (3+3) - 1 - 2 = 3
  assert.equal(solveCargoMath(4, 2), 3); // (4+3) - 2 - 2 = 3
});

test('checkpoint locks block progression until conditions are met', () => {
  const state = createInitialGameState(
    ['Аня', 'Боря', 'Вася'],
    ['aybolit', 'karudo', 'crocodile'],
    () => 0.25
  );
  assert.equal(isPierUnlocked(state), false);

  // Move Karudo to cell 3; he shouldn't fly over locked Pier (4) to cell 5
  state.players[1].position = 3;
  const reachKarudo = getReachableCells(state, state.players[1]);
  assert.equal(reachKarudo.includes(5), false);
  assert.equal(reachKarudo.includes(4), true);

  // Heal home patients and add medicines
  state.healedPatientIds = state.homePatients.map((p) => p.id);
  state.satchel = ['drops', 'bandage'];
  assert.equal(isPierUnlocked(state), true);

  // Crocodile carries everyone on water cells 4..8
  assert.equal(canCarryAllOnWater('crocodile', 4, 5), true);
  assert.equal(canCarryAllOnWater('aybolit', 4, 5), false);
});

test('smart navigator hints and STOP checklists reflect live game progress', () => {
  const state = createInitialGameState(
    ['Аня', 'Боря', 'Вася'],
    ['aybolit', 'karudo', 'crocodile'],
    () => 0.1
  );
  // Locked pier at cell 4 mentions missing patients/meds
  state.players[0].position = 4;
  state.players[0].aybolitFreeHealUsed = true;
  state.satchel = [];
  const pierHint = getSmartNavigatorHint(state, state.players[0]);
  assert.equal(pierHint.tone, 'warn');
  assert.match(pierHint.text, /отплыть с Пристани/);
  assert.match(pierHint.text, /2 лекарства в Саквояж/);

  const pierList = getCheckpointChecklist(state, 4);
  assert.equal(pierList.unlocked, false);
  assert.equal(pierList.items[0].ok, false);
  assert.equal(pierList.items[1].ok, false);

  // Unlock pier
  state.healedPatientIds = state.homePatients.map((p) => p.id);
  state.satchel = ['drops', 'bandage'];
  assert.equal(getCheckpointChecklist(state, 4).unlocked, true);

  // Locked finish at cell 16
  state.players[0].position = 16;
  const finishList = getCheckpointChecklist(state, 16);
  assert.equal(finishList.unlocked, false);
  assert.equal(finishList.items.some((i) => !i.ok), true);

  // Key locked at cell 10
  state.players[0].position = 10;
  const keyHint = getSmartNavigatorHint(state, state.players[0]);
  assert.match(keyHint.text, /ключ/i);
});
