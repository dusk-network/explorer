import { describe, expect, it } from "vitest";

import { MarketDataInfo } from "..";

describe("MarketDataInfo", () => {
  const marketData = {
    currentPrice: {},
    marketCap: {},
  };
  const now = new Date();
  const marketDataInfo = new MarketDataInfo(marketData, now);

  it("should expose a method to convert the instance to JSON and a static method to parse it", () => {
    const newMarketDataInfo = MarketDataInfo.parse(marketDataInfo.toJSON());

    expect(newMarketDataInfo.toStorageData()).toStrictEqual({
      data: marketData,
      lastUpdate: now,
    });
  });

  it("should expose a method to convert the data to the format used for storage", () => {
    expect(marketDataInfo.toStorageData()).toStrictEqual({
      data: marketData,
      lastUpdate: now,
    });
  });
});
