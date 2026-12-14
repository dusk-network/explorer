import { openPage } from "#lib/dusk/test-helpers/page.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/svelte";
import * as appNavigation from "$app/navigation";
import { decodeBase58 } from "@dusk-network/networks/account";
import { createLensReader } from "@duskdomains/sdk/lens-reader";

import { apiNodeInfo, hostProvisioners } from "#lib/mock-data/index.js";
import { duskAPI } from "#lib/services/index.js";
import { appStore } from "#lib/stores/index.js";

import { SearchField } from "..";

vi.mock("@duskdomains/sdk/lens-reader", () => ({ createLensReader: vi.fn() }));

vi.mock("$app/state", () => import("#lib/dusk/test-helpers/page.js"));
describe("SearchField", () => {
  const account = hostProvisioners[0].key;
  const path = `/some-base-path/accounts/?key=${account}`;
  const reader = { resolve: vi.fn() };
  // The lens's answer for a name whose `moonlight_address` is the account.
  const resolvesToAccount = {
    records: [
      {
        key: "moonlight_address",
        value: Array.from(decodeBase58(account) ?? []),
      },
      null,
    ],
    status: "Active",
    value: { Local: {} },
  };
  const gotoSpy = vi.spyOn(appNavigation, "goto");
  const searchSpy = vi.spyOn(duskAPI, "search").mockResolvedValue(null);

  vi.mocked(createLensReader).mockResolvedValue(/** @type {any} */ (reader));
  appStore.setNodeInfo(apiNodeInfo);

  function field() {
    const onInvalid = vi.fn();
    const { getByRole } = render(SearchField, { onInvalid });
    const input = getByRole("textbox");
    /** @param {string} query */
    async function submit(query) {
      await fireEvent.input(input, { target: { value: query } });
      await fireEvent.submit(
        /** @type {HTMLFormElement} */ (input.closest("form")),
      );
    }
    return { submit, onInvalid, input };
  }
  /** @param {string} query */
  const search = (query) => field().submit(query);
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    openPage("/");
  });

  it.each(["TDI.dusk", "alice.dusk"])(
    "opens the account for %s",
    async (query) => {
      reader.resolve.mockResolvedValueOnce(resolvesToAccount);
      if (query === "TDI.dusk") await search(query);
      else render(SearchField).component.search(query);
      await vi.waitFor(() =>
        expect(gotoSpy).toHaveBeenCalledWith(
          `${path}&name=${query.toLowerCase()}`,
        ),
      );
      expect(reader.resolve).toHaveBeenCalledWith(
        query.toLowerCase(),
        expect.arrayContaining(["moonlight_address"]),
      );
      expect(searchSpy).not.toHaveBeenCalled();
    },
  );

  it.each(["nobody.dusk", "bad_name", "e5f314fb49a8a2f8", "Alice"])(
    "keeps the failed query %s and offers only valid suggestions",
    async (query) => {
      if (query === "nobody.dusk")
        reader.resolve.mockResolvedValueOnce({
          records: [null, null],
          status: "Absent",
          value: "Absent",
        });
      const { submit, onInvalid, input } = field();
      await submit(query);
      await vi.waitFor(() =>
        expect(onInvalid).toHaveBeenCalledExactlyOnceWith({
          query,
          res: expect.any(Error),
          suggestion: query === "Alice" ? "alice.dusk" : undefined,
        }),
      );
      expect(input).toHaveValue(query);
      expect(gotoSpy).not.toHaveBeenCalled();
      if (query === "bad_name") expect(searchSpy).not.toHaveBeenCalled();
    },
  );
  it("ignores late results", async () => {
    const slow = Promise.withResolvers();
    const { submit, onInvalid } = field();
    searchSpy
      .mockReturnValueOnce(/** @type {any} */ (slow.promise))
      .mockResolvedValueOnce({ id: account, type: "account" });

    await submit("12345");
    await submit("67890");
    await vi.waitFor(() =>
      expect(gotoSpy).toHaveBeenCalledExactlyOnceWith(path),
    );

    // The first search finds nothing, after the second opened its page.
    slow.resolve(null);
    await new Promise((resolve) => setTimeout(resolve));

    expect(onInvalid).not.toHaveBeenCalled();
    expect(gotoSpy).toHaveBeenCalledOnce();
  });

  it.each(["search/?q=bad_name", "blocks/"])(
    "replaces only a failed search in history from %s",
    async (page) => {
      openPage("/some-base-path/" + page);
      searchSpy.mockResolvedValueOnce({ id: account, type: "account" });
      await search(account);
      await vi.waitFor(() => expect(gotoSpy).toHaveBeenCalledOnce());

      expect(gotoSpy.mock.lastCall).toStrictEqual(
        page === "blocks/" ? [path] : [path, { replaceState: true }],
      );
    },
  );
  it("uses node search for addresses", async () => {
    await search(account);

    expect(searchSpy).toHaveBeenCalledWith(account);
    expect(reader.resolve).not.toHaveBeenCalled();
  });
});
