/**
 * R06 candidate: deterministic presentation of the host's PUBLIC experience.
 * This module owns no auth, world state, RNG, grants, database, or HTTP service.
 * Only the existing host turn transaction can accept an action and emit events.
 */
export const GENESIS_RUNTIME_VERSION = "genesis-public-opportunities-r06-v1";
export const GENESIS_PROJECTION_MAX_BYTES = 24000;
const identityKeys = ["saveId", "branchId", "ruleVersion", "canonVersion", "canonArtifactHash"];
const kinds = new Set(["move", "observe", "talk", "use_item", "combat", "acquire_item", "quest"]);
const uuid = value => typeof value === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const integer = value => Number.isSafeInteger(value) && value >= 0;
const text = (value, max) => typeof value === "string" && value.length > 0 && value.length <= max && !!value.trim();
const sameIdentity = (left, right) => object(right) && identityKeys.every(key => left[key] === right[key]);
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const bytes = value => new TextEncoder().encode(JSON.stringify(value)).length;
function preview(value, limit) {
  if (value === null) return { value: null, truncated: false };
  let output = "", length = 0;
  for (const character of value) {
    if (length === limit) return { value: output, truncated: true };
    output += character; length++;
  }
  return { value: output, truncated: false };
}
function boundedItems(items, limit, maxCount = items.length) {
  const chosen = [];
  let size = 2;
  for (const item of items) {
    if (chosen.length === maxCount) break;
    const increment = bytes(item) + (chosen.length > 0 ? 1 : 0);
    if (size + increment > limit) continue;
    chosen.push(item); size += increment;
  }
  return chosen;
}

export class GenesisContractError extends Error {
  constructor(code) { super(code); this.name = "GenesisContractError"; this.code = code; }
}
const requireValue = (ok, code) => { if (!ok) throw new GenesisContractError(code); };
function freeze(value) {
  for (const item of Object.values(value)) if (object(item) || Array.isArray(item)) freeze(item);
  return Object.freeze(value);
}
function identityOf(value) {
  requireValue(object(value) && typeof value.saveId === "string" && /^game-[a-f0-9]{64}$/.test(value.saveId) && value.branchId === "root" &&
    text(value.ruleVersion, 200) && text(value.canonVersion, 200) &&
    (value.canonArtifactHash === null || (typeof value.canonArtifactHash === "string" && /^sha256:[a-f0-9]{64}$/i.test(value.canonArtifactHash))), "GENESIS_IDENTITY_MISMATCH");
  return Object.fromEntries(identityKeys.map(key => [key, value[key]]));
}
function publicIntent(value, expectedKind) {
  if (value === undefined) return undefined;
  const code = "GENESIS_ACTIONS_MISMATCH";
  requireValue(object(value) && value.kind === expectedKind && object(value.payload) &&
    Object.keys(value).every(key => ["kind", "payload"].includes(key)), code);
  const fields = { move: ["destinationId"], acquire_item: ["itemId", "quantity"], quest: ["questId", "choiceId"] }[value.kind];
  requireValue(fields && Object.keys(value.payload).length === fields.length &&
    fields.every(key => key === "quantity" ? Number.isSafeInteger(value.payload[key]) && value.payload[key] > 0 :
      text(value.payload[key], 200)), code);
  return { kind: value.kind, payload: Object.fromEntries(fields.map(key => [key, value.payload[key]])) };
}

