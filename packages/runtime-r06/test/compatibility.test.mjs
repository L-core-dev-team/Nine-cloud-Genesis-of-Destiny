// The R05 regression cases are carried forward against the R06 entry;
// these are compatibility tests, not new independent acceptance evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GENESIS_RUNTIME_VERSION, GENESIS_PROJECTION_MAX_BYTES, GenesisContractError,
  projectExperience, prepareActivation, matchReceipt } from '../index.mjs';

// Unit contract fixtures, not an HTTP/DB/world simulator. The independent R05
// host journey separately uses actual authenticated routes and PostgreSQL.
const key = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const identity = { saveId: 'game-' + '1'.repeat(64), branchId: 'root', ruleVersion: 'jiuxiao-prologue.v1.2-candidate',
  canonVersion: 'jiuxiao-canon.v1', canonArtifactHash: 'sha256:' + 'a'.repeat(64) };
function receipt(revision, options = {}) {
  const result = { saveId: identity.saveId, branchId: 'root', rulesVersion: identity.ruleVersion,
    idempotencyKey: options.key ?? key(revision), requestFingerprint: 'sha256:v1:' + 'f'.repeat(64),
    clockMinute: 300 + revision, rng: { seed: null, draws: 0 }, resultingRevision: revision,
    decision: { status: 'accepted', outcome: options.outcome ?? 'success', nextRevision: revision,
      events: [{ id: key(revision + 1000), saveId: identity.saveId, branchId: 'root',
        ruleVersion: identity.ruleVersion, source: 'RULES', beforeRevision: revision - 1,
        afterRevision: revision, occurredAt: '2026-12-02T12:00:00.000Z',
        type: options.type ?? 'observe.result', payload: {} }] } };
  if (options.outcome === 'legal_failure') result.decision.code = 'RULE_BLOCKED';
  return result;
}
function experience(revision = 2) {
  return { schemaVersion: 1, identity: structuredClone(identity), revision,
    game: { save: { ...identity, revision, schemaVersion: 3, state: { playerId: 'pc_test' } } },
    view: { schemaVersion: 1, ...identity, revision, place: { id: 'loc_wangqitai', label: '望气台' },
      knownFacts: [], currentFacts: [], sceneSpec: { stand: { ...identity, revision, placeId: 'loc_wangqitai' } } },
    actions: [{ id: 'observe:obstacle_rockslide', kind: 'observe', label: '观察落石', text: '观察 落石' },
      { id: 'move:loc_luhuadu', kind: 'move', label: '前往芦花渡', text: '去 芦花渡' }],
    story: { items: revision === 0 ? [] : [{ receipt: receipt(revision), text: '当时见到碎石与灰羽鸦。', source: 'deterministic' }], nextBefore: null } };
}
const throwsCode = (run, code) => assert.throws(run, error => error instanceof GenesisContractError && error.code === code);

test('public action identity/text are preserved, sorted deterministically, without mutating input', () => {
  const input = experience(), before = structuredClone(input), output = projectExperience(input, identity);
  assert.deepEqual(input, before);
  assert.equal(output.providerVersion, GENESIS_RUNTIME_VERSION);
  assert.equal(output.sourceRevision, 2);
  assert.deepEqual(output.opportunities.map(o => o.actionId), ['move:loc_luhuadu', 'observe:obstacle_rockslide']);
  assert.equal(output.opportunities[1].text, '观察 落石');
  assert.equal(output.opportunities[1].promisesOutcome, false);
  input.actions.reverse();
  assert.deepEqual(projectExperience(input), output);
  assert(Object.isFrozen(output) && Object.isFrozen(output.identity) && Object.isFrozen(output.memories[0].source.events));
  assert(!Object.isFrozen(input) && !Object.isFrozen(input.identity));
});

test('unused private-shaped extras cannot affect this public-input projection; authorized actions are a positive control', () => {
  const first = experience(), second = experience();
  first.privateState = { hiddenNpcAlive: true, seed: 'secret-a' };
  second.privateState = { hiddenNpcAlive: false, seed: 'secret-b' };
  first.actions[0].secretEligibility = true; second.actions[0].secretEligibility = false;
  first.story.items[0].receipt.decision.events[0].payload.hidden = true;
  second.story.items[0].receipt.decision.events[0].payload.hidden = false;
  assert.deepEqual(projectExperience(first), projectExperience(second));
  second.actions.pop();
  assert.notDeepEqual(projectExperience(first).opportunities, projectExperience(second).opportunities);
  assert(!JSON.stringify(projectExperience(first)).includes('secret-a'));
});

