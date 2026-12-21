/**
 * Reference security rule test cases covering the "Dirty Dozen" adversarial payloads
 * documented in security_spec.md. Run with @firebase/rules-unit-testing against the
 * Firestore emulator when auditing rules locally.
 */
export const DIRTY_DOZEN_CASES = [
  {
    name: 'Oversized story text (>= 5000 chars)',
    expected: 'PERMISSION_DENIED',
    payload: { textLength: 5000, lang: 'FR' },
  },
  {
    name: 'Invalid language code',
    expected: 'PERMISSION_DENIED',
    payload: { lang: 'DE', text: 'Valid text' },
  },
  {
    name: 'Spoofed authorId',
    expected: 'PERMISSION_DENIED',
    payload: { authorId: 'other-user-uid' },
  },
  {
    name: 'Ghost/shadow field isVerified',
    expected: 'PERMISSION_DENIED',
    payload: { isVerified: true },
  },
  {
    name: 'Pre-inflated moiAussi counter on create',
    expected: 'PERMISSION_DENIED',
    payload: { moiAussi: 999, views: 5000 },
  },
  {
    name: 'Client-forged createdAt timestamp',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    name: 'Non-owner modifying text of another user story',
    expected: 'PERMISSION_DENIED',
    payload: { affectedKeys: ['text'] },
  },
  {
    name: 'Jumping views counter by +100',
    expected: 'PERMISSION_DENIED',
    payload: { viewsDelta: 100 },
  },
  {
    name: 'Incrementing moiAussi without atomic reaction marker',
    expected: 'PERMISSION_DENIED',
    payload: { moiAussiDelta: 1, batchReactionDoc: false },
  },
  {
    name: 'Admin delete with unverified email token',
    expected: 'PERMISSION_DENIED',
    payload: { email: 'joih852@gmail.com', email_verified: false },
  },
  {
    name: 'Malformed document ID with spaces',
    expected: 'PERMISSION_DENIED',
    payload: { docId: 'bad id with spaces' },
  },
  {
    name: 'Public list query without isHidden == false filter',
    expected: 'PERMISSION_DENIED',
    payload: { queryFilter: 'none' },
  },
];