/** Validate the exposed receipt binding; not an independent rule evaluator. */
function receiptBinding(receipt, identity, boundary, { acceptedOnly = false } = {}) {
  const code = "GENESIS_RECEIPT_MISMATCH";
  requireValue(object(receipt) && receipt.saveId === identity.saveId && uuid(receipt.idempotencyKey) &&
    integer(receipt.resultingRevision) && receipt.resultingRevision <= boundary && object(receipt.decision), code);
  const current = Object.hasOwn(receipt, "branchId") || Object.hasOwn(receipt, "rulesVersion");
  requireValue(!current || (receipt.branchId === identity.branchId && receipt.rulesVersion === identity.ruleVersion), code);
  const decision = receipt.decision, accepted = decision.status === "accepted";
  requireValue(["accepted", "rejected", "clarify"].includes(decision.status) && (!acceptedOnly || accepted), code);
  if (!accepted) {
    // A legacy noncommitted receipt has no rule binding. Do not guess it.
    requireValue(current && decision.revision === receipt.resultingRevision, code);
    return { accepted: false, outcome: null, events: [] };
  }
  requireValue(receipt.resultingRevision > 0 && decision.nextRevision === receipt.resultingRevision &&
    Array.isArray(decision.events) && decision.events.length > 0 && decision.events.length <= 128 &&
    (current ? ["success", "legal_failure"].includes(decision.outcome) : decision.outcome === undefined), code);
  const seen = new Set();
  const events = decision.events.map(event => {
    requireValue(object(event) && uuid(event.id) && !seen.has(event.id) &&
      event.saveId === identity.saveId && (event.branchId === undefined ? "root" : event.branchId) === identity.branchId &&
      (!current || event.branchId === identity.branchId) &&
      event.ruleVersion === identity.ruleVersion && event.source === "RULES" &&
      event.beforeRevision === receipt.resultingRevision - 1 && event.afterRevision === receipt.resultingRevision &&
      text(event.type, 200) && text(event.occurredAt, 100), code);
    seen.add(event.id);
    // Do not copy event payloads, state deltas, seeds, fingerprints or unknown fields.
    return { eventId: event.id, type: event.type, occurredAt: event.occurredAt };
  });
  return { accepted: true, outcome: current ? decision.outcome : "unspecified-legacy", events };
}

const memoryLabels = new Map([
  ["quest.completed", "一次任务完成"], ["quest.reward_claimed", "一次奖励领取"],
  ["move.bypassed", "一次绕路通行"], ["observe.result", "一次观察"],
  ["talk.topic_learned", "一次交谈中的获知"], ["talk.occurred", "一次交谈"],
  ["item.acquired", "一次取得"], ["item.consumed", "一次使用"],
  ["combat.resolved", "一次应对"], ["cultivate.attempted", "一次修炼"],
  ["move.blocked", "一次未能成行的尝试"], ["move.arrived", "一次抵达"],
]);
const ferryWitnessIdentity = Object.freeze({
  ruleVersion: "prologue-v1.3-transcendence-r06-candidate",
  canonVersion: "prologue-canon-v1.1-candidate",
  canonArtifactHash: "sha256:04ace8867f5c52e70529a6c0f9a6eaaf647e8ab33dbcc095bd7c83e1f0b88395",
});
/**
 * A historical label derived only from the committed public receipt. It does
 * not query current world/NPC state or promote remembered state to current fact.
 * receiptBinding must already have validated all event identities/transitions.
 */
function ferryWitnessMemory(receipt, identity) {
  if (identity.branchId !== "root" || !Object.entries(ferryWitnessIdentity).every(([key, value]) => identity[key] === value) ||
    receipt.branchId !== "root" || receipt.rulesVersion !== ferryWitnessIdentity.ruleVersion ||
    receipt.decision.status !== "accepted" || receipt.decision.outcome !== "success") return null;
  const events = receipt.decision.events.filter(event => event.type === "talk.occurred" && event.source === "RULES" &&
    event.branchId === "root" && event.ruleVersion === ferryWitnessIdentity.ruleVersion &&
    object(event.payload) && event.payload.npcId === "npc_cenjiu" && event.payload.topicTag === "obstacle_rockslide");
  // An ambiguous receipt cannot choose its historical claim by event order.
  if (events.length !== 1) return null;
  const event = events[0], witness = event.payload.ferryWitness;
  if (!object(witness) || Object.keys(witness).length !== 5 ||
    !["schemaVersion", "locationId", "ferryState", "observedAtMinute", "atRevision"].every(key => Object.hasOwn(witness, key)) ||
    witness.schemaVersion !== 1 ||
    witness.locationId !== "loc_luhuadu" || typeof witness.ferryState !== "string" ||
    !["aground", "clear"].includes(witness.ferryState) || !integer(witness.observedAtMinute) ||
    witness.observedAtMinute !== receipt.clockMinute ||
    witness.atRevision !== event.afterRevision || event.afterRevision !== event.beforeRevision + 1) return null;
  const clear = witness.ferryState === "clear";
  return {
    title: clear ? "渡口交谈 · 当时已脱浅" : "渡口交谈 · 当时仍搁浅",
    text: `第 ${witness.observedAtMinute} 分钟，岑九在芦花渡与你交谈时见到：${clear ? "渡船已不再搁浅" : "渡船仍搁在浅处"}。此为那次交谈的见证。`,
  };
}
function memoryTitle(events, outcome) {
  if (outcome === "legal_failure") return "一次已结算的尝试";
  for (const [type, label] of memoryLabels) if (events.some(event => event.type === type)) return label;
  return "一次行动";
}

