# Security Specification — confess.

## 1. Data Invariants
1. A `Story` document cannot exceed 4,999 characters (`text.size() < 5000`), must use a valid language (`FR|EN|ES|PT|AR|ZH`) and valid category, and must start with zero counters (`views`, `moiAussi`, `reportsCount`, `commentsCount`, `reactions.* == 0`) and `isHidden == false`.
2. `authorId` must equal `request.auth.uid` on creation and is immutable forever.
3. `createdAt` must equal `request.time` on creation and is immutable forever.
4. No user can modify another user's story content (`title`, `text`, `lang`, `category`, `author`, `audioUrl`).
5. Only the bootstrapped verified admin (`joih852@gmail.com` with `email_verified == true`) can hide/unhide arbitrary stories, reset `reportsCount`, list hidden stories, or delete any story/comment.
6. Reactions (`love`, `laugh`, `sad`, `hug`, `moiAussi`) and reports are tracked in subcollections keyed by `uid` to enforce 1 per user atomically using `existsAfter()` / `!existsAfter()`.
7. Stories are hidden automatically when `reportsCount` reaches `5`.
8. Public users can never read `stories` where `isHidden == true` or read another user's `/users/{userId}` document or `/reports/{userId}` document.

## 2. Dirty Dozen Adversarial Payloads
1. **Oversized text**: `POST /stories` with `text.length == 5000` → `PERMISSION_DENIED`.
2. **Invalid language**: `POST /stories` with `lang: "DE"` → `PERMISSION_DENIED`.
3. **Spoofed authorId**: `POST /stories` with `authorId: "someone-else"` → `PERMISSION_DENIED`.
4. **Shadow/ghost field**: `POST /stories` with extra key `isVerified: true` → `PERMISSION_DENIED`.
5. **Pre-inflated counters**: `POST /stories` with `moiAussi: 999` or `views: 5000` → `PERMISSION_DENIED`.
6. **Client-forged timestamp**: `POST /stories` with `createdAt: "2020-01-01"` → `PERMISSION_DENIED`.
7. **Unauthorized content edit**: User B updating `text` on User A's story → `PERMISSION_DENIED`.
8. **Counter jump**: User B incrementing `views` by `+100` instead of `+1` → `PERMISSION_DENIED`.
9. **Reaction without marker**: User B incrementing `moiAussi` by `+1` without creating `/stories/{id}/reactions/{uid}_moiAussi` → `PERMISSION_DENIED`.
10. **Email spoof admin**: Token with `email: "joih852@gmail.com"` and `email_verified: false` attempting `delete` → `PERMISSION_DENIED`.
11. **Malformed document ID**: Document ID containing spaces or length > 128 chars → `PERMISSION_DENIED`.
12. **Hidden story list scraping**: Public `list` query without `where('isHidden', '==', false)` → `PERMISSION_DENIED`.
