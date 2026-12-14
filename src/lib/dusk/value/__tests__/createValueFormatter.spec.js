import { expect, it } from "vitest";
import { createValueFormatter, createCompactFormatter } from "..";
it("formats full and compact values", () => {
  const full = createValueFormatter("en");
  const compact = createCompactFormatter("en");
  expect(full(9e5)).toBe("900,000");
  expect(full(1e6)).toBe("1,000,000");
  expect(full(123456.367)).toBe("123,456.367");
  expect(compact(9e5)).toBe("900.00K");
  expect(compact(1e6)).toBe("1.00M");
});