/**
 * Input is the authenticated host's /experience core, INCLUDING its already
 * public actions. Determinism here cannot prove that the host projection itself
 * reveals no hidden information. Only the explicitly admitted R06 public ferry
 * witness is read from event payloads; unknown fields are never copied/read.
 */
export function projectExperience(experience, expectedIdentity) {
  requireValue(object(experience) && experience.schemaVersion === 1 && integer(experience.revision), "GENESIS_INVALID_EXPERIENCE");
  const identity = identityOf(experience.identity), revision = experience.revision, view = experience.view;
  requireValue(expectedIdentity === undefined || sameIdentity(identity, identityOf(expectedIdentity)), "GENESIS_IDENTITY_MISMATCH");
  requireValue(object(view) && view.schemaVersion === 1 && view.revision === revision && sameIdentity(identity, view), "GENESIS_IDENTITY_MISMATCH");
  if (view.sceneSpec !== null) {
    requireValue(object(view.sceneSpec) && object(view.sceneSpec.stand) &&
      sameIdentity(identity, view.sceneSpec.stand) && view.sceneSpec.stand.revision === revision &&
      view.sceneSpec.stand.placeId === view.place?.id, "GENESIS_IDENTITY_MISMATCH");
  }
  // `game.save` is the host's existing whitelisted playerSave projection, never
  // a raw authority save. Only its identity and public player ID are read here.
  const save = experience.game?.save;
  requireValue(object(save) && save.revision === revision && sameIdentity(identity, {
    ...Object.fromEntries(identityKeys.map(key => [key, save[key]])),
    branchId: save.branchId ?? "root", canonArtifactHash: save.canonArtifactHash ?? null,
  }) && text(save.state?.playerId, 200), "GENESIS_IDENTITY_MISMATCH");
  const actorId = save.state.playerId;
  requireValue(Array.isArray(experience.actions) && experience.actions.length <= 256, "GENESIS_ACTIONS_MISMATCH");
  const seenActions = new Set();
  const availableOpportunities = experience.actions.map(action => {
    requireValue(object(action) && text(action.id, 200) && kinds.has(action.kind) && text(action.label, 500) &&
      text(action.text, 8000) && !seenActions.has(action.id), "GENESIS_ACTIONS_MISMATCH");
    seenActions.add(action.id);
    const title = preview(action.label, 80);
    const intent = publicIntent(action.intent, action.kind);
    return { id: "genesis:" + action.id, actionId: action.id, kind: action.kind, title: title.value, titleTruncated: title.truncated,
      text: action.text, ...(intent ? { intent } : {}), optional: true, promisesOutcome: false };
  }).sort((a, b) => compare(a.id, b.id));
  const story = experience.story;
  requireValue(object(story) && Array.isArray(story.items) && story.items.length <= 100 &&
    (story.nextBefore === null || (integer(story.nextBefore) && story.nextBefore < revision)), "GENESIS_STORY_MISMATCH");
  const revisions = new Set(), turns = new Set(), eventIds = new Set();
  let textCharacters = 0;
  const availableMemories = story.items.map(item => {
    requireValue(object(item) && (item.text === null || (typeof item.text === "string" && item.text.length <= 100000)) &&
      [null, "model", "deterministic", "legacy"].includes(item.source), "GENESIS_STORY_MISMATCH");
    textCharacters += item.text?.length ?? 0;
    requireValue(textCharacters <= 850000, "GENESIS_STORY_MISMATCH");
    const binding = receiptBinding(item.receipt, identity, revision, { acceptedOnly: true });
    const r = item.receipt.resultingRevision, turnId = item.receipt.idempotencyKey;
    requireValue(!revisions.has(r) && !turns.has(turnId), "GENESIS_STORY_MISMATCH");
    revisions.add(r); turns.add(turnId);
    for (const event of binding.events) {
      requireValue(!eventIds.has(event.eventId), "GENESIS_STORY_MISMATCH");
      eventIds.add(event.eventId);
    }
    const ferryMemory = ferryWitnessMemory(item.receipt, identity);
    const excerpt = preview(ferryMemory ? ferryMemory.text : item.text, 80);
    return { id: "memory:" + identity.saveId + ":" + turnId, revision: r, turnId,
      title: ferryMemory ? ferryMemory.title : memoryTitle(binding.events, binding.outcome), outcome: binding.outcome,
      source: { kind: "committed-public-receipt", identity, revision: r, turnId,
        events: binding.events.slice(0, 8), omittedEventCount: Math.max(0, binding.events.length - 8) },
      textPreview: excerpt.value, textTruncated: excerpt.truncated, textSource: ferryMemory ? "deterministic" : item.source };
  }).sort((a, b) => a.revision - b.revision);
  requireValue(story.nextBefore === null || (availableMemories.length > 0 && story.nextBefore < availableMemories[0].revision), "GENESIS_STORY_MISMATCH");
  // These are bounded windows over THIS received page. They make no claim about
  // the number of all historical turns. Full text/receipts stay in host story.
  const opportunities = boundedItems(availableOpportunities, 12000);
  const memories = boundedItems(availableMemories.slice(-12).reverse(), 10000, 12).reverse();
  const window = (pageCount, count) => ({ pageCount, omittedCount: pageCount - count, hasMore: pageCount > count });
  const result = { schemaVersion: 1, providerVersion: GENESIS_RUNTIME_VERSION, identity,
    actorId, sourceRevision: revision, opportunities, memories, nextBefore: story.nextBefore,
    opportunityWindow: window(availableOpportunities.length, opportunities.length),
    memoryWindow: window(availableMemories.length, memories.length) };
  requireValue(bytes(result) <= GENESIS_PROJECTION_MAX_BYTES, "GENESIS_OUTPUT_BUDGET");
  return freeze(result);
}