test('unknown, known-negative and remembered facts do not become a second private eligibility engine', () => {
  const initial = experience(), changed = experience();
  changed.view.knownFacts = [{ id: 'clue_rockslide', label: '曾见落石' }];
  changed.view.currentFacts = [{ id: 'fact_investigation_negative', label: '已查明未发现' }];
  assert.deepEqual(projectExperience(initial).opportunities, projectExperience(changed).opportunities);
  changed.actions = [];
  assert.deepEqual(projectExperience(changed).opportunities, []);
});

test('every identity/revision disagreement fails before producing offers or memories', () => {
  for (const field of ['saveId', 'branchId', 'ruleVersion', 'canonVersion', 'canonArtifactHash']) {
    for (const target of ['view', 'stand']) {
      const input = experience();
      (target === 'view' ? input.view : input.view.sceneSpec.stand)[field] = 'different';
      throwsCode(() => projectExperience(input), 'GENESIS_IDENTITY_MISMATCH');
    }
  }
  for (const target of ['view', 'stand']) {
    const input = experience(); (target === 'view' ? input.view : input.view.sceneSpec.stand).revision--;
    throwsCode(() => projectExperience(input), 'GENESIS_IDENTITY_MISMATCH');
  }
  throwsCode(() => projectExperience(experience(), { ...identity, canonVersion: 'other' }), 'GENESIS_IDENTITY_MISMATCH');
  const branch = experience(); branch.identity.branchId = 'unimplemented-branch';
  throwsCode(() => projectExperience(branch), 'GENESIS_IDENTITY_MISMATCH');
});

test('duplicate action IDs and malformed actionable text fail; labels are only bounded presentation', () => {
  const duplicate = experience(); duplicate.actions.push({ ...duplicate.actions[0], text: '不同指令' });
  throwsCode(() => projectExperience(duplicate), 'GENESIS_ACTIONS_MISMATCH');
  for (const text of ['', ' ', 'x'.repeat(8001), null]) {
    const input = experience(); input.actions[0].text = text;
    throwsCode(() => projectExperience(input), 'GENESIS_ACTIONS_MISMATCH');
  }
  const input = experience(); input.actions[0].label = '🌾'.repeat(100);
  const offered = projectExperience(input).opportunities.find(o => o.kind === 'observe');
  assert.equal([...offered.title].length, 80); assert.equal(offered.titleTruncated, true);
  assert.equal(offered.text, input.actions[0].text);
});

test('a pending request stays exact after refreshed eligibility removes its original opportunity', () => {
  const original = prepareActivation(projectExperience(experience(2)), 'genesis:observe:obstacle_rockslide', key(90));
  const reloaded = JSON.parse(JSON.stringify(original));
  const later = experience(20); later.actions = [];
  throwsCode(() => prepareActivation(projectExperience(later), original.opportunityId, key(91)), 'GENESIS_UNKNOWN_OPPORTUNITY');
  assert.deepEqual(original.request, { text: '观察 落石', expectedRevision: 2, idempotencyKey: key(90), requestNarrative: false });
  assert.deepEqual(matchReceipt(reloaded, receipt(3, { key: key(90) })), {
    status: 'confirmed', decision: 'accepted', outcome: 'success', saveId: identity.saveId,
    requestKey: key(90), resultingRevision: 3, eventIds: [key(1003)] });
  assert.equal(matchReceipt(reloaded, null).status, 'unknown');
  assert.equal(reloaded.request.expectedRevision, 2);
});

test('receipt recovery checks request key, committed revision, save, rule and current branch', () => {
  const pending = prepareActivation(projectExperience(experience(2)), 'genesis:observe:obstacle_rockslide', key(90));
  const mutate = [r => { r.idempotencyKey = key(91); }, r => { r.saveId = 'game-' + '2'.repeat(64); },
    r => { r.rulesVersion = 'other'; }, r => { r.branchId = 'other'; },
    r => { r.decision.events[0].beforeRevision = 1; }, r => { delete r.decision.events[0].branchId; }];
  for (const change of mutate) {
    const r = receipt(3, { key: key(90) }); change(r);
    throwsCode(() => matchReceipt(pending, r), 'GENESIS_RECEIPT_MISMATCH');
  }
  throwsCode(() => matchReceipt(pending, receipt(4, { key: key(90) })), 'GENESIS_RECEIPT_MISMATCH');
});

