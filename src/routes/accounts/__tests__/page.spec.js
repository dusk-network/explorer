import { openAccount } from "#lib/dusk/test-helpers/account.js";
import { key } from "#lib/dusk/test-helpers/transfers.js";
import { valueOf, rowOf, words } from "#lib/dusk/test-helpers/rows.js";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/svelte";

import { getStakedDusk } from "#lib/contracts/index.js";
import { apiNodeInfo } from "#lib/mock-data/index.js";
import { duskAPI } from "#lib/services/index.js";
import { appStore } from "#lib/stores/index.js";
import figure from "#lib/dusk/test-helpers/figure.js";

import AccountPage from "../+page.svelte";

vi.mock("#lib/services/index.js", async (importOriginal) => {
  /** @type {import("#lib/services/index.js")} */
  const original = await importOriginal();

  return {
    ...original,
    duskAPI: {
      ...original.duskAPI,
      accountHistory: vi.fn(() => ({
        next: vi.fn().mockResolvedValue({ done: true, transactions: [] }),
      })),
      getAccountStatus: vi
        .fn()
        .mockResolvedValue({ balance: 1_484_920_000_000, nonce: 15 }),
      getChainTip: vi.fn().mockResolvedValue({
        date: new Date(Date.UTC(2026, 9, 26, 10, 0, 0)),
        hash: "",
        height: 123_000,
        transactions: 0,
      }),
      getStake: vi.fn().mockResolvedValue({
        active: 1_000_000_000_000n,
        eligibility: 123_120,
        faults: 1,
        hardFaults: 0,
        inactive: 0n,
        reward: 31_027_186_000n,
      }),
    },
  };
});

/**
 * The amounts the page gives, in order: the public balance, the stake and
 * its rewards.
 *
 * @param {HTMLElement} container
 */
const amountsOf = (container) =>
  Array.from(container.querySelectorAll(".dusk-amount"), (amount) =>
    amount.textContent?.trim(),
  );

/*
 * The figures the page gives an account, from which reads: its words are
 * copy.
 */