/**
 * Freeze one proposal before sending it. Persist/retry THIS exact request and
 * key after an uncertain outcome; never rebuild it from a refreshed offer list.
 * The host still authenticates, interprets, validates and atomically commits it.
 */
export function prepareActivation(projected, opportunityId, idempotencyKey) {
  requireValue(object(projected) && projected.schemaVersion === 1 && projected.providerVersion === GENESIS_RUNTIME_VERSION &&
    integer(projected.sourceRevision) && projected.sourceRevision < Number.MAX_SAFE_INTEGER &&
    Array.isArray(projected.opportunities) && uuid(idempotencyKey), "GENESIS_INVALID_ACTIVATION");
  const identity = identityOf(projected.identity);
  requireValue(text(projected.actorId, 200), "GENESIS_INVALID_ACTIVATION");
  const selected = projected.opportunities.filter(item => object(item) && item.id === opportunityId);
  requireValue(selected.length === 1, "GENESIS_UNKNOWN_OPPORTUNITY");
  const opportunity = selected[0];
  requireValue(text(opportunity.actionId, 200) && opportunity.id === "genesis:" + opportunity.actionId &&
    text(opportunity.text, 8000), "GENESIS_INVALID_ACTIVATION");
  const intent = publicIntent(opportunity.intent, opportunity.kind);
  const request = intent ? { intent: { ...intent, saveId: identity.saveId, actorId: projected.actorId,
    branchId: identity.branchId, expectedRevision: projected.sourceRevision, idempotencyKey }, requestNarrative: false } :
    { text: opportunity.text, expectedRevision: projected.sourceRevision, idempotencyKey, requestNarrative: false };
  return freeze({ schemaVersion: 1, providerVersion: GENESIS_RUNTIME_VERSION, saveId: identity.saveId,
    identity, actorId: projected.actorId, sourceRevision: projected.sourceRevision, idempotencyKey,
    actionId: opportunity.actionId, opportunityId, text: opportunity.text,
    route: intent ? "/api/turns" : "/api/games/" + identity.saveId + "/turns", request });
}

/**
 * Recover an original request by its exposed receipt identity. null means
 * unknown, not cancelled/not-sent. No latest projection is required: the action
 * may have disappeared since it committed. The host owns request fingerprint
 * verification; this function cannot attest to raw text or authorize a write.
 */
