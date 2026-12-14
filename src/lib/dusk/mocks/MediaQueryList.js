import { afterAll } from "vitest";

const controller = new AbortController();
afterAll(() => controller.abort());
/**
 * Mocks the `MediaQueryList` object and listens to the
 * "DuskMediaQueryMatchesChange" custom event.
 * Fire one to simulate media query changes.
 */
export default class MediaQueryList extends EventTarget {
  /**
   * @param {string} mediaQuery
   * @param {boolean} initialMatches
   */
  constructor(mediaQuery, initialMatches) {
    super();

    this.matches = initialMatches;
    this.media = mediaQuery;
    global.addEventListener("DuskMediaQueryMatchesChange", this, {
      signal: controller.signal,
    });
  }

  /** @param {CustomEvent<{ media: string, matches: boolean }>} evt */
  handleEvent(evt) {
    const { media, matches } = evt.detail;
    if (media === this.media) {
      this.matches = matches;
      this.dispatchEvent(new MediaQueryListEvent("change", { media, matches }));
    }
  }
}
