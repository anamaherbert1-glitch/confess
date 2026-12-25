export const WHATSAPP_CHANNEL_URL =
  'https://whatsapp.com/channel/0029Vb9yveR5fM5c3ODXLL2f';

export const WHATSAPP_POPUP_STORAGE_KEY = 'confess_wa_channel_popup_v1';
export const WHATSAPP_POPUP_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours
export const WHATSAPP_POPUP_DELAY_MS = 25 * 1000; // 25 secondes

export type WhatsAppPopupState =
  | { status: 'joined'; joinedAt: number }
  | { status: 'dismissed'; dismissedAt: number };

export function readWhatsAppPopupState(storage: Pick<Storage, 'getItem'> | null = getBrowserStorage()): WhatsAppPopupState | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(WHATSAPP_POPUP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WhatsAppPopupState>;
    if (parsed.status === 'joined') {
      return {
        status: 'joined',
        joinedAt: typeof parsed.joinedAt === 'number' && Number.isFinite(parsed.joinedAt) ? parsed.joinedAt : 0,
      };
    }
    if (
      parsed.status === 'dismissed' &&
      typeof parsed.dismissedAt === 'number' &&
      Number.isFinite(parsed.dismissedAt)
    ) {
      return { status: 'dismissed', dismissedAt: parsed.dismissedAt };
    }
    return null;
  } catch {
    return null;
  }
}

export function canShowWhatsAppPopup(
  now: number = Date.now(),
  storage: Pick<Storage, 'getItem'> | null = getBrowserStorage()
): boolean {
  const state = readWhatsAppPopupState(storage);
  if (!state) return true;
  if (state.status === 'joined') return false;
  return now - state.dismissedAt >= WHATSAPP_POPUP_COOLDOWN_MS;
}

export function markWhatsAppPopupDismissed(
  now: number = Date.now(),
  storage: Pick<Storage, 'setItem'> | null = getBrowserStorage()
): void {
  if (!storage) return;
  try {
    const payload: WhatsAppPopupState = { status: 'dismissed', dismissedAt: now };
    storage.setItem(WHATSAPP_POPUP_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function markWhatsAppPopupJoined(
  now: number = Date.now(),
  storage: Pick<Storage, 'setItem'> | null = getBrowserStorage()
): void {
  if (!storage) return;
  try {
    const payload: WhatsAppPopupState = { status: 'joined', joinedAt: now };
    storage.setItem(WHATSAPP_POPUP_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function getBrowserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}
