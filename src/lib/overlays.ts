/**
 * The palette and the assistant load on first use. Anything on the page can ask
 * for one through these events without importing its code.
 */
export type OverlayName = "palette" | "assistant";

export const OVERLAY_EVENT = "gt-overlay";

export interface OverlayRequest {
  name: OverlayName;
  /** A question to ask straight away. Assistant only. */
  prompt?: string;
}

export function openOverlay(name: OverlayName, prompt?: string) {
  window.dispatchEvent(
    new CustomEvent<OverlayRequest>(OVERLAY_EVENT, { detail: { name, prompt } }),
  );
}