test('rejected and clarification receipts confirm decisions without inventing a committed memory', () => {
  const pending = prepareActivation(projectExperience(experience(2)), 'genesis:observe:obstacle_rockslide', key(90));
  for (const status of ['rejected', 'clarify']) {
    const r = receipt(2, { key: key(90) }); r.decision = { status, revision: 2 };
    assert.equal(matchReceipt(pending, r).decision, status);
    assert.equal(matchReceipt(pending, r).outcome, null);
    const input = experience(2); input.story.items[0].receipt = r;
    throwsCode(() => projectExperience(input), 'GENESIS_RECEIPT_MISMATCH');
  }
});

test('same-revision late text updates preserve memory identity and provenance, without rewriting historical meaning', () => {
  const input = experience(2); input.story.items[0].text = null; input.story.items[0].source = null;
  const early = projectExperience(input);
  input.story.items[0].text = '那时渡口尚浅。后来已通，是另一件事。'; input.story.items[0].source = 'deterministic';
  const late = projectExperience(input);
  assert.equal(early.sourceRevision, late.sourceRevision);
  assert.equal(early.memories[0].id, late.memories[0].id);
  assert.deepEqual(early.memories[0].source, late.memories[0].source);
  assert.equal(early.memories[0].textPreview, null);
  assert.equal(late.memories[0].textPreview, input.story.items[0].text);
  assert.equal(late.memories[0].textTruncated, false);
});

test('accepted legal failure is an attempt; legacy outcome remains explicitly unspecified', () => {
  const failure = experience(2); failure.story.items[0].receipt = receipt(2, { outcome: 'legal_failure', type: 'combat.resolved' });
  const memory = projectExperience(failure).memories[0];
  assert.equal(memory.outcome, 'legal_failure'); assert.equal(memory.title, '一次已结算的尝试');
  const old = experience(2), r = old.story.items[0].receipt;
  for (const field of ['branchId', 'rulesVersion', 'clockMinute', 'rng']) delete r[field];
  delete r.decision.outcome; delete r.decision.events[0].branchId;
  assert.equal(projectExperience(old).memories[0].outcome, 'unspecified-legacy');
  r.decision.events[0].branchId = null;
  throwsCode(() => projectExperience(old), 'GENESIS_RECEIPT_MISMATCH');
  delete r.decision.events[0].branchId;
  r.decision = { status: 'rejected', revision: 2 };
  const pending = prepareActivation(projectExperience(experience(2)), 'genesis:observe:obstacle_rockslide', r.idempotencyKey);
  throwsCode(() => matchReceipt(pending, r), 'GENESIS_RECEIPT_MISMATCH');
});

test('future, duplicate, mixed-rule or broken-transition story provenance fails closed', () => {
  const mutations = [input => { input.story.items[0].receipt = receipt(3); },
    input => { input.story.items.push(structuredClone(input.story.items[0])); },
    input => { input.story.items[0].receipt.decision.events[0].ruleVersion = 'other'; },
    input => { input.story.items[0].receipt.decision.events[0].afterRevision = 99; },
    input => { input.story.items[0].receipt.decision.events.push(structuredClone(input.story.items[0].receipt.decision.events[0])); },
    input => { input.story.nextBefore = 2; }];
  for (const mutate of mutations) {
    const input = experience(2); mutate(input);
    assert.throws(() => projectExperience(input), GenesisContractError);
  }
  const input = experience(2), earlier = receipt(1); earlier.decision.events[0].id = key(1002);
  input.story.items.push({ receipt: earlier, text: null, source: null });
  throwsCode(() => projectExperience(input), 'GENESIS_STORY_MISMATCH');
});

