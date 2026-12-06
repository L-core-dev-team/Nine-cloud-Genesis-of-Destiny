import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { projectExperience, GENESIS_PROJECTION_MAX_BYTES, GenesisContractError } from '../index.mjs';
import { projectExperience as oldProjectExperience } from '../../runtime-r05/index.mjs';

// Public receipt component tests, not a simulated database or NPC authority.
const key = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const identity = { saveId: 'game-' + '6'.repeat(64), branchId: 'root',
  ruleVersion: 'prologue-v1.3-transcendence-r06-candidate', canonVersion: 'prologue-canon-v1.1-candidate',
  canonArtifactHash: 'sha256:04ace8867f5c52e70529a6c0f9a6eaaf647e8ab33dbcc095bd7c83e1f0b88395' };
function item(revision, ferryState = 'aground', observedAtMinute = 300 + revision) {
  return { text: '原始交谈正文，不作当前渡船状态断言。', source: 'model', receipt: {
    saveId: identity.saveId, branchId: 'root', rulesVersion: identity.ruleVersion,
    idempotencyKey: key(revision), resultingRevision: revision, clockMinute: observedAtMinute,
    decision: { status: 'accepted', outcome: 'success', nextRevision: revision, events: [{
      id: key(1000 + revision), saveId: identity.saveId, branchId: 'root', ruleVersion: identity.ruleVersion,
      source: 'RULES', beforeRevision: revision - 1, afterRevision: revision,
      occurredAt: '2026-12-05T12:00:00.000Z', type: 'talk.occurred',
      payload: { npcId: 'npc_cenjiu', topicTag: 'obstacle_rockslide', ferryWitness: {
        schemaVersion: 1, locationId: 'loc_luhuadu', ferryState, observedAtMinute, atRevision: revision,
      } },
    }] },
  } };
}
function experience(items = [item(2)], revision = 2) {
  return { schemaVersion: 1, identity: structuredClone(identity), revision,
    game: { save: { ...identity, revision, state: { playerId: 'pc_test' } } },
    view: { schemaVersion: 1, ...identity, revision, gameMinute: 400,
      place: { id: 'loc_wangqitai' }, knownFacts: [], currentFacts: [], sceneSpec: null },
    story: { items, nextBefore: null }, actions: [] };
}
const eventOf = input => input.story.items[0].receipt.decision.events[0];
const isWitness = memory => memory.title.startsWith('渡口交谈 · 当时');
function rebind(input, changes) {
  for (const row of [input.identity, input.game.save, input.view]) Object.assign(row, changes);
  for (const value of input.story.items) {
    const receipt = value.receipt;
    if (changes.ruleVersion !== undefined) receipt.rulesVersion = changes.ruleVersion;
    if (changes.branchId !== undefined) receipt.branchId = changes.branchId;
    for (const event of receipt.decision.events) {
      if (changes.ruleVersion !== undefined) event.ruleVersion = changes.ruleVersion;
      if (changes.branchId !== undefined) event.branchId = changes.branchId;
    }
  }
}

test('R05 negative control is a generic talk; R06 exposes only the committed historical ferry witness', () => {
  const input = experience(), before = structuredClone(input);
  const old = oldProjectExperience(input).memories[0], current = projectExperience(input).memories[0];
  assert.equal(old.title, '一次交谈'); assert.equal(old.textPreview, input.story.items[0].text);
  assert.equal(current.title, '渡口交谈 · 当时仍搁浅');
  assert.equal(current.textPreview, '第 302 分钟，岑九在芦花渡与你交谈时见到：渡船仍搁在浅处。此为那次交谈的见证。');
  assert.equal(current.textSource, 'deterministic'); assert.equal(current.textTruncated, false);
  assert.equal(current.id, old.id); assert.deepEqual(current.source, old.source);
  assert.deepEqual(input, before); assert(Object.isFrozen(current));
});

