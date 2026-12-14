import { describe, expect, it } from "vitest";
import { isValidHex } from "..";

describe("isValidHex", () => {
  it.each([
    "0xce4d041b4cce091e9388391730956169691ca37496e063a6a4dbc3cfe75a889c",
    "30786365346430343162346363653039316539333838333931373330393536",
    "a1b2",
    "A1B2",
  ])("accepts %s", (value) => expect(isValidHex(value)).toBe(true));
  it.each([
    "a1b",
    "0x1a2",
    "0xce4d041b4cc;./?-*|e091e938309jklmnoprst56169691ca3~!@#$%^&*()_+=7496e063a6ae75a889c",
    "ghijklmnoprstyuxwz",
    "307863653464;./?-*|393165393338~!@#$%^&*()_+=30393536",
    "0x-1a2b",
    "-0y1a2b",
    "",
    " 0x1a2b ",
    "0x",
  ])("rejects %s", (value) => expect(isValidHex(value)).toBe(false));
});
