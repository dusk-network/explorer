import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig, loadEnv } from "vite";
import { execSync } from "child_process";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  const buildDate = new Date().toISOString().substring(0, 10);
  const buildHash = execSync(
    "git log -1 --grep='explorer:' --format=format:'%h'",
  );
  const APP_VERSION = process.env.npm_package_version ?? "unknown";
  const APP_BUILD_INFO = `${buildHash.toString() || "unknown"} ${buildDate}`;
  const commonPlugins = [
    sveltekit({
      // A host serves it for a page that isn't there, and the app says so.
      adapter: adapter({ fallback: "404.html" }),
      // Kit 3 dropped the built-in $lib alias; keep it so existing imports work.
      alias: { $lib: "src/lib" },
      paths: {
        base: /** @type {"" | `/${string}` | undefined} */ (env.VITE_BASE_PATH),
        relative: false,
      },
    }),
  ];

  // needed to use %sveltekit.env.PUBLIC_APP_VERSION% in app.html
  process.env.PUBLIC_APP_VERSION = APP_VERSION;

  return {
    define: {
      CONFIG: {
        LOCAL_STORAGE_APP_KEY: process.env.npm_package_name,
      },
      "import.meta.env.APP_BUILD_INFO": JSON.stringify(APP_BUILD_INFO),
      "import.meta.env.APP_VERSION": JSON.stringify(APP_VERSION),
      "process.env": {
        VITE_BLOCKS_LIST_ENTRIES: env.VITE_BLOCKS_LIST_ENTRIES,
        VITE_CHAIN_INFO_ENTRIES: env.VITE_CHAIN_INFO_ENTRIES,
        VITE_FEATURE_BLOB_HASHES: env.VITE_FEATURE_BLOB_HASHES,
        VITE_MARKET_DATA_REFETCH_INTERVAL:
          env.VITE_MARKET_DATA_REFETCH_INTERVAL,
        VITE_NODE_URL: env.VITE_NODE_URL,
        VITE_REFETCH_INTERVAL: env.VITE_REFETCH_INTERVAL,
        VITE_RUSK_PATH: env.VITE_RUSK_PATH,
        VITE_TRANSACTIONS_LIST_ENTRIES: env.VITE_TRANSACTIONS_LIST_ENTRIES,
      },
    },
    plugins: commonPlugins,
    resolve: {
      // Vitest runs in Node, but these are DOM tests (jsdom). Prefer browser
      // export conditions so Svelte resolves to the client runtime.
      conditions: mode === "test" ? ["browser"] : undefined,
    },
    server: {
      proxy: {
        "/rusk": {
          rewrite: (path) => path.replace(/^\/rusk/, ""),
          target: "http://localhost:8080/",
        },
      },
    },
    test: {
      coverage: {
        all: true,
        include: ["src/**/*.{js,ts,svelte}"],
        provider: "v8",
      },
      env: {
        APP_BUILD_INFO: "hash1234 2024-01-12",
        APP_VERSION: "0.0.0",
        VITE_BLOCKS_LIST_ENTRIES: "100",
        VITE_CHAIN_INFO_ENTRIES: "15",
        VITE_FEATURE_BLOB_HASHES: "true",
        VITE_MARKET_DATA_REFETCH_INTERVAL: "120000",
        VITE_NODE_URL: "https://nodes.dusk.network",
        VITE_PROVISIONERS_REFETCH_INTERVAL: "30000",
        VITE_REFETCH_INTERVAL: "10000",
        VITE_RUSK_PATH: "",
        VITE_TRANSACTIONS_LIST_ENTRIES: "25",
      },
      environment: "jsdom",
      globalSetup: ["./vite-global-setup.js"],
      include: ["src/**/*.{test,spec}.{js,ts}"],
      server: {
        deps: {
          // Duskit's modules import without file extensions, which only
          // Vite resolves: Node, which would run them, doesn't.
          inline: [/@duskit\//],
        },
      },
      setupFiles: ["./vite-setup.js"],
    },
  };
});
