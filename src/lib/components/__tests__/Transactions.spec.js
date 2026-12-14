import { words } from "#lib/dusk/test-helpers/rows.js";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { readFileSync } from "node:fs";

import {
  transaction as transfer,
  call,
  deposit,
  recipient,
  sender,
  receiver,
} from "#lib/mock-data/transactions.js";
import { apiNodeInfo } from "#lib/mock-data/index.js";

import { appStore } from "#lib/stores/index.js";
import { Tooltip } from "@duskit/components";

import { Transactions } from "..";

/** @param {string} path relative to this folder */
const readCss = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

import "#lib/dusk/test-helpers/tooltip.js";

/**
 * Opens the tooltip of what a row points at, and gives the words it shows.
 *
 * @param {Element} target
 */
const tooltipOf = async (target) => {
  render(Tooltip, { props: { defaultDelayShow: 0, id: "main-tooltip" } });
  await fireEvent.mouseEnter(target);

  const tooltip = /** @type {HTMLElement} */ (
    document.querySelector("#main-tooltip")
  );

  await vi.waitFor(() =>
    expect(tooltip).toHaveAttribute("aria-hidden", "false"),
  );

  return tooltip.textContent?.trim();
};

/**
 * What a part of a row shows on screen.
 *
 * @param {Element} row
 * @param {string} selector
 */
const shownIn = (row, selector) => {
  return words(row.querySelector(selector), ".sr-only");
};
/**
 * The status words a row's line shows: "Failed", or none for a
 * transaction that went through.
 *
 * @param {Element | null} line
 */
const statusWordsOf = (line) =>
  (line?.textContent ?? "")
    .split("·")
    .map((part) => part.trim())
    .filter((part) => /^(failed|completed)$/i.test(part))
    .join(" · ") || null;

/*
 * A table of transactions: the accounts, the figures and the state each
 * row shows, whatever its words.
 */
