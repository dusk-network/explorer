import { fireEvent } from "@testing-library/svelte";
import { expect, vi } from "vitest";
/** Read transaction IDs through the links and request each subsequent page through the UI.
 * @param {HTMLElement} root */
export function paging(root) {
  const shown = () =>
    [...root.querySelectorAll("tbody tr a[href*='transaction?id=']")].map(
      (link) =>
        new URL(/** @type {HTMLAnchorElement} */ (link).href).searchParams.get(
          "id",
        ),
    );
  const showMore = () =>
    /** @type {HTMLButtonElement} */ (
      root.querySelector(".card-footer button")
    );
  /** @param {number} count */
  async function more(count) {
    await fireEvent.click(showMore());
    await vi.waitFor(() => expect(shown()).toHaveLength(count), {
      timeout: 5000,
    });
  }
  return { shown, showMore, more };
}