test('a 900 KB-class public core has a <=24 KB projection; previews are Unicode-safe and full prose remains solely in story', () => {
  const input = experience(100);
  input.story.items = Array.from({ length: 100 }, (_, i) => ({ receipt: receipt(i + 1),
    text: '🌾旧事'.repeat(730), source: 'deterministic' }));
  const before = JSON.stringify(input), output = projectExperience(input);
  assert(Buffer.byteLength(before) > 800000 && Buffer.byteLength(before) < 950000);
  assert(Buffer.byteLength(JSON.stringify(output)) <= GENESIS_PROJECTION_MAX_BYTES);
  assert(output.memories.length <= 12);
  assert.equal(output.memoryWindow.omittedCount, 100 - output.memories.length);
  assert.equal(output.memoryWindow.hasMore, true);
  assert.equal(output.memories.at(-1).revision, 100);
  assert.equal([...output.memories[0].textPreview].length, 80);
  assert.equal(output.memories[0].textTruncated, true);
  assert.equal(JSON.stringify(input), before);
  assert(!Object.hasOwn(output.memories[0], 'text'));
});

test('bounded offer windows never truncate executable text or conceal how many page entries were omitted', () => {
  const input = experience(2);
  input.actions = Array.from({ length: 30 }, (_, i) => ({ id: `observe:${String(i).padStart(2, '0')}`,
    kind: 'observe', label: '长指令的公开入口', text: '公开指令'.repeat(500) }));
  const output = projectExperience(input);
  assert(output.opportunities.length > 0 && output.opportunities.length < 30);
  assert.equal(output.opportunityWindow.omittedCount, 30 - output.opportunities.length);
  assert.equal(output.opportunityWindow.hasMore, true);
  for (const offered of output.opportunities) {
    const activation = prepareActivation(output, offered.id, key(99));
    assert.equal(activation.request.text, input.actions.find(a => a.id === offered.actionId).text);
  }
  assert(Buffer.byteLength(JSON.stringify(output)) <= GENESIS_PROJECTION_MAX_BYTES);
});

test('integer overflow and altered persisted activation metadata are rejected', () => {
  const output = JSON.parse(JSON.stringify(projectExperience(experience(2))));
  output.sourceRevision = Number.MAX_SAFE_INTEGER;
  throwsCode(() => prepareActivation(output, output.opportunities[0].id, key(99)), 'GENESIS_INVALID_ACTIVATION');
  const pending = JSON.parse(JSON.stringify(prepareActivation(projectExperience(experience(2)), 'genesis:observe:obstacle_rockslide', key(99))));
  pending.request.expectedRevision = 3;
  throwsCode(() => matchReceipt(pending, null), 'GENESIS_INVALID_ACTIVATION');
});

test('typed pickup, quest and return keep the exact public payload and use the existing typed turn endpoint', () => {
  for (const intent of [{ kind: 'acquire_item', payload: { itemId: 'item_rope', quantity: 1 } },
    { kind: 'quest', payload: { questId: 'quest_first_clearance', choiceId: 'claim_reward' } },
    { kind: 'move', payload: { destinationId: 'loc_luhuadu' } }]) {
    const input = experience(2);
    input.actions = [{ id: intent.kind + ':public-action', kind: intent.kind, label: '已有行动', text: '已有公开建议原文', intent }];
    const projected = projectExperience(input), activation = prepareActivation(projected, projected.opportunities[0].id, key(99));
    assert.equal(activation.route, '/api/turns');
    assert.deepEqual(activation.request, { intent: { ...intent, saveId: identity.saveId, actorId: 'pc_test',
      branchId: 'root', expectedRevision: 2, idempotencyKey: key(99) }, requestNarrative: false });
    assert.equal(matchReceipt(JSON.parse(JSON.stringify(activation)), receipt(3, { key: key(99) })).status, 'confirmed');
    input.actions = []; input.game.save.state.playerId = 'changed';
    assert.equal(activation.request.intent.actorId, 'pc_test');
  }
});

test('mixed playerSave identities and unexpected typed payload keys cannot silently become free-text proposals', () => {
  const badSave = experience(2); badSave.game.save.revision = 1;
  throwsCode(() => projectExperience(badSave), 'GENESIS_IDENTITY_MISMATCH');
  const badAction = experience(2); badAction.actions[0].intent = { kind: 'observe', payload: { targetId: 'obstacle_rockslide', secret: true } };
  throwsCode(() => projectExperience(badAction), 'GENESIS_ACTIONS_MISMATCH');
  badAction.actions[0].kind = 'quest'; badAction.actions[0].intent = { kind: 'quest', payload: { questId: 'q', choiceId: 'c', secret: true } };
  throwsCode(() => projectExperience(badAction), 'GENESIS_ACTIONS_MISMATCH');
});
