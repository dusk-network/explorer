import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import * as appNavigation from "$app/navigation";
import { resolve } from "$app/paths";

import { addBasePath, goto } from "..";

describe("goto", () => {
  const base = resolve("/").replace(/\/$/, "");
  const gotoSpy = vi.spyOn(appNavigation, "goto");

  afterEach(() => {
    gotoSpy.mockClear();
  });

  afterAll(() => {
    gotoSpy.mockRestore();
  });

  const url = new URL("http://www.example.com/");
  it.each([
    ["/", base + "/"],
    ["/foo/path", base + "/foo/path"],
    ["/some-path", base + "/some-path"],
    ["foo/bar", "foo/bar"],
    ["http://example.com/", "http://example.com/"],
    [url, url],
  ])("adds the base only to absolute paths (%s)", async (path, expected) => {
    expect(addBasePath(path)).toBe(expected);
    await goto(path);
    expect(gotoSpy).toHaveBeenCalledExactlyOnceWith(expected);
  });
});
