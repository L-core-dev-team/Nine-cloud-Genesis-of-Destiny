export const GENESIS_RUNTIME_VERSION: 'genesis-public-opportunities-r06-v1';
export const GENESIS_PROJECTION_MAX_BYTES: 24000;
export interface Identity {
  readonly saveId: string;
  readonly branchId: 'root';
  readonly ruleVersion: string;
  readonly canonVersion: string;
  readonly canonArtifactHash: string | null;
}
export interface Opportunity {
  readonly id: string;
  readonly actionId: string;
  readonly kind: 'move' | 'observe' | 'talk' | 'use_item' | 'combat' | 'acquire_item' | 'quest';
  readonly title: string;
  readonly titleTruncated: boolean;
  readonly text: string;
  readonly intent?: PublicIntent;
  readonly optional: true;
  readonly promisesOutcome: false;
}
export type PublicIntent =
  | Readonly<{ kind: 'move'; payload: Readonly<{ destinationId: string }> }>
  | Readonly<{ kind: 'acquire_item'; payload: Readonly<{ itemId: string; quantity: number }> }>
  | Readonly<{ kind: 'quest'; payload: Readonly<{ questId: string; choiceId: string }> }>;
export interface Memory {
  readonly id: string;
  readonly revision: number;
  readonly turnId: string;
  readonly title: string;
  readonly outcome: 'success' | 'legal_failure' | 'unspecified-legacy';
  readonly source: {
    readonly kind: 'committed-public-receipt';
    readonly identity: Identity;
    readonly revision: number;
    readonly turnId: string;
    readonly events: readonly { readonly eventId: string; readonly type: string; readonly occurredAt: string }[];
    readonly omittedEventCount: number;
  };
  readonly textPreview: string | null;
  readonly textTruncated: boolean;
  readonly textSource: 'model' | 'deterministic' | 'legacy' | null;
}
export interface GenesisProjection {
  readonly schemaVersion: 1;
  readonly providerVersion: typeof GENESIS_RUNTIME_VERSION;
  readonly identity: Identity;
  readonly actorId: string;
  readonly sourceRevision: number;
  readonly opportunities: readonly Opportunity[];
  readonly memories: readonly Memory[];
  readonly nextBefore: number | null;
  readonly opportunityWindow: Readonly<{ pageCount: number; omittedCount: number; hasMore: boolean }>;
  readonly memoryWindow: Readonly<{ pageCount: number; omittedCount: number; hasMore: boolean }>;
}
export interface Activation {
  readonly schemaVersion: 1;
  readonly providerVersion: typeof GENESIS_RUNTIME_VERSION;
  readonly saveId: string;
  readonly identity: Identity;
  readonly actorId: string;
  readonly sourceRevision: number;
  readonly idempotencyKey: string;
  readonly actionId: string;
  readonly opportunityId: string;
  readonly text: string;
  readonly route: '/api/turns' | `/api/games/${string}/turns`;
  readonly request:
    | Readonly<{ text: string; expectedRevision: number; idempotencyKey: string; requestNarrative: false }>
    | Readonly<{ intent: PublicIntent & Readonly<{ saveId: string; actorId: string; branchId: 'root';
        expectedRevision: number; idempotencyKey: string }>; requestNarrative: false }>;
}
export class GenesisContractError extends Error { readonly code: string; }
export function projectExperience(experience: unknown, expectedIdentity?: Identity): GenesisProjection;
export function prepareActivation(projected: GenesisProjection, opportunityId: string, idempotencyKey: string): Activation;
export function matchReceipt(activation: Activation, receipt: unknown):
  | Readonly<{ status: 'unknown'; saveId: string; requestKey: string }>
  | Readonly<{ status: 'confirmed'; decision: 'accepted' | 'rejected' | 'clarify'; outcome: Memory['outcome'] | null;
      saveId: string; requestKey: string; resultingRevision: number; eventIds: readonly string[] }>;

export function projectOmegaExperience(experience:unknown,expectedScope:Identity & {deletionEpoch:number;visibilityPolicyVersion:string}):ReturnType<typeof projectExperience>;