test('later clearance, reload, reversed input and delayed prose cannot overwrite an earlier aground witness', () => {
  const early = item(2, 'aground', 302), late = item(5, 'clear', 365);
  const input = experience([late, early], 5), before = structuredClone(input);
  const memories = projectExperience(input).memories;
  assert.deepEqual(memories.map(row => row.title), ['渡口交谈 · 当时仍搁浅', '渡口交谈 · 当时已脱浅']);
  assert.equal(memories[1].textPreview, '第 365 分钟，岑九在芦花渡与你交谈时见到：渡船已不再搁浅。此为那次交谈的见证。');
  input.story.items.reverse();
  assert.deepEqual(projectExperience(input).memories, memories);
  for (const row of input.story.items) { row.text = null; row.source = null; }
  assert.deepEqual(projectExperience(JSON.parse(JSON.stringify(input))).memories, memories);
  for (const row of input.story.items) { row.text = '延迟到达的模型正文'; row.source = 'model'; }
  assert.deepEqual(projectExperience(input).memories, memories);
  assert.deepEqual(projectExperience(experience([structuredClone(early)], 2)).memories[0], memories[0]);
  assert.equal(before.story.items[1].receipt.decision.events[0].payload.ferryWitness.ferryState, 'aground');
});

test('current/private-shaped state cannot invent, revise or broadcast a receipt witness', () => {
  const a = experience(), b = experience();
  b.game.save.state.ferryState = 'clear'; b.game.save.state.npcs = { npc_cenjiu: { knowsFerryClear: true } };
  b.privateState = { ferryState: 'clear', secret: 'never-export-this' };
  b.view.currentFacts = [{ id: 'ferry_clear' }]; b.view.knownFacts = [{ id: 'ferry_clear' }];
  assert.deepEqual(projectExperience(a), projectExperience(b));
  delete eventOf(b).payload.ferryWitness;
  const plain = projectExperience(b).memories[0];
  assert.equal(isWitness(plain), false); assert.equal(plain.textPreview, b.story.items[0].text);
  eventOf(b).type = 'combat.resolved'; eventOf(b).payload.ferryWitness = eventOf(a).payload.ferryWitness;
  assert.equal(isWitness(projectExperience(b).memories[0]), false);
  assert(!JSON.stringify(projectExperience(b)).includes('never-export-this'));
});

test('only the exact new rule/Canon/artifact and direct named topic get the historical enhancement', () => {
  for (const changes of [{ ruleVersion: 'prologue-v1.2-transcendence-r02-candidate' },
    { ruleVersion: 'unreviewed-v1.3' }, { canonVersion: 'other' }, { canonArtifactHash: 'sha256:' + 'a'.repeat(64) }]) {
    const input = experience(); rebind(input, changes);
    assert.equal(isWitness(projectExperience(input).memories[0]), false, JSON.stringify(changes));
  }
  for (const mutate of [event => { event.type = 'talk.topic_learned'; },
    event => { event.payload.npcId = 'npc_shuiyuya'; }, event => { event.payload.topicTag = 'intro'; },
    event => { event.payload = { ferryWitness: event.payload.ferryWitness }; }]) {
    const input = experience(); mutate(eventOf(input));
    assert.equal(isWitness(projectExperience(input).memories[0]), false);
  }
  for (const mutate of [event => { event.branchId = 'other'; }, event => { event.source = 'MODEL'; },
    event => { event.ruleVersion = 'other'; }, event => { event.afterRevision = 3; }]) {
    const input = experience(); mutate(eventOf(input));
    assert.throws(() => projectExperience(input), GenesisContractError);
  }
});

