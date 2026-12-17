# Security Specification — Granja Valserena & PokéArena Firestore

## 1. Security Model & Collections

1. `/users/{userId}` (`PlayerSave`)
   - Private per-user save. Readable, creatable, updatable, and deletable ONLY by `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
   - `allow list: if false;` (strictly private, no enumeration).

2. `/farmProfiles/{userId}` (`FarmProfile`)
   - Non-PII public/discoverable sanctuary snapshot (NO email, phone, address, or private tokens).
   - `allow get`: signed-in users when `resource.data.isDiscoverable == true` OR the owner (`request.auth.uid == userId`).
   - `allow list`: signed-in users ONLY when `resource.data.isDiscoverable == true`.
   - `allow create / update / delete`: ONLY verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), enforcing strict schema, `.size()` bounds on all strings & lists (`pokemon <= 30`, `buildings <= 24`), `createdAt == request.time`, `updatedAt == request.time`, and immutable `uid` / `createdAt`.

3. `/friendRequests/{requestId}` (`FriendRequest`)
   - Two-party relationship (`participants == [fromUid, toUid]`, `fromUid != toUid`).
   - `allow get / list`: signed-in user where `request.auth.uid in resource.data.participants`.
   - `allow create`: verified sender (`incoming().fromUid == request.auth.uid`), initial `status == 'pending'`, server timestamps.
   - `allow update`: ONLY recipient (`request.auth.uid == existing().toUid`) can transition `pending -> accepted | declined`. Only `['status', 'updatedAt']` may change. Terminal states (`accepted`, `declined`) are immutable.
   - `allow delete`: verified participant (`request.auth.uid in existing().participants`).

4. `/tradeOffers/{tradeId}` (`TradeOffer`)
   - Two-party Pokémon trade proposal (`participants == [fromUid, toUid]`, `fromUid != toUid`).
   - `allow get / list`: signed-in user where `request.auth.uid in resource.data.participants`.
   - `allow create`: verified sender (`incoming().fromUid == request.auth.uid`), initial `status == 'pending'`, strict bounds on all Pokémon metadata, server timestamps.
   - `allow update`: ONLY `['status', 'updatedAt']` may change; `updatedAt == request.time`.
     - `pending -> accepted | declined` ONLY by recipient (`toUid`).
     - `pending -> cancelled` ONLY by sender (`fromUid`).
     - `accepted -> completed` ONLY by sender (`fromUid`).
     - Terminal states (`completed`, `declined`, `cancelled`) are strictly immutable (prevents double-claim).
   - `allow delete`: verified participant.

5. `/resourceRequests/{requestId}` (`ResourceRequest`)
   - Two-party resource help request (`participants == [fromUid, toUid]`, `fromUid != toUid`).
   - `allow get / list`: signed-in user where `request.auth.uid in resource.data.participants`.
   - `allow create`: verified requester (`incoming().fromUid == request.auth.uid`), initial `status == 'pending'`, `qty in 1..2500`, `itemKind in ['material', 'food', 'ball', 'medicine', 'coins']`, server timestamps.
   - `allow update`: ONLY `['status', 'updatedAt']` may change; `updatedAt == request.time`.
     - `pending -> accepted | declined` ONLY by recipient (`toUid`) — recipient explicitly decides whether to send resources or decline.
     - `pending -> cancelled` ONLY by requester (`fromUid`).
     - `accepted -> claimed` ONLY by requester (`fromUid`).
     - Terminal states (`claimed`, `declined`, `cancelled`) are strictly immutable (prevents double-claim).
   - `allow delete`: verified participant.

6. `/pokemateProfiles/{userId}` (`PokemateProfile`)
   - Discoverable non-PII companion & house decoration snapshot (`friendCode`, `petDex`, `roomStyles`, `decorColors`, `equippedClothing`).
   - `allow get / list`: signed-in users when `isDiscoverable == true` (or owner for `get`).
   - `allow create / update / delete`: ONLY verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), strict field whitelist (`hasOnly`), size bounds, immutable `uid`/`createdAt`, server timestamps.

7. `/pokemateFriendRequests/{requestId}` (`PokemateFriendRequest`)
   - Two-party PokéMate friend connection (`participants == [fromUid, toUid]`, `fromUid != toUid`).
   - `allow get / list`: participant only.
   - `allow create`: verified `fromUid`, initial `status == 'pending'`.
   - `allow update`: ONLY `toUid` transitioning `pending -> accepted | declined`. Terminal states immutable.
   - `allow delete`: verified participant.

8. `/pokemateInteractions/{interactionId}` (`PokemateInteraction`)
   - Friend-to-friend pranks (`kind == 'prank'`) and chosen gifts (`kind == 'gift'`).
   - `allow get / list`: participant only (`request.auth.uid in resource.data.participants`).
   - `allow create`: verified sender (`fromUid == request.auth.uid`), initial `status == 'pending'`, AND verifies an `'accepted'` `pokemateFriendRequests/$(friendshipId)` exists containing both participants!
   - `allow update`: ONLY recipient (`toUid == request.auth.uid`) transitioning `pending -> claimed` on `['status', 'updatedAt']` (prevents double-claim).
   - `allow delete`: verified participant.

## 2. Invariants Verified Against the Dirty Dozen
- Unauthenticated read/write: DENIED globally and per-collection.
- Cross-tenant reads on private `/users/{other}` or non-participant social collections: DENIED.
- Privilege/status spoofing (strangers sending pranks/gifts without accepted friendship, sender claiming own gift, or re-opening claimed interactions): DENIED.
- Oversized strings/arrays or undeclared extra keys (PII injection like `email`): DENIED via `keys().hasOnly(...)` and `.size()` checks.
- Forged `createdAt` or `updatedAt` timestamps: DENIED via `== request.time` and immutability on `createdAt`.
