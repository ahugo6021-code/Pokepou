/**
 * Security Rule Verification Vectors — Granja Valserena & PokéArena
 * Covers /users/{userId}, /farmProfiles/{userId}, /friendRequests/{requestId},
 * /tradeOffers/{tradeId}, and /resourceRequests/{requestId}.
 */

export interface RuleTestVector {
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  authUid: string | null;
  emailVerified?: boolean;
  expected: 'ALLOW' | 'DENY';
  rationale: string;
}

export const SECURITY_TEST_VECTORS: RuleTestVector[] = [
  {
    name: 'Unauthenticated read on /farmProfiles',
    collection: '/farmProfiles/userA',
    operation: 'get',
    authUid: null,
    expected: 'DENY',
    rationale: 'Global default deny requires authentication even for discoverable profiles.',
  },
  {
    name: 'Owner creates valid discoverable FarmProfile without PII',
    collection: '/farmProfiles/userA',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    expected: 'ALLOW',
    rationale: 'Verified owner writing strict schema with request.time timestamps.',
  },
  {
    name: 'PII field injection (email) into /farmProfiles',
    collection: '/farmProfiles/userA',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    expected: 'DENY',
    rationale: 'keys().hasOnly() rejects any undeclared field such as email or phone.',
  },
  {
    name: 'Sender tries to self-approve their own FriendRequest',
    collection: '/friendRequests/req1',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    expected: 'DENY',
    rationale: 'Only toUid can transition status from pending to accepted or declined.',
  },
  {
    name: 'Non-participant tries to read TradeOffer',
    collection: '/tradeOffers/trade1',
    operation: 'get',
    authUid: 'userC',
    emailVerified: true,
    expected: 'DENY',
    rationale: 'request.auth.uid in resource.data.participants strictly isolates trades.',
  },
  {
    name: 'Requester tries to mark their own pending ResourceRequest as accepted',
    collection: '/resourceRequests/res1',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    expected: 'DENY',
    rationale: 'Only recipient (toUid) decides whether to accept/send or decline resources.',
  },
  {
    name: 'Recipient accepts pending ResourceRequest',
    collection: '/resourceRequests/res1',
    operation: 'update',
    authUid: 'userB',
    emailVerified: true,
    expected: 'ALLOW',
    rationale: 'Recipient transitions pending -> accepted with updatedAt == request.time.',
  },
  {
    name: 'Requester double-claims an already claimed ResourceRequest',
    collection: '/resourceRequests/res1',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    expected: 'DENY',
    rationale: 'Terminal status claimed is permanently locked against updates.',
  },
  {
    name: 'Sender creates TradeOffer with forged createdAt timestamp',
    collection: '/tradeOffers/trade2',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    expected: 'DENY',
    rationale: 'incoming().createdAt == request.time rejects forged client timestamps.',
  },
];
