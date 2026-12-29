/** AdSense stays off unless real IDs are configured. */
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim() ?? "";
export const ADSENSE_ARTICLE_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT_CONTENT?.trim() ?? "";

/** A publisher ID adds the tag that proves site ownership. It shows no ads and loads nothing. */
export function adsenseEnabled(): boolean {
  return /^ca-pub-\d+$/.test(ADSENSE_CLIENT);
}

/** Ads also need an ad unit. Without one there is nothing to load and nothing to ask consent for. */
export function adsServed(): boolean {
  return adsenseEnabled() && /^\d+$/.test(ADSENSE_ARTICLE_SLOT);
}
