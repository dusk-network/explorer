import { vi, afterAll } from "vitest";
import { key } from "./transfers.js";
import { openPage } from "./page.js";
vi.mock("$app/state", () => import("./page.js"));
vi.mock("#lib/contracts/index.js", async (original) => ({
  .../** @type {object} */ (await original()),
  getStakedDusk: vi.fn().mockResolvedValue(null),
}));
vi.mock("#lib/dusk-domains/index.js", async (original) => ({
  .../** @type {object} */ (await original()),
  getPrimaryName: vi.fn().mockResolvedValue(null),
  getPrimaryNames: vi.fn().mockResolvedValue(new Map()),
  getSearchedName: vi.fn().mockResolvedValue(null),
}));
afterAll(() => {
  vi.doUnmock("$app/state");
  vi.doUnmock("#lib/contracts/index.js");
  vi.doUnmock("#lib/dusk-domains/index.js");
});
/** @param {string} account */
export const openAccount = (account) => openPage(`/accounts/?key=${account}`);
openAccount(key);
