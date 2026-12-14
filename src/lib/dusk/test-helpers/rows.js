/** Read a rendered row without its interactive controls.
 * @param {Element|null} element @param {string} [omit] */
export function words(element, omit = "") {
  const node = /** @type {Element} */ (element?.cloneNode(true));
  if (omit) node?.querySelectorAll(omit).forEach((part) => part.remove());
  return node?.textContent?.replace(/\s+/g, " ").trim();
}
/** @param {Element} root @param {RegExp} field */
export const rowOf = (root, field) =>
  /** @type {HTMLElement} */ (
    [...root.querySelectorAll("dt")].find((term) =>
      field.test(words(term, ".detail-help") ?? ""),
    )?.nextElementSibling
  );
/** @param {Element} root @param {RegExp} field */
export const valueOf = (root, field) =>
  words(rowOf(root, field), ".dusk-copy-button");
/**
 * What an explanation of a transaction's privacy says is hidden, and what
 * it says is public: the sentences that say each.
 *
 * @param {string | undefined} text
 */
export const saidOf = (text = "") => {
  const sentences = text.split(/\.\s*/);

  return {
    hidden: sentences.filter((s) => /\bhidden\b/i.test(s)).join(". "),
    public: sentences.filter((s) => /\b(public|visible)\b/i.test(s)).join(". "),
  };
};
