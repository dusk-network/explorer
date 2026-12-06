import { resolve } from "$app/paths";

/**
 * @template {string | URL} T
 * @param {T} path
 */
const addBasePath = (path) => {
  if (path instanceof URL || !path.startsWith("/")) {
    return path;
  }

  const base = resolve("/").replace(/\/$/, "");

  return `${base}${path}`;
};

export default addBasePath;
