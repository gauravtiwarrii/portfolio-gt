import "server-only";
import { codeToHtml } from "shiki";

/**
 * Highlights a snippet at build time. The browser only gets HTML.
 * A box that scrolls has to be reachable with the keyboard. Pass `scrolls: false` when
 * something around it does the scrolling, or there would be two stops for one text.
 */
export function highlight(source: string, language: string, { scrolls = true } = {}): Promise<string> {
  return codeToHtml(source, {
    lang: language,
    themes: { light: "github-light-high-contrast", dark: "github-dark-default" },
    defaultColor: false,
    tabindex: scrolls ? 0 : false,
  });
}
