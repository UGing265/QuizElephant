import test from 'node:test';
import assert from 'node:assert/strict';
import { CLIP, createMascotReactions } from '../js/mascot/elephant-mascot-reactions.js';

const idle = { steps: [], loop: CLIP.idle };

test('CLIP maps to the clip names in the model file', () => {
  assert.deepEqual(CLIP, {
    idle: 'ElephantALL_Idle1',
    idle2: 'ElephantALL_idle2',
    idle3: 'ElephantALL_Idle3',
    walk: 'ElephantALL_walk',
    run: 'ElephantALL_Run',
    cheer: 'ElephantALL_Firing',
    passout: 'ElephantALL_Passout',
    downIn: 'ElephantALL_DownIn',
    downOut: 'ElephantALL_DownOut',
  });
});

test('home: no steps, loops idle', () => {
  assert.deepEqual(createMascotReactions().react({ type: 'home' }), idle);
});

test('poke: Idle3 once, then idle', () => {
  const reaction = createMascotReactions().react({ type: 'poke' });
  assert.deepEqual(reaction, { steps: [CLIP.idle3], loop: CLIP.idle });
});

test('start: walk once and resets the streak', () => {
  const reactions = createMascotReactions();
  for (let i = 0; i < 4; i += 1) reactions.react({ type: 'answered', correct: true });
  assert.deepEqual(reactions.react({ type: 'start' }), { steps: [CLIP.walk], loop: CLIP.idle });
  assert.deepEqual(reactions.react({ type: 'answered', correct: true }), {
    steps: [CLIP.walk],
    loop: CLIP.idle,
  });
});

test('answered correct: walk, and run on every 5th consecutive correct', () => {
  const reactions = createMascotReactions();
  const played = [];
  for (let i = 0; i < 10; i += 1) played.push(reactions.react({ type: 'answered', correct: true }));
  const expectedSteps = Array(10).fill(CLIP.walk);
  expectedSteps[4] = CLIP.run;
  expectedSteps[9] = CLIP.run;
  assert.deepEqual(played.map((reaction) => reaction.steps[0]), expectedSteps);
  for (const reaction of played) assert.equal(reaction.loop, CLIP.idle);
});

test('answered wrong: downIn then downOut, and resets the streak', () => {
  const reactions = createMascotReactions();
  for (let i = 0; i < 4; i += 1) reactions.react({ type: 'answered', correct: true });
  assert.deepEqual(reactions.react({ type: 'answered', correct: false }), {
    steps: [CLIP.downIn, CLIP.downOut],
    loop: CLIP.idle,
  });
  assert.deepEqual(reactions.react({ type: 'answered', correct: true }).steps, [CLIP.walk]);
});

test('each instance keeps its own streak', () => {
  const first = createMascotReactions();
  const second = createMascotReactions();
  for (let i = 0; i < 4; i += 1) first.react({ type: 'answered', correct: true });
  assert.deepEqual(first.react({ type: 'answered', correct: true }).steps, [CLIP.run]);
  assert.deepEqual(second.react({ type: 'answered', correct: true }).steps, [CLIP.walk]);
});

test('examAnswered: walk only, never reveals right/wrong', () => {
  const reactions = createMascotReactions();
  for (let i = 0; i < 10; i += 1) {
    const reaction = reactions.react({ type: 'examAnswered' });
    assert.deepEqual(reaction, { steps: [CLIP.walk], loop: CLIP.idle });
    assert.equal(reaction.steps.includes(CLIP.run), false);
    assert.equal(reaction.steps.includes(CLIP.downIn), false);
    assert.equal(reaction.steps.includes(CLIP.downOut), false);
  }
});

test('submitted: 0.8 cheers, 0.79 and 0.5 idle3, 0.49 passes out', () => {
  const reactions = createMascotReactions();
  const submitted = (ratio) => reactions.react({ type: 'submitted', ratio });
  assert.deepEqual(submitted(0.8), { steps: [CLIP.cheer], loop: CLIP.idle });
  assert.deepEqual(submitted(0.79), { steps: [CLIP.idle3], loop: CLIP.idle });
  assert.deepEqual(submitted(0.5), { steps: [CLIP.idle3], loop: CLIP.idle });
  assert.deepEqual(submitted(0.49), { steps: [CLIP.passout, CLIP.downOut], loop: CLIP.idle });
  assert.deepEqual(submitted(1), { steps: [CLIP.cheer], loop: CLIP.idle });
  assert.deepEqual(submitted(0), { steps: [CLIP.passout, CLIP.downOut], loop: CLIP.idle });
});

test('unknown type or invalid data does nothing', () => {
  const reactions = createMascotReactions();
  assert.equal(reactions.react({ type: 'nope' }), null);
  assert.equal(reactions.react({}), null);
  assert.equal(reactions.react(null), null);
  assert.equal(reactions.react(undefined), null);
  assert.equal(reactions.react('home'), null);
  assert.equal(reactions.react({ type: 'answered' }), null);
  assert.equal(reactions.react({ type: 'answered', correct: 'yes' }), null);
  assert.equal(reactions.react({ type: 'submitted' }), null);
  assert.equal(reactions.react({ type: 'submitted', ratio: Number.NaN }), null);
  assert.equal(reactions.react({ type: 'submitted', ratio: Number.POSITIVE_INFINITY }), null);
  assert.equal(reactions.react({ type: 'submitted', ratio: '0.9' }), null);
  assert.equal(reactions.react({ type: 'submitted', ratio: 1.2 }), null);
});
