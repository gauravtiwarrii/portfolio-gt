/** Advertising consent. Same storage key and shape as the previous site. */
export const CONSENT_KEY = "gt-consent-v1";
export const CONSENT_EVENT = "gt-consent";
export const CONSENT_OPEN_EVENT = "gt-consent-open";

export interface Consent {
  necessary: true;
  ads: boolean;
  decidedAt: string;
}

export function readConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    return raw ? (JSON.parse(raw) as Consent) : null;
  } catch {
    return null;
  }
}

export function writeConsent(ads: boolean) {
  const value: Consent = { necessary: true, ads, decidedAt: new Date().toISOString() };
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(value));
  } catch {
    // Storage blocked: the banner asks again next time.
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }));
}