test('five own fields, strict string states and safe stamped time reject coercion, extras and malformed witness claims', () => {
  const mutations = [w => { w.extra = 'private'; }, w => { delete w.atRevision; },
    w => { w.schemaVersion = 2; }, w => { w.locationId = 'loc_wangqitai'; },
    w => { w.ferryState = 'blocked'; }, w => { w.ferryState = ['clear']; },
    w => { w.ferryState = { toString: () => 'clear' }; }, w => { w.ferryState = new String('clear'); },
    w => { w.atRevision = 1; }, w => { w.atRevision = '2'; }, w => { w.observedAtMinute++; },
    ...[-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '302'].map(value => w => { w.observedAtMinute = value; })];
  for (const mutate of mutations) {
    const input = experience(); mutate(eventOf(input).payload.ferryWitness);
    const row = projectExperience(input).memories[0];
    assert.equal(isWitness(row), false); assert.equal(row.textPreview, input.story.items[0].text);
  }
  for (const replacement of [null, [], 'clear', Object.assign(Object.create({ ferryState: 'clear' }), {
    schemaVersion: 1, locationId: 'loc_luhuadu', observedAtMinute: 302, atRevision: 2, extra: 1,
  })]) {
    const input = experience(); eventOf(input).payload.ferryWitness = replacement;
    assert.equal(isWitness(projectExperience(input).memories[0]), false);
  }
  const noClock = experience(); delete noClock.story.items[0].receipt.clockMinute;
  assert.equal(isWitness(projectExperience(noClock).memories[0]), false);
});

test('legacy or unsuccessful receipts cannot acquire a new successful witness interpretation', () => {
  const legacy = experience(), receipt = legacy.story.items[0].receipt;
  delete receipt.branchId; delete receipt.rulesVersion; delete receipt.decision.outcome;
  delete receipt.decision.events[0].branchId;
  assert.equal(isWitness(projectExperience(legacy).memories[0]), false);
  const failed = experience(); failed.story.items[0].receipt.decision.outcome = 'legal_failure';
  assert.equal(projectExperience(failed).memories[0].title, '一次已结算的尝试');
  for (const status of ['rejected', 'clarify']) {
    const input = experience(); input.story.items[0].receipt.decision = { status, revision: 2 };
    assert.throws(() => projectExperience(input), GenesisContractError);
  }
});

test('conflicting witnesses in one public receipt do not choose a claim by event order', () => {
  const input = experience(), first = eventOf(input), second = structuredClone(first);
  second.id = key(9999); second.payload.ferryWitness.ferryState = 'clear';
  input.story.items[0].receipt.decision.events.push(second);
  assert.equal(isWitness(projectExperience(input).memories[0]), false);
  input.story.items[0].receipt.decision.events.reverse();
  assert.equal(isWitness(projectExperience(input).memories[0]), false);
});

test('zero/max safe minute, newest-page windows and the original Unicode/byte budgets remain bounded', () => {
  const input = experience(Array.from({ length: 100 }, (_, i) => item(i + 1, i % 2 ? 'aground' : 'clear', Number.MAX_SAFE_INTEGER)), 100);
  const output = projectExperience(input);
  assert(output.memories.length > 0 && output.memories.length <= 12);
  assert.equal(output.memoryWindow.pageCount, 100);
  assert.equal(output.memoryWindow.omittedCount, 100 - output.memories.length);
  assert.equal(output.memories.at(-1).revision, 100);
  assert(Buffer.byteLength(JSON.stringify(output)) <= GENESIS_PROJECTION_MAX_BYTES);
  for (const row of output.memories) {
    assert(isWitness(row)); assert(Array.from(row.textPreview).length <= 80); assert.equal(row.textTruncated, false);
    assert.deepEqual(Object.keys(row).sort(), Object.keys(oldProjectExperience(experience()).memories[0]).sort());
  }
  assert(projectExperience(experience([item(1, 'clear', 0)], 1)).memories[0].textPreview.startsWith('第 0 分钟，'));
});

test('the exact entry bytes can execute as a dependency-free data URL as the host loader requires', async () => {
  const source = await readFile(new URL('../index.mjs', import.meta.url));
  const loaded = await import('data:text/javascript;base64,' + source.toString('base64'));
  assert.deepEqual(loaded.projectExperience(experience()), projectExperience(experience()));
});