describe("Account page", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    openAccount(key);
  });

  afterAll(() => {
    vi.doUnmock("#lib/services/index.js");
  });

  it("loads balance and native stake once", async () => {
    const { container } = render(AccountPage);

    await vi.waitFor(() =>
      expect(amountsOf(container)).toStrictEqual([
        "1,484.92 DUSK",
        "1,000 DUSK",
        "31.0271 DUSK",
      ]),
    );

    expect(duskAPI.getStake).toHaveBeenCalledExactlyOnceWith(key);
    expect(duskAPI.getAccountStatus).toHaveBeenCalledExactlyOnceWith(key);

    // The stake's block, 120 blocks after the last one, comes in about 20
    // minutes.
    // Still to come: from then.
    await vi.waitFor(() =>
      expect(valueOf(container, /^eligib/i)).toMatch(
        /^From\b.*\b26 Oct 2026, 10:20\b/,
      ),
    );
    expect(
      rowOf(container, /^eligib/i)?.querySelector("[title]"),
    ).toHaveAttribute(
      "title",
      expect.stringMatching(new RegExp(`${figure("123,120")}$`)),
    );
    expect(valueOf(container, /^active/i)).toBe("1,000 DUSK");
    expect(valueOf(container, /^inactive/i)).toBe("0 DUSK");
    // Counts, which have no sign.
    expect(valueOf(container, /^slash/i)).toMatch(
      new RegExp(`${figure("1")} soft\\b`),
    );
    expect(valueOf(container, /^slash/i)).toMatch(
      new RegExp(`${figure("0")} hard\\b`),
    );
    expect(duskAPI.getChainTip).toHaveBeenCalledOnce();
  });

  it("dates active stake from its eligibility block", async () => {
    // A day of blocks, 8,640, after the stake's.
    vi.mocked(duskAPI.getChainTip).mockResolvedValueOnce({
      date: new Date(Date.UTC(2026, 9, 26, 10, 0, 0)),
      hash: "",
      height: 123_120 + 8640,
      transactions: 0,
    });

    const { container } = render(AccountPage);

    // Already past: since that day.
    await vi.waitFor(() =>
      expect(valueOf(container, /^eligib/i)).toMatch(
        /^Since\b.*\b25 Oct 2026$/,
      ),
    );
    expect(
      rowOf(container, /^eligib/i)?.querySelector("[title]"),
    ).toHaveAttribute(
      "title",
      expect.stringMatching(new RegExp(`${figure("123,120")}$`)),
    );
  });

  it("heads accounts and provisioners with a short address", async () => {
    /** @param {HTMLElement} container */
    const headingOf = (container) => words(container.querySelector("h1")); // With a stake: a provisioner.
    const staking = render(AccountPage).container;

    await vi.waitFor(() =>
      expect(headingOf(staking)).toBe("Provisioner qxwSid…kQ2Bgr"),
    );
    cleanup();

    // Without one: an account.
    vi.mocked(duskAPI.getStake).mockRejectedValueOnce(new Error("offline"));

    const plain = render(AccountPage).container;

    await vi.waitFor(() => expect(duskAPI.getStake).toHaveBeenCalled());
    await vi.waitFor(() =>
      expect(headingOf(plain)).toBe("Account qxwSid…kQ2Bgr"),
    );
  });

  it("keeps the balance on stake failure", async () => {
    vi.mocked(duskAPI.getStake).mockRejectedValueOnce(new Error("offline"));

    const { container } = render(AccountPage);

    await vi.waitFor(() => expect(duskAPI.getStake).toHaveBeenCalledOnce());
    await vi.waitFor(() =>
      expect(amountsOf(container)).toStrictEqual(["1,484.92 DUSK"]),
    );
    expect(container.textContent).not.toMatch(/\b0 DUSK/);
  });

  it("reads Sozu once the network is known", async () => {
    vi.mocked(getStakedDusk).mockResolvedValue(162_189_471n);

    const { container } = render(AccountPage);

    // No network yet: nothing to read it from.
    await vi.waitFor(() => expect(amountsOf(container)).toHaveLength(3));
    expect(getStakedDusk).not.toHaveBeenCalled();

    await act(() => appStore.setNodeInfo(apiNodeInfo));

    await vi.waitFor(() =>
      expect(container.querySelector(".account-sozu-amount")).toHaveTextContent(
        /^0\.1621 stDUSK$/,
      ),
    );
    // Every decimal on hover.
    expect(container.querySelector(".account-sozu-amount")).toHaveAttribute(
      "title",
      "0.162189471 stDUSK",
    );
    expect(getStakedDusk).toHaveBeenCalledExactlyOnceWith(key, 2);

    vi.mocked(getStakedDusk).mockResolvedValue(null);
    appStore.setNodeInfo({ ...apiNodeInfo, chain_id: undefined });
  });

  it.each([
    [
      "can't be read",
      () =>
        vi.mocked(getStakedDusk).mockRejectedValueOnce(new Error("offline")),
    ],
    ["is none", () => vi.mocked(getStakedDusk).mockResolvedValueOnce(0n)],
  ])("hides Sozu when stDUSK %s", async (_, answer) => {
    answer();
    appStore.setNodeInfo(apiNodeInfo);

    const { container } = render(AccountPage);

    await vi.waitFor(() => expect(getStakedDusk).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(amountsOf(container)).toHaveLength(3));
    await new Promise((resolve) => setTimeout(resolve));
    expect(container.textContent).not.toContain("stDUSK");

    appStore.setNodeInfo({ ...apiNodeInfo, chain_id: undefined });
  });

  it.each([
    ["answer", (/** @type {any} */ late) => late.resolve(stakeOf(1n))],
    ["failure", (/** @type {any} */ late) => late.reject(new Error("late"))],
  ])("ignores a late %s after A → B → A", async (_, settleLate) => {
    const other =
      "n3qToJrMkYCnUkJkFG2a7fEVn2Krj6arVUfuQbZNRk4gcDPQ9jESngvKQGZ4XToGAhS4qFsGzJtiZzDJ5E9TyYA5SZcCJGYfi5cZWBJkzmAmwiScS256TCMZZjmEq6aNuj6";
    const late = Promise.withResolvers();

    vi.mocked(duskAPI.getStake)
      .mockReturnValueOnce(/** @type {any} */ (late.promise))
      .mockResolvedValueOnce(stakeOf(5n))
      .mockResolvedValueOnce(stakeOf(2n));

    const { container } = render(AccountPage);
    const rewards = () => amountsOf(container)[2];

    await act(() => openAccount(other));
    await act(() => openAccount(key));
    await vi.waitFor(() => expect(rewards()).toBe("2 DUSK"));

    settleLate(late);
    await new Promise((resolve) => setTimeout(resolve));

    expect(rewards()).toBe("2 DUSK");
    expect(duskAPI.getStake).toHaveBeenCalledTimes(3);
  });

  it("clears the previous account figures while another account is loading", async () => {
    const other =
      "n3qToJrMkYCnUkJkFG2a7fEVn2Krj6arVUfuQbZNRk4gcDPQ9jESngvKQGZ4XToGAhS4qFsGzJtiZzDJ5E9TyYA5SZcCJGYfi5cZWBJkzmAmwiScS256TCMZZjmEq6aNuj6";
    const pendingBalance = Promise.withResolvers();
    const pendingStake = Promise.withResolvers();
    const pendingSozu = Promise.withResolvers();

    appStore.setNodeInfo(apiNodeInfo);
    vi.mocked(getStakedDusk).mockResolvedValueOnce(50_000_000_000n);

    const { container } = render(AccountPage);
    await vi.waitFor(() =>
      expect(container.textContent).toContain("50 stDUSK"),
    );
    await vi.waitFor(() =>
      expect(amountsOf(container)).toContain("1,484.92 DUSK"),
    );

    vi.mocked(duskAPI.getAccountStatus).mockReturnValueOnce(
      /** @type {any} */ (pendingBalance.promise),
    );
    vi.mocked(duskAPI.getStake).mockReturnValueOnce(
      /** @type {any} */ (pendingStake.promise),
    );
    vi.mocked(getStakedDusk).mockReturnValueOnce(
      /** @type {any} */ (pendingSozu.promise),
    );

    await act(() => openAccount(other));
    expect(container.textContent).not.toContain("1,484.92 DUSK");
    expect(container.textContent).not.toContain("50 stDUSK");
    appStore.setNodeInfo({ ...apiNodeInfo, chain_id: undefined });
  });

  it("skips invalid account keys", async () => {
    openAccount("notanaccount");

    const { container } = render(AccountPage);

    expect(amountsOf(container)).toStrictEqual([]);
    expect(duskAPI.getAccountStatus).not.toHaveBeenCalled();
    expect(duskAPI.getStake).not.toHaveBeenCalled();
    expect(duskAPI.accountHistory).not.toHaveBeenCalled();

    await act(() => appStore.setNodeInfo(apiNodeInfo));

    expect(getStakedDusk).not.toHaveBeenCalled();
  });
});

/**
 * A stake with only rewards, in whole DUSK.
 *
 * @param {bigint} dusk
 */
function stakeOf(dusk) {
  return {
    active: 0n,
    eligibility: 0,
    faults: 0,
    hardFaults: 0,
    inactive: 0n,
    reward: dusk * 1_000_000_000n,
  };
}
