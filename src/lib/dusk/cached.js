/** Share concurrent requests and keep successes for the session, including null results. A failed request can be retried.
 * @template T
 * @param {Map<string,Promise<T>>} cache
 * @param {string} key
 * @param {()=>Promise<T>} load
 */
export default function cached(cache, key, load) {
  const existing = cache.get(key);
  if (existing) return existing;
  const request = load();
  cache.set(key, request);
  request.catch(() => cache.delete(key));
  return request;
}