export function matchReceipt(activation, receipt) {
  requireValue(object(activation) && activation.schemaVersion === 1 && activation.providerVersion === GENESIS_RUNTIME_VERSION &&
    integer(activation.sourceRevision) && activation.sourceRevision < Number.MAX_SAFE_INTEGER && object(activation.request) &&
    uuid(activation.idempotencyKey) && text(activation.actorId, 200) &&
    text(activation.actionId, 200) && activation.opportunityId === "genesis:" + activation.actionId &&
    text(activation.text, 8000) && activation.request.requestNarrative === false, "GENESIS_INVALID_ACTIVATION");
  const identity = identityOf(activation.identity);
  requireValue(activation.saveId === identity.saveId, "GENESIS_INVALID_ACTIVATION");
  const typed = activation.route === "/api/turns", requestIdentity = typed ? activation.request.intent : activation.request;
  requireValue(object(requestIdentity) && requestIdentity.expectedRevision === activation.sourceRevision &&
    requestIdentity.idempotencyKey === activation.idempotencyKey, "GENESIS_INVALID_ACTIVATION");
  if (typed) {
    requireValue(requestIdentity.saveId === identity.saveId && requestIdentity.actorId === activation.actorId &&
      requestIdentity.branchId === identity.branchId, "GENESIS_INVALID_ACTIVATION");
    publicIntent({ kind: requestIdentity.kind, payload: requestIdentity.payload }, requestIdentity.kind);
  } else requireValue(activation.route === "/api/games/" + identity.saveId + "/turns" &&
    activation.request.text === activation.text, "GENESIS_INVALID_ACTIVATION");
  if (receipt === null) return freeze({ status: "unknown", saveId: identity.saveId, requestKey: activation.idempotencyKey });
  requireValue(receipt?.idempotencyKey === activation.idempotencyKey, "GENESIS_RECEIPT_MISMATCH");
  const binding = receiptBinding(receipt, identity, activation.sourceRevision + 1);
  requireValue(receipt.resultingRevision === activation.sourceRevision + (binding.accepted ? 1 : 0), "GENESIS_RECEIPT_MISMATCH");
  return freeze({ status: "confirmed", decision: receipt.decision.status, outcome: binding.outcome,
    saveId: identity.saveId, requestKey: receipt.idempotencyKey, resultingRevision: receipt.resultingRevision,
    eventIds: binding.events.map(event => event.eventId) });
}

const omega = Object.freeze({
  ruleVersion:'omega-ferry-dev-v1', canonVersion:'omega-ferry-dev:067ce8db93cfe0105141c89755044ad09dfb2ad73a77dd6d4178edfc2abe211d',
  canonArtifactHash:'sha256:ee4237a75d64729cdfba08937dc40f81855e59c90bd5c88fc4eb24e29a2a4572',visibilityPolicyVersion:'p1-n3-author-view-v1',
});

// Match the host PresentationEnvelopeV2 contract before prose can become a memory.
// Hashes bind identities here; the authenticated host remains the content authority.
function omegaPublication(p,item) {
  const digest=value=>typeof value==='string' && /^sha256:[a-f0-9]{64}$/.test(value);
  if (!text(p.turnId,200) || !digest(p.receiptDigest) || !text(p.policyVersion,200) ||
      !integer(p.worldRevision) || !integer(p.presentationRevision)) return false;
  if (p.status==='not_requested') return p.taskId===null && p.generationMode==='none' &&
    p.publication===null && item.text===null;
  if (!text(p.taskId,200) || !['fixture','provider','deterministic'].includes(p.generationMode)) return false;
  if (p.status==='published') return typeof item.text==='string' && object(p.publication) &&
    text(p.publication.publicationId,200) && digest(p.publication.contentHash) &&
    ['plain-text-v2','plain-text-v1','json-prose-v1'].includes(p.publication.bodyProtocol);
  return ['pending','failed','withheld','revoked'].includes(p.status) && p.publication===null && item.text===null;
}

/** The original request returned by prepareActivation remains the only recoverable action identity. */
export function projectOmegaExperience(experience,expectedScope) {
  const scope=experience?.scope;
  requireValue(object(scope) && object(expectedScope) && sameIdentity(identityOf(scope),identityOf(expectedScope)) &&
    sameIdentity(identityOf(scope),identityOf(experience.identity)) && integer(scope.deletionEpoch) &&
    scope.deletionEpoch===expectedScope.deletionEpoch && scope.visibilityPolicyVersion===expectedScope.visibilityPolicyVersion &&
    Object.entries(omega).every(([k,v])=>scope[k]===v),'GENESIS_OMEGA_SCOPE_MISMATCH');
  for (const item of experience.story?.items??[]) {
    const p=item?.presentation;
    requireValue(object(p) && object(p.scope) && sameIdentity(identityOf(scope),identityOf(p.scope)) &&
      scope.deletionEpoch===p.scope.deletionEpoch && scope.visibilityPolicyVersion===p.scope.visibilityPolicyVersion &&
      p.worldRevision===item.receipt?.resultingRevision && p.turnId===item.receipt.idempotencyKey &&
      omegaPublication(p,item),
      'GENESIS_OMEGA_PUBLICATION_MISMATCH');
  }
  return projectExperience(experience,expectedScope);
}
