import test from 'node:test';
import assert from 'node:assert/strict';
import {projectOmegaExperience,prepareActivation,matchReceipt,GenesisContractError} from '../index.mjs';

// Synthetic public contract; actual rules and the authenticated host are separate checks.
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const scope={saveId:'game-'+'1'.repeat(64),branchId:'root',deletionEpoch:0,
  ruleVersion:'omega-ferry-dev-v1',canonVersion:'omega-ferry-dev:067ce8db93cfe0105141c89755044ad09dfb2ad73a77dd6d4178edfc2abe211d',
  canonArtifactHash:'sha256:ee4237a75d64729cdfba08937dc40f81855e59c90bd5c88fc4eb24e29a2a4572',visibilityPolicyVersion:'p1-n3-author-view-v1'};
function experience() {
  return {schemaVersion:1,scope:{...scope},identity:{...scope},revision:1,
    view:{schemaVersion:1,...scope,revision:1,place:{id:'loc_luhuadu'},sceneSpec:null},
    game:{save:{...scope,revision:1,state:{playerId:'pc_review'}}},
    actions:[{id:'omega.ferry.waive',kind:'talk',label:'免去留绳之约',text:'对岑九说：免去留绳之约'}],
    story:{nextBefore:null,items:[{text:'岑九答应留绳。',source:'deterministic',
      presentation:{scope:{...scope},worldRevision:1,presentationRevision:2,turnId:id(1),
        receiptDigest:'sha256:'+'a'.repeat(64),policyVersion:'omega-review',taskId:id(3),generationMode:'fixture',
        status:'published',publication:{publicationId:id(4),contentHash:'sha256:'+'b'.repeat(64),bodyProtocol:'plain-text-v2'}},
      receipt:{saveId:scope.saveId,branchId:'root',rulesVersion:scope.ruleVersion,idempotencyKey:id(1),
        resultingRevision:1,decision:{status:'accepted',outcome:'success',nextRevision:1,events:[{
          id:id(2),saveId:scope.saveId,branchId:'root',ruleVersion:scope.ruleVersion,source:'RULES',
          beforeRevision:0,afterRevision:1,type:'omega.ferry.speech',occurredAt:'2026-12-07T00:00:00Z',
          payload:{speaker:'npc_cenjiu',utterance:'我留到下一趟船。'}}]}}}]}};
}
const rejected=input=>assert.throws(()=>projectOmegaExperience(input,scope),error=>
  error instanceof GenesisContractError && error.code==='GENESIS_OMEGA_PUBLICATION_MISMATCH');
test('Omega published memory preserves the optional original host action and unknown receipt',()=>{
  const input=experience(),copy=structuredClone(input),projection=projectOmegaExperience(input,scope);
  assert.equal(projection.memories[0].textPreview,'岑九答应留绳。');assert.deepEqual(input,copy);
  const activation=prepareActivation(projection,'genesis:omega.ferry.waive',id(8));
  assert.equal(activation.request.requestNarrative,false);assert.equal(activation.request.idempotencyKey,id(8));
  assert.equal(matchReceipt(activation,null).status,'unknown');
});
test('Omega never turns an unbound or malformed publication into a memory excerpt',()=>{
  for(const change of [p=>{p.publication=null;},p=>{p.publication.publicationId='';},
    p=>{p.publication.contentHash='unverified';},p=>{p.publication.bodyProtocol='future-protocol';},
    p=>{p.receiptDigest='';},p=>{p.taskId=null;},p=>{p.generationMode='none';},p=>{p.policyVersion='';}]) {
    const input=experience();change(input.story.items[0].presentation);rejected(input);
  }
});
test('Omega accepts only legal unpublished status, task and publication combinations',()=>{
  for(const status of ['pending','failed','withheld','revoked','not_requested']) {
    const input=experience(),item=input.story.items[0],p=item.presentation;
    item.text=null;p.status=status;p.publication=null;
    if(status==='not_requested'){p.taskId=null;p.generationMode='none';}
    assert.equal(projectOmegaExperience(input,scope).memories[0].textPreview,null);
    p.publication={publicationId:id(4),contentHash:'sha256:'+'b'.repeat(64),bodyProtocol:'plain-text-v2'};
    rejected(input);
  }
  const unknown=experience();unknown.story.items[0].text=null;unknown.story.items[0].presentation.status='unknown';
  unknown.story.items[0].presentation.publication=null;rejected(unknown);
});
test('Omega retains full scope and receipt identity checks before memory or offers are returned',()=>{
  const input=experience();input.story.items[0].presentation.scope.deletionEpoch++;
  rejected(input);
  const foreign=experience();foreign.story.items[0].receipt.saveId='game-'+'2'.repeat(64);
  assert.throws(()=>projectOmegaExperience(foreign,scope),error=>error instanceof GenesisContractError && error.code==='GENESIS_RECEIPT_MISMATCH');
});
