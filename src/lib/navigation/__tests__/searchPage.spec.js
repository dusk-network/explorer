import { expect, it } from "vitest";

import { searchPagePath, searchQueryOf } from "..";

it.each([
  ["zz-nobody-123.dusk", "zz-nobody-123.dusk"],
  ["a b&c", "a%20b%26c"],
])("encodes %s", (name, encoded) =>
  expect(searchPagePath(name)).toBe("/search/?q=" + encoded),
);
// The tests' base path is "/some-base-path".
it.each([
  ["/some-base-path/search/?q=%20bad_name%20", "bad_name"],
  ["/some-base-path/search/", ""],
  ["/some-base-path/accounts/?q=x", null],
  ["/search/?q=x", null],
  [undefined, null],
])("extracts a trimmed search only on the search page (%s)", (path, expected) =>
  expect(
    searchQueryOf(path ? new URL(path, "http://localhost") : undefined),
  ).toBe(expected),
);
