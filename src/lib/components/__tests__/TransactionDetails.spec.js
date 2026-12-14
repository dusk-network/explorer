import { saidOf, words, rowOf, valueOf } from "#lib/dusk/test-helpers/rows.js";
import {
  transaction,
  call,
  deposit,
  recipient,
  sender,
  receiver,
  bridge,
  bscBridge,
  arrival,
  payment,
  stake,
} from "#lib/mock-data/transactions.js";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { resolve } from "$app/paths";
import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { readFileSync } from "node:fs";

import { apiMarketData, apiNodeInfo } from "#lib/mock-data/index.js";

import { getPrimaryName } from "#lib/dusk-domains/index.js";
import { appStore } from "#lib/stores/index.js";
import figure from "#lib/dusk/test-helpers/figure.js";

import { TransactionDetails } from "..";

/** @param {string} path relative to this folder */
const readCss = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const base = resolve("/").replace(/\/$/, "");

vi.mock("#lib/dusk-domains/index.js", async (importOriginal) => ({
  .../** @type {object} */ (await importOriginal()),
  getPrimaryName: vi.fn().mockResolvedValue(null),
}));

/** @param {HTMLElement} root */
const leadOf = (root) => words(root.querySelector(".tx-summary-text"));
/**
 * The status the page gives, in its own word.
 *
 * @param {HTMLElement} container
 */
const statusOf = (container) =>
  container.querySelector(".tx-outcome")?.textContent?.trim();

/**
 * The colour the status is given: one of the two, never both.
 *
 * @param {HTMLElement} container
 */
const colourOf = (container) => {
  const outcome = container.querySelector(".tx-outcome");

  return ["completed", "failed"].filter((state) =>
    outcome?.classList.contains(`tx-outcome--${state}`),
  );
};

/**
 * What the Visibility row's help says: a tooltip on the row.
 *
 * @param {HTMLElement} container
 */
const explanationOf = (container) =>
  container
    .querySelector("[aria-label='About visibility']")
    ?.getAttribute("data-tooltip-text")
    ?.trim();

