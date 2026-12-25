import { describe, expect, it } from 'vitest';
import {
  canShowWhatsAppPopup,
  markWhatsAppPopupDismissed,
  markWhatsAppPopupJoined,
  readWhatsAppPopupState,
  WHATSAPP_POPUP_COOLDOWN_MS,
  WHATSAPP_POPUP_DELAY_MS,
  WHATSAPP_POPUP_STORAGE_KEY,
} from './whatsappPopup';

function makeMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    dump: () => map,
  };
}

describe('whatsappPopup storage helpers', () => {
  it('uses 25s delay and 7-day cooldown constants', () => {
    expect(WHATSAPP_POPUP_DELAY_MS).toBe(25_000);
    expect(WHATSAPP_POPUP_COOLDOWN_MS).toBe(7 * 24 * 60 * 60 * 1000);
  });

  it('allows showing when storage is empty or corrupted', () => {
    const store = makeMemoryStorage();
    expect(canShowWhatsAppPopup(1000, store)).toBe(true);
    store.setItem(WHATSAPP_POPUP_STORAGE_KEY, '{bad-json');
    expect(readWhatsAppPopupState(store)).toBeNull();
    expect(canShowWhatsAppPopup(1000, store)).toBe(true);
  });

  it('respects 7-day cooldown after dismiss', () => {
    const store = makeMemoryStorage();
    const t0 = 1_700_000_000_000;
    markWhatsAppPopupDismissed(t0, store);
    expect(canShowWhatsAppPopup(t0, store)).toBe(false);
    expect(canShowWhatsAppPopup(t0 + WHATSAPP_POPUP_COOLDOWN_MS - 1, store)).toBe(false);
    expect(canShowWhatsAppPopup(t0 + WHATSAPP_POPUP_COOLDOWN_MS, store)).toBe(true);
  });

  it('never shows again once joined', () => {
    const store = makeMemoryStorage();
    const t0 = 1_700_000_000_000;
    markWhatsAppPopupJoined(t0, store);
    expect(canShowWhatsAppPopup(t0, store)).toBe(false);
    expect(canShowWhatsAppPopup(t0 + WHATSAPP_POPUP_COOLDOWN_MS * 100, store)).toBe(false);
  });
});
