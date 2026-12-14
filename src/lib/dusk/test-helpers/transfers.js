/**
 * A transaction ID: 64 hex digits.
 *
 * @param {number} n
 */
export const idOf = (n) => n.toString(16).padStart(64, "0");

/** @param {number} length @param {number} first @param {number} stride @param {number} id */
export const transfers = (length, first, stride, id) =>
  Array.from({ length }, (_, i) => ({
    height: first + i * stride,
    origin: idOf(id + i),
  }));
// 37 sent and 21 received over ten days, as user2's on testnet.
export const sent = transfers(37, 4_650_000, 2300, 1000);
export const received = transfers(21, 4_650_100, 4100, 2000);

export const key =
  "qxwSidLBa1rJ74ngfP4GUCaNsAYjMboDPHzbmiVEMmNNK26hVkYe8QccH6ipYdVRsUDnx9QS1KBeu8ZoMDFpXJJE6YCcHy2AykvJ7eEAGc7PGDgCZFV5YJBxzukADkQ2Bgr";
