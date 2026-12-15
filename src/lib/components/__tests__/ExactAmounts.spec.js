import { valueOf } from "#lib/dusk/test-helpers/rows.js";
import {
  bridge,
  recipient,
  sender as account,
} from "#lib/mock-data/transactions.js";
import {
  gqlBlock,
  gqlTransaction,
  hostProvisioners,
} from "#lib/mock-data/index.js";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { encodeDepositArgs } from "@dusk-network/protocols/duskevm";

import { calculateStats } from "#lib/chain-info/index.js";
import { bridgeDepositRecipient } from "#lib/contracts/index.js";
import { formatDuskExact } from "#lib/dusk/currency/index.js";
import { duskAPI } from "#lib/services/index.js";

import {
  BlockDetails,
  Blocks,
  DuskAmount,
  ProvisionersCard,
  TransactionDetails,
  Transactions,
} from "..";

vi.mock("#lib/dusk-domains/index.js", async (importOriginal) => ({
  .../** @type {object} */ (await importOriginal()),
  getPrimaryName: vi.fn().mockResolvedValue(null),
}));

/*
 * What is shown as exact is exact, from the node's raw answer on: it writes
 * u64s as bare numbers, and past 2^53 a JavaScript number can't hold each.
 */

// The two largest stakes on mainnet, 2^53 + 1 and the largest u64: as
// text, since a literal of any would be rounded here too.
const STAKE = "14927768807078791";
const STAKE_2 = "13102790940789547";
const PAST = "9007199254740993";
const MAX = "18446744073709551615";

const IN_DUSK = {
  [STAKE]: "14,927,768.807078791",
  [STAKE_2]: "13,102,790.940789547",
  [PAST]: "9,007,199.254740993",
  [MAX]: "18,446,744,073.709551615",
};

const CASES = Object.entries(IN_DUSK);

// Use Node 24's raw numeric tokens so the HTTP body contains bare u64s,
// independent of the application's parser and formatter.
const { rawJSON: raw } =
  /** @type {JSON & {rawJSON:(digits:string)=>unknown}} */ (JSON);
const sample = gqlTransaction.tx;
const hash = sample.blockHash;
const loaded = { error: null, loading: false };
/** @param {string} key @param {object} fields */
const staker = (key, fields) => ({
  ...hostProvisioners[0],
  key,
  owner: { Account: key },
  amount: 0,
  reward: 0,
  eligibility: 2160,
  ...fields,
});
/** A spent transaction, with the nested payload encoded as on the wire.
 * @param {object} fields @param {object} [payload] @param {number} [gasSpent] */