describe("Transactions Table", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2024, 4, 30));

  /** @param {string} id @param {number} [n] */
  const short = (id, n = 6) => id.slice(0, n) + "…" + id.slice(-n);
  afterEach(() => {
    cleanup();
    appStore.setNodeInfo({ ...apiNodeInfo, chain_id: undefined });
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  describe.each([false, true])("mobile %s", (mobile) => {
    const unit = mobile ? " DUSK" : "";
    /** @param {Transaction[]} data @param {string} [account] @param {PrimaryNames} [names] */
    function rows(data, account, names) {
      const { container } = render(Transactions, {
        props: { data, mobile, account, names },
      });
      return [...container.querySelectorAll(mobile ? ".tx-row" : "tbody tr")];
    }

    it("links both accounts and the ID, preserving case, precision and units", async () => {
      const [row] = rows([transfer]);
      const n = mobile ? 4 : 6;
      expect(
        Array.from(row.querySelectorAll(".row-party--account"), (a) => [
          a.textContent?.trim(),
          a.getAttribute("href"),
        ]),
      ).toStrictEqual(
        [sender, receiver].map((id) => [
          short(id, n),
          `/some-base-path/accounts/?key=${id}`,
        ]),
      );
      expect(shownIn(row, ".row-amount")).toBe("9,812.3789" + unit);
      expect(row.querySelector(".row-amount [title]")).toHaveAttribute(
        "title",
        "9,812.378912731 DUSK",
      );
      const id = row.querySelector(mobile ? ".tx-row-link" : ".tx-link");
      expect(id).toHaveAttribute(
        "href",
        `/some-base-path/transactions/transaction?id=${transfer.txid}`,
      );
      if (mobile) {
        const everything = [
          row.textContent,
          ...Array.from(row.querySelectorAll("*"), (element) =>
            Array.from(element.attributes, (a) => a.value).join(" "),
          ),
        ].join(" ");
        expect(everything).not.toMatch(/\b(gas|fees?|cost|LUX)\b/i);
        expect(new Set(everything.match(/[\d.,]+(?=\s*DUSK)/g))).toStrictEqual(
          new Set(["9,812.3789", "9,812.378912731"]),
        );
        return;
      }
      expect(
        Array.from(document.querySelectorAll("thead th"), (th) =>
          th.textContent?.trim(),
        ).slice(-2),
      ).toStrictEqual(["Fee (DUSK)", "Amount (DUSK)"]);
      expect(shownIn(row, ".tx-fee")).toBe("0.00029");
      expect(row.querySelector(".tx-fee [title]")).toHaveAttribute(
        "title",
        "0.000290766 DUSK",
      );
      expect(id?.textContent?.trim()).toBe(short(transfer.txid));
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.assign(navigator, { clipboard: { writeText } });
      await fireEvent.click(
        /** @type {Element} */ (id?.parentElement?.querySelector("button")),
      );
      expect(writeText).toHaveBeenCalledExactlyOnceWith(transfer.txid);
    });

    it("substitutes verified primary names", () => {
      const [row] = rows(
        [transfer],
        undefined,
        new Map([
          [sender, null],
          [receiver, { name: "domains.dusk", url: "" }],
        ]),
      );
      expect(
        Array.from(row.querySelectorAll(".tx-party a"), (a) => a.textContent),
      ).toStrictEqual([short(sender, mobile ? 4 : 6), "domains.dusk"]);
    });

    it("signs outgoing and incoming amounts relative to the account", () => {
      const back = {
        ...transfer,
        from: receiver,
        to: sender,
        txid: "e".repeat(64),
      };
      expect(
        rows([transfer, back], sender).map((row) =>
          shownIn(row, ".row-amount"),
        ),
      ).toStrictEqual(["−9,812.3789" + unit, "+9,812.3789" + unit]);
      expect(shownIn(rows([transfer], receiver)[0], ".row-amount")).toBe(
        "+9,812.3789" + unit,
      );
    });

    it("marks failures in red and strikes through only money that would have moved", () => {
      const style = document.createElement("style");
      style.textContent = readCss("../../../style/app-components/rows.css");
      document.head.append(style);
      const shield = {
        ...call,
        contract: "01" + "0".repeat(62),
        method: "convert",
        deposit: 20e9,
      };
      const failed = { txerror: "Panic" };
      const txs = [
        transfer,
        { ...transfer, ...failed },
        { ...call, method: "stake", deposit: 20e9, ...failed },
        { ...shield, ...failed },
        { ...call, method: "withdraw", ...failed },
        shield,
      ];
      const result = rows(
        txs.map((tx, i) => ({ ...tx, txid: String(i).repeat(64) })),
        mobile ? undefined : sender,
      ).map((row) => {
        const amount = /** @type {Element} */ (
          row.querySelector(".row-amount")
        );
        return [
          shownIn(row, ".row-amount"),
          row.querySelector(".row-failed")?.textContent?.trim() ?? null,
          statusWordsOf(row.querySelector(".tx-line")),
          getComputedStyle(amount).textDecoration.includes("line-through"),
        ];
      });
      expect(result).toStrictEqual([
        [(mobile ? "" : "−") + "9,812.3789" + unit, null, null, false],
        ["9,812.3789" + unit, "Failed", "Failed", true],
        ["20" + unit, "Failed", "Failed", true],
        ["20" + unit, "Failed", "Failed", true],
        ["0" + unit, "Failed", "Failed", false],
        [(mobile ? "" : "−") + "20" + unit, null, null, false],
      ]);
      style.remove();
    });

    it("shows staking actions and the exact method of unknown calls", async () => {
      const [stake, unstake, claim, remote] = rows([
        { ...call, method: "stake", deposit: 1e12 },
        { ...call, method: "unstake" },
        { ...call, method: "withdraw" },
        { ...call, contract: "ab".repeat(32), method: "transfer_remote" },
      ]);
      await vi.waitFor(() => {
        expect(stake.querySelector(".tx-line")).toHaveTextContent(/^Stake\b/);
        expect(unstake.querySelector(".tx-line")).toHaveTextContent(
          /^Unstake\b/,
        );
        expect(shownIn(claim, ".tx-line")).toBe("Claim rewards · withdraw");
        expect(shownIn(remote, ".tx-line")).toBe("transfer_remote");
      });
      expect(claim.querySelector("code")?.textContent).toBe("withdraw");
      expect(remote.querySelector("code")?.textContent).toBe("transfer_remote");
    });

    it("links the DuskEVM recipient without a network read", async () => {
      const fetchSpy = vi.spyOn(globalThis, "fetch");
      appStore.setNodeInfo(apiNodeInfo);
      const [row] = rows([deposit]);
      const party = /** @type {Element} */ (
        row.querySelector(".row-party--evm")
      );
      await vi.waitFor(() =>
        expect(party).toHaveTextContent(/^0x5A3d…8a01 on DuskEVM$/),
      );
      expect(await tooltipOf(party)).toBe(recipient + " on DuskEVM");
      expect(row.querySelector(".row-party__evm-address")).toHaveAttribute(
        "href",
        `https://explorer.testnet.evm.dusk.network/address/${recipient}`,
      );
      expect(shownIn(row, ".row-amount")).toBe("0.5" + unit);
      expect(fetchSpy).not.toHaveBeenCalled();
      fetchSpy.mockRestore();
    });
  });
});