describe("Transaction Details", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2024, 4, 20));

  const props = {
    data: transaction,
    error: null,
    loading: false,
    market: {
      currentPrice: apiMarketData.market_data.current_price,
      marketCap: apiMarketData.market_data.market_cap,
    },
  };
  /** @param {Partial<Transaction>} [changes] */
  const show = (changes = {}) =>
    render(TransactionDetails, {
      ...props,
      data: { ...transaction, ...changes },
      market: null,
    }).container;
  /** @type {import("vitest").MockInstance<typeof fetch>} */
  let fetchSpy;

  beforeEach(() => {
    // DuskEVM's explorer is out of reach, unless a test answers for it.
    fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("offline"));
  });

  afterEach(() => {
    cleanup();
    fetchSpy.mockRestore();
    vi.mocked(getPrimaryName).mockResolvedValue(null);
    appStore.setNodeInfo({ ...apiNodeInfo, chain_id: undefined });
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  it("rounds USD to cents and omits sub-cent fee equivalents", () => {
    const container = render(TransactionDetails, props).container;

    // 9,812.378912731 DUSK at $0.36835.
    expect(valueOf(container, /^amount$/i)).toBe(
      "9,812.378912731 DUSK ($3,614.39)",
    );
    expect(valueOf(container, /^fee/i)).toBe("0.000290766 DUSK");
  });

  it("copies the exact ID and full linked accounts with accessible labels", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    const container = render(TransactionDetails, props).container;
    expect(valueOf(container, /^id$/i)).toBe(transaction.txid);
    const buttons = [...container.querySelectorAll(".dusk-copy-button")];
    expect(buttons).toHaveLength(3);
    const fields = /** @type {const} */ ([
      [/^id$/i, "transaction ID", transaction.txid],
      [/^from$/i, "sender's account", sender],
      [/^to$/i, "receiver's account", receiver],
    ]);
    for (const [i, [field, label, raw]] of fields.entries()) {
      const row = rowOf(container, field);
      const button = buttons[i];
      expect(row.querySelector("button")).toBe(button);
      expect(button).toHaveAttribute("aria-label", "Copy " + label);
      expect(button).toHaveAttribute("data-tooltip-text", "Copy to clipboard");
      if (i) {
        const link = row.querySelector(".tx-list-anchor");
        expect(link).toHaveAttribute("href", `${base}/accounts/?key=${raw}`);
        expect(link?.textContent?.replace(/\s+/g, "")).toBe(raw);
      }
      writeText.mockClear();
      await fireEvent.click(button);
      expect(writeText).toHaveBeenCalledExactlyOnceWith(raw);
    }
  });
  it("adds USD when the price arrives", async () => {
    const { container, rerender } = render(TransactionDetails, {
      ...props,
      market: null,
    });

    expect(valueOf(container, /^amount$/i)).toBe("9,812.378912731 DUSK");
    expect(valueOf(container, /^fee/i)).toBe("0.000290766 DUSK");

    await rerender({ market: props.market });

    expect(valueOf(container, /^amount$/i)).toBe(
      "9,812.378912731 DUSK ($3,614.39)",
    );
    expect(valueOf(container, /^fee/i)).toBe("0.000290766 DUSK");
  });

  it("shows gas used, limit and price in LUX", () => {
    const container = render(TransactionDetails, props).container;

    expect(valueOf(container, /^gas used$/i)).toMatch(
      new RegExp(`^${figure("290,766")}\\D+${figure("500,000,000")}$`),
    );
    expect(valueOf(container, /^gas price$/i)).toBe("1 LUX");
  });

  it("strikes through failed transfers and deposits", async () => {
    const style = document.createElement("style");

    style.textContent = readCss(
      "../transaction-details/TransactionDetails.css",
    );
    document.head.append(style);

    // Transfers and call deposits both stay visible when they fail.
    const cases = /** @type {const} */ ([
      [transaction, "9,812.378912731 DUSK", "Transfer", false],
      [transaction, "9,812.378912731 DUSK", "Transfer", true],
      [
        { ...call, deposit: 20_000_000_000, method: "stake" },
        "20 DUSK",
        "Stake",
        true,
      ],
    ]);
    /** @param {Element} root */
    const struck = (root) =>
      [...root.querySelectorAll("*")].find((part) =>
        getComputedStyle(part).textDecoration.includes("line-through"),
      );
    for (const [data, amount, action, failed] of cases) {
      const container = show({ ...data, txerror: failed ? "Panic" : "" });
      const status = failed ? "Failed" : "Completed";
      expect(statusOf(container)).toBe(status);
      expect(colourOf(container)).toStrictEqual([status.toLowerCase()]);
      expect(struck(rowOf(container, /^amount$/i))?.textContent).toBe(
        failed ? amount : undefined,
      );
      await vi.waitFor(() =>
        expect(leadOf(container)).toBe(`${action} of ${amount}`),
      );
      if (failed) {
        expect(leadOf(container)).not.toMatch(/\b(sent|paid|staked)\b/i);
        expect(
          struck(
            /** @type {Element} */ (
              container.querySelector(".tx-summary-text")
            ),
          )?.textContent,
        ).toBe(amount);
      }
      expect(words(container.querySelector(".tx-summary-meta"))).toBe(
        `${status} · 16 Apr 2024, 6:39:09 AM UTC`,
      );
      cleanup();
    }
    style.remove();
  });
  it.each([
    [stake, "withdraw", "Claim rewards"],
    [
      "590429da249cbb6f0a680e1d5f6ecdc885912fc836589c38bb8fd5e6ea4f722c",
      "transfer_remote",
      "Call to transfer_remote",
    ],
    ["01" + "0".repeat(62), "convert", "Call to convert"],
  ])("shows %s.%s outside the disclosure", async (contract, method, lead) => {
    const container = show({ ...call, contract, method });
    expect(valueOf(container, /^method$/i)).toBe(method);
    expect(rowOf(container, /^method$/i).closest("details")).toBeNull();
    await vi.waitFor(() => expect(leadOf(container)).toBe(lead));
  });
  it("omits method for transfers", () =>
    expect(rowOf(show(), /^method$/i)).toBeUndefined());
  it("names labelled recipients in the heading", async () => {
    // On mainnet, whose labels name the BSC bridge's account.
    appStore.setNodeInfo({ ...apiNodeInfo, chain_id: 1 });

    const labelled = show({ to: bscBridge });
    await vi.waitFor(() =>
      expect(leadOf(labelled)).toBe(
        "Transfer to BSC bridge of 9,812.378912731 DUSK",
      ),
    );
    // As the screen shows it, its spaces as they are: none joined or doubled.
    expect(labelled.querySelector(".tx-summary-text")?.textContent).toBe(
      "Transfer to BSC bridge of 9,812.378912731 DUSK",
    );
    // The receiver's row still gives the account in full.
    expect(valueOf(labelled, /^to$/i)).toBe(`BSC bridge ${bscBridge}`);
    cleanup();

    const plain = show();

    await vi.waitFor(() =>
      expect(leadOf(plain)).toBe("Transfer of 9,812.378912731 DUSK"),
    );
  });

  it("links each primary name to its account", async () => {
    vi.mocked(getPrimaryName).mockImplementation(async (address) => {
      const name = address === sender ? "alice.dusk" : "bob.dusk";

      return { name, url: `https://dusk.domains/name/${name}` };
    });

    const container = render(TransactionDetails, props).container;

    await vi.waitFor(() => {
      for (const [
        field,
        name,
        account,
      ] of /** @type {[RegExp, string, string][]} */ ([
        [/^from$/i, "alice.dusk", sender],
        [/^to$/i, "bob.dusk", receiver],
      ])) {
        const row = rowOf(container, field);
        const shown = row.querySelector(".primary-name");

        expect(shown?.textContent?.trim()).toBe(name);
        expect(shown).toHaveAttribute(
          "href",
          `${base}/accounts/?key=${account}`,
        );
        // And its page on Dusk Domains.
        expect(row.querySelector(".primary-name__site")).toHaveAttribute(
          "href",
          `https://dusk.domains/name/${name}`,
        );
      }
    });
  });

  const shielded = {
    amount: undefined,
    from: undefined,
    to: undefined,
    txtype: "Phoenix",
  };
  it("hides both parties and the shielded amount", () => {
    const container = show(shielded);
    for (const field of [/^from$/i, /^to$/i, /^amount$/i]) {
      expect(valueOf(container, field)).toBe("Shielded");
    }
    expect(container.querySelector(".tx-visibility-label")).toHaveTextContent(
      /^Shielded$/,
    );

    // Its sender, receiver and amount said hidden, nothing said public.
    const said = saidOf(explanationOf(container));

    expect(said.hidden).toMatch(/sender/i);
    expect(said.hidden).toMatch(/receiver/i);
    expect(said.hidden).toMatch(/amount/i);
    expect(said.public).toBe("");
  });

  it("keeps public transfers and contract deposits visible", () => {
    const publicTransfer = show();

    expect(
      publicTransfer.querySelector(".tx-visibility-label"),
    ).toHaveTextContent(/^Public$/);
    expect(saidOf(explanationOf(publicTransfer))).toStrictEqual({
      hidden: "",
      public: expect.stringMatching(/sender.*receiver.*amount/i),
    });
    for (const field of [/^from$/i, /^to$/i, /^amount$/i]) {
      expect(valueOf(publicTransfer, field)).not.toBe("Shielded");
    }
    cleanup();

    // A shielded stake: who sent it is hidden, the DUSK it stakes isn't.
    const container = show({
      ...shielded,
      contract: stake,
      deposit: 1_000_000_000_000,
      method: "stake",
    });
    expect(valueOf(container, /^from$/i)).toBe("Shielded");
    expect(valueOf(container, /^amount$/i)).toBe("1,000 DUSK");

    // The contract and the DUSK sent to it are said public, never hidden.
    const said = saidOf(explanationOf(container));

    expect(said.hidden).not.toMatch(/contract|DUSK/i);
    expect(said.public).toMatch(/contract/i);
    expect(said.public).toMatch(/DUSK/);
  });

  it("links a deposit recipient on DuskEVM", async () => {
    appStore.setNodeInfo(apiNodeInfo);

    const container = show(deposit);

    await vi.waitFor(() =>
      expect(valueOf(container, /^to$/i)).toMatch(
        new RegExp(`^${recipient}\\W* on DuskEVM$`),
      ),
    );
    expect(
      rowOf(container, /^to$/i).querySelector(".tx-evm-address"),
    ).toHaveAttribute(
      "href",
      `https://explorer.testnet.evm.dusk.network/address/${recipient}`,
    );
    expect(valueOf(container, /^amount$/i)).toBe("0.5 DUSK");
    await vi.waitFor(() => {
      expect(valueOf(container, /^contract$/i)).toBe(
        `DuskEVM bridge ${bridge}`,
      );
      expect(leadOf(container)).toBe("Deposit to DuskEVM of 0.5 DUSK");
    });
    // Its lookup of the payment on DuskEVM ends here, with this test.
    await vi.waitFor(() => expect(fetchSpy).toHaveBeenCalledOnce());
  });

  it("looks up and links the L2 payment once", async () => {
    fetchSpy.mockImplementation(async () => payment());
    appStore.setNodeInfo(apiNodeInfo);

    const container = show(deposit);

    await vi.waitFor(() =>
      expect(
        rowOf(container, /duskevm transaction/i)?.querySelector(
          ".tx-evm-address",
        ),
      ).toHaveAttribute(
        "href",
        `https://explorer.testnet.evm.dusk.network/tx/${arrival}`,
      ),
    );
    expect(valueOf(container, /duskevm transaction/i)).toMatch(
      new RegExp(`^${arrival}\\W*$`),
    );
    // Only what was asked of DuskEVM's explorer: under load, a read another
    // test began can land here too.
    expect(
      fetchSpy.mock.calls
        .map(([url]) => String(url))
        .filter((url) => url.startsWith("https://explorer.testnet.evm.")),
    ).toStrictEqual([
      `https://explorer.testnet.evm.dusk.network/api/v2/addresses/${recipient.toLowerCase()}/internal-transactions?filter=to`,
    ]);
  });

  it("checks arrival only for successful deposits", async () => {
    appStore.setNodeInfo(apiNodeInfo);

    // The one that went through last: the others' lookups, had they any,
    // would ask first.
    for (const data of [
      { ...deposit, txerror: "Panic" },
      transaction,
      deposit,
    ]) {
      render(TransactionDetails, { ...props, data, market: null });
    }

    await vi.waitFor(() => expect(fetchSpy).toHaveBeenCalled());

    expect(fetchSpy).toHaveBeenCalledOnce();
  });

  it.each([
    [
      "stake",
      442_409_461_511,
      "Stake of 442.409461511 DUSK",
      "442.409461511 DUSK",
    ],
    ["unstake", 0, "Unstake", "0 DUSK"],
    ["withdraw", 0, "Claim rewards", "0 DUSK"],
  ])(
    "leads with the staking action for %s",
    async (method, deposit, type, amount) => {
      const container = show({ ...call, method, deposit });
      await vi.waitFor(() => expect(leadOf(container)).toBe(type));
      expect(valueOf(container, /^amount$/i)).toBe(amount);
      expect(valueOf(container, /^contract$/i)).toBe(`Stake contract ${stake}`);
    },
  );
});
