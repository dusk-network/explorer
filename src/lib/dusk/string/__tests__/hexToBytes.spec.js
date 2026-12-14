import { describe, expect, it } from "vitest";
import { hexToBytes } from "..";

describe("hexToBytes", () => {
  it.each([
    ["a1b2", [161, 178]],
    ["0f1e", [15, 30]],
    ["0011223344", [0, 17, 34, 51, 68]],
    ["A1B2", [161, 178]],
    ["0F1E", [15, 30]],
  ])("decodes %s", (hex, bytes) =>
    expect(hexToBytes(hex)).toEqual(new Uint8Array(bytes)),
  );
  it.each(["a1b", "123", "zxy1", "0x1g", ""])("rejects %s", (hex) =>
    expect(() => hexToBytes(hex)).toThrow(Error),
  );
});
