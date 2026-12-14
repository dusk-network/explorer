import { describe, expect, it } from "vitest";
import { apiNodeLocations, nodeLocationsCount } from "#lib/mock-data/index.js";
import { addCountAndUnique } from "..";

describe("addCountAndUnique", () => {
  it("groups cities by country and sorts by frequency", () => {
    expect(addCountAndUnique(apiNodeLocations)).toStrictEqual(
      nodeLocationsCount,
    );
  });
});
