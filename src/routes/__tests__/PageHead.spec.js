import { cleanup, render } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, expect, it, vi } from "vitest";

import { openPage } from "#lib/dusk/test-helpers/page.js";
import PageHead from "../PageHead.svelte";

vi.mock("$app/state", async () => {
  const { page } = await import("#lib/dusk/test-helpers/page.js");
  return {
    page: {
      get route() {
        return { id: page.url.pathname.replace(/\/$/, "") || "/" };
      },
    },
  };
});

afterEach(cleanup);

/** @param {string} selector */
function content(selector) {
  const matches = document.head.querySelectorAll(selector);
  expect(matches).toHaveLength(1);
  return matches[0].getAttribute("content");
}

it("updates the sitemap page's head on navigation and drops its address on detail pages", async () => {
  render(PageHead);
  const descriptions = new Set();
  for (const [path, title] of [
    ["/", "Dusk Explorer"],
    ["/blocks/", "Blocks | Dusk Explorer"],
    ["/transactions/", "Transactions | Dusk Explorer"],
    ["/provisioners/", "Provisioners | Dusk Explorer"],
  ]) {
    openPage(path + "?moved=1");
    await tick();
    const url = "https://explorer.dusk.network" + path;
    expect(document.title).toBe(title);
    expect(content('[property="og:title"]')).toBe(title);
    expect(content('[name="twitter:title"]')).toBe(title);
    const description = content('[name="description"]');
    expect(description).toBeTruthy();
    descriptions.add(description);
    expect(content('[property="og:description"]')).toBe(description);
    expect(content('[name="twitter:description"]')).toBe(description);
    expect(content('[property="og:url"]')).toBe(url);
    expect(document.head.querySelectorAll('[rel="canonical"]')).toHaveLength(1);
    expect(document.head.querySelector('[rel="canonical"]')).toHaveAttribute(
      "href",
      url,
    );
  }
  expect(descriptions.size).toBe(4);

  for (const path of [
    "/blocks/block/?id=123",
    "/transactions/transaction/?id=456",
    "/accounts/?key=abc",
    "/search/?q=abc",
    "/unknown/",
  ]) {
    openPage(path);
    await tick();
    expect(document.title).toBe("Dusk Explorer");
    expect(
      document.head.querySelector('[rel="canonical"], [property="og:url"]'),
    ).toBeNull();
  }
});
