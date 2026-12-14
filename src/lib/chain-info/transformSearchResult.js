/**
 * Transforms a GQL search result into a standardized search result.
 * @param {GQLSearchResult|null} entry - The GQL search result to transform
 * @returns {SearchResult | null} The transformed search result
 */
const transformSearchResult = (entry) => {
  if (entry?.block) return { type: "block", id: entry.block.header.hash };
  if (entry?.tx) return { type: "transaction", id: entry.tx.id };
  return entry?.account ? { type: "account", id: entry.account.id } : null;
};
export default transformSearchResult;
