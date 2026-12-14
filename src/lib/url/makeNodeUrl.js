/**
 * Constructs a node URL based on the current subdomain
 *
 * @param {string} path
 * @returns {URL} nodeUrl
 */
function makeNodeUrl(path = "") {
  if (path !== "" && !path.startsWith("/")) {
    throw new Error("A path must start with a '/'.");
  }

  const { hostname, protocol } = window.location;
  const hosted =
    /^(?:explorer|apps)\.(?:(devnet|testnet)\.)?dusk\.network$/.exec(hostname);
  const base = hosted
    ? `${protocol}//${hosted[1] ? hosted[1] + "." : ""}nodes.dusk.network`
    : (import.meta.env.VITE_NODE_URL || "").replace(/\/$/, "");
  return new URL(
    base + (import.meta.env.VITE_RUSK_PATH || "") + path,
    window.location.origin,
  );
}
export default makeNodeUrl;