function spent(fields, payload = {}, gasSpent = 1) {
  const json = JSON.stringify({
    ...JSON.parse(sample.tx.json),
    value: 0,
    receiver: null,
    nonce: 1,
    ...payload,
  });
  return { ...sample, gasSpent, tx: { ...sample.tx, ...fields, json } };
}
describe("exact amounts", () => {
  const fetchSpy = vi.spyOn(global, "fetch");
  /** @param {object} data */
  const answer = (data) => fetchSpy.mockResolvedValueOnce(Response.json(data));
  /** @param {HTMLElement} container */
  const titlesIn = (container) =>
    Array.from(container.querySelectorAll("[title]"), (element) =>
      element.getAttribute("title"),
    );

  /** @param {boolean} isSmallScreen */
  async function roster(isSmallScreen) {
    return render(ProvisionersCard, {
      isSmallScreen,
      ...loaded,
      provisioners: await duskAPI.getProvisioners(),
    });
  }
  /** @param {HTMLElement} root */
  async function payload(root) {
    await fireEvent.click(
      /** @type {HTMLElement} */ (
        root.querySelector(".detail-switch .dusk-switch")
      ),
    );
    return root
      .querySelector("pre")
      ?.textContent?.split("\n")
      .map((line) => line.trim().replace(/,$/, ""));
  }
  afterEach(() => {
    cleanup();
    fetchSpy.mockReset();
  });

  afterAll(() => {
    fetchSpy.mockRestore();
    vi.doUnmock("#lib/dusk-domains/index.js");
  });

  it.each(CASES)(
    "keeps %s LUX exact in all stake fields",
    async (lux, dusk) => {
      for (const isSmallScreen of [false, true]) {
        const value = raw(lux);
        answer([
          staker("a", { amount: value, locked_amt: value, reward: value }),
        ]);
        const { container, unmount } = await roster(isSmallScreen);

        expect(titlesIn(container)).toStrictEqual(
          Array(3).fill(`${dusk} DUSK`),
        );
        unmount();
      }
    },
  );

  it.each(CASES)("preserves %s LUX in balances", async (lux, dusk) => {
    answer({ balance: raw(lux), next_nonce: 2, nonce: 1 });

    const { balance } = await duskAPI.getAccountStatus(account);
    const { container } = render(DuskAmount, { props: { lux: balance } });

    expect(container.querySelector(".dusk-amount")).toHaveAttribute(
      "data-tooltip-text",
      `${dusk} DUSK`,
    );
  });

  it("sorts stakes and rewards one LUX apart above 2^53", async () => {
    // A number rounds both of each pair to one: the node's order stayed.
    answer([
      staker("less", { amount: 2 ** 53, reward: raw(MAX) }),
      staker("more", {
        amount: raw(PAST),
        reward: raw("18446744073709551614"),
      }),
    ]);
    const { container } = await roster(false);
    const rows = () =>
      Array.from(container.querySelectorAll("tbody tr"), (row) => [
        row.querySelector(".provisioner-rank")?.textContent,
        row.querySelector("a")?.getAttribute("href")?.split("key=")[1],
      ]);
    const [, , , stake, reward] = container.querySelectorAll("th button");

    const high = [
      ["1", "more"],
      ["2", "less"],
    ];
    const low = high.toReversed();
    expect(rows()).toStrictEqual(high);
    await fireEvent.click(stake);
    expect(rows()).toStrictEqual(low);
    await fireEvent.click(reward);
    expect(rows()).toStrictEqual(low);
    await fireEvent.click(reward);
    expect(rows()).toStrictEqual(high);
  });

  it("orders unstaked rewards to the LUX", async () => {
    answer([
      staker("less", { eligibility: 0, reward: 2 ** 53 }),
      staker("more", { eligibility: 0, reward: raw(PAST) }),
    ]);
    const { container, getByRole } = await roster(true);

    await fireEvent.click(getByRole("switch"));

    expect(
      Array.from(
        container.querySelectorAll("a"),
        (link) => link.getAttribute("href")?.split("key=")[1],
      ),
    ).toStrictEqual(["more", "less"]);
  });

  it("totals active and waiting stake exactly", async () => {
    // Stakes past 2^53 LUX and one of 1,000 DUSK, which a number holds.
    answer([
      ...[STAKE, STAKE_2, PAST, "1000000000000"].map((n, i) =>
        staker("active" + i, { amount: raw(n) }),
      ),
      staker("waiting", { amount: raw(MAX), eligibility: 9000 }),
    ]);
    const { activeStake, waitingStake } = calculateStats(
      await duskAPI.getProvisioners(),
      4320,
    );

    expect(formatDuskExact(activeStake)).toBe("37,038,759.002609331");
    expect(formatDuskExact(waitingStake)).toBe("18,446,744,073.709551615");
  });

  it.each(CASES)(
    "preserves %s LUX, gas, nonce and payload",
    async (lux, dusk) => {
      const value = raw(lux);
      answer({
        tx: spent(
          { gasLimit: raw(MAX), gasPrice: raw(PAST) },
          { deposit: value, nonce: raw(MAX), value },
        ),
      });
      const data = /** @type {Transaction} */ (
        await duskAPI.getTransaction(hash)
      );
      const { container } = render(TransactionDetails, {
        ...loaded,
        data,
        market: null,
      });
      await vi.waitFor(() =>
        expect(
          container.querySelector(".tx-summary-text span"),
        ).toHaveTextContent(`${dusk} DUSK`, { normalizeWhitespace: true }),
      );
      expect(valueOf(container, /^amount$/i)).toBe(`${dusk} DUSK`);
      expect(valueOf(container, /deposit$/i)).toBe(`${dusk} DUSK`);
      expect(valueOf(container, /fee$/i)).toBe("9,007,199.254740993 DUSK");
      expect(valueOf(container, /gas used/i)).toBe(
        "1 of 18,446,744,073,709,551,615",
      );
      expect(valueOf(container, /gas price/i)).toBe(
        "9,007,199,254,740,993 LUX",
      );
      expect(valueOf(container, /nonce/i)).toBe(MAX);

      const lines = await payload(container);
      expect(lines).toContain(`"value": ${lux}`);
      expect(lines).toContain(`"deposit": ${lux}`);
      expect(lines).toContain(`"nonce": ${MAX}`);
    },
  );

  it("multiplies gas and price exactly above 2^53", async () => {
    // 2,999,999,999 × 3,002,403 LUX: each a safe number, their product odd.
    answer({ transactions: [spent({ gasPrice: 3002403 }, {}, 2999999999)] });
    const [{ feepaid }] = await duskAPI.getTransactions(1);

    expect(formatDuskExact(feepaid)).toBe("9,007,208.996997597");
  });

  it.each(CASES)("shows exact %s LUX amounts and fees", async (lux, dusk) => {
    answer({
      transactions: [spent({ gasPrice: raw(lux) }, { value: raw(lux) })],
    });
    const data = await duskAPI.getTransactions(1);
    for (const mobile of [false, true]) {
      const { container, unmount } = render(Transactions, { data, mobile });
      expect(titlesIn(container)).toStrictEqual(
        Array(mobile ? 1 : 2).fill(`${dusk} DUSK`),
      );
      unmount();
    }
  });

  it.each(CASES)(
    "preserves %s LUX block rewards and fees",
    async (lux, dusk) => {
      answer({
        blocks: [
          {
            ...gqlBlock.block,
            transactions: [],
            fees: raw(lux),
            reward: raw(lux),
          },
        ],
      });
      const [block] = await duskAPI.getBlocks(1);
      for (const mobile of [false, true]) {
        const { container, unmount } = render(Blocks, {
          data: [block],
          mobile,
        });
        const titles = titlesIn(container);
        expect(
          mobile ? titles : titles.filter((title) => title?.endsWith("DUSK")),
        ).toStrictEqual(Array(mobile ? 1 : 2).fill(`${dusk} DUSK`));
        unmount();
      }
      const json = JSON.stringify({
        height: 487166,
        prev_block_cert: { validation: { bitset: raw(lux) } },
      });
      answer({ block: { header: { json } } });
      const { container } = render(BlockDetails, {
        ...loaded,
        data: block,
        payload: await duskAPI.getBlockDetails(hash),
      });
      expect(valueOf(container, /reward$/i)).toBe(`${dusk} DUSK`);
      expect(valueOf(container, /^fees$/i)).toBe(`${dusk} DUSK`);

      expect(await payload(container)).toContain(`"bitset": ${lux}`);
    },
  );

  it("identifies deposit recipients above 2^53 LUX", async () => {
    // The amount its call names is compared with the DUSK it sent.
    const args = Buffer.from(
      encodeDepositArgs({
        amountLux: BigInt(STAKE),
        minGasLimit: 200_000,
        to: recipient,
      }),
    ).toString("base64");

    const method = "depositETHToWithValue";
    answer({
      tx: spent(
        { callData: { contractId: bridge, fnName: method } },
        { call: { fn_args: args, fn_name: method }, deposit: raw(STAKE) },
      ),
    });
    const transaction = /** @type {Transaction} */ (
      await duskAPI.getTransaction(hash)
    );

    expect(bridgeDepositRecipient(transaction, 2)).toBe(recipient);
  });
});
