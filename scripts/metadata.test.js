import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { JSDOM } from "jsdom";
import { loadEnv } from "vite";

const origin = "https://explorer.dusk.network";
const base = loadEnv("production", process.cwd()).VITE_BASE_PATH ?? "";
const icons = [
  ["icon", "favicon.ico", "32x32"],
  ["icon", "favicon.png", "48x48"],
  ["icon", "favicon.svg", "any"],
  ["apple-touch-icon", "apple-touch-icon.png", "180x180"],
];
const pages = [
  ["/", "Dusk Explorer", /Dusk network/i],
  ["/blocks/", "Blocks | Dusk Explorer", /blocks?.*height/i],
  ["/transactions/", "Transactions | Dusk Explorer", /transactions?.*fee/i],
  ["/provisioners/", "Provisioners | Dusk Explorer", /provisioners?.*stake/i],
];

// Read the adapter's output without running the client that fills in the head.
function head(file) {
  return new JSDOM(readFileSync(file, "utf8")).window.document.head;
}

test("the built icons match the originals", () => {
  for (const [, name] of icons) {
    assert.deepEqual(
      readFileSync("build/" + name),
      readFileSync("static/" + name),
      name,
    );
  }
});

const otherFiles = new Set(globSync("build/**/*.html"));
otherFiles.add(join("build", "404.html"));
for (const [path, title, subject] of pages) {
  const file = join("build", path, "index.html");
  otherFiles.delete(file);
  test(file, () => {
    const page = head(file);
    function one(selector) {
      const matches = page.querySelectorAll(selector);
      assert.equal(matches.length, 1, "Expected exactly one " + selector);
      return matches[0];
    }

    assert.equal(one("title").textContent, title);
    const description = one('meta[name="description"]').content;
    assert.match(description, subject);
    assert.equal(one('meta[property="og:description"]').content, description);
    assert.equal(one('meta[property="og:title"]').content, title);
    assert.equal(one('meta[property="og:site_name"]').content, "Dusk Explorer");
    assert.equal(one('meta[property="og:url"]').content, origin + path);
    assert.equal(one('link[rel="canonical"]').href, origin + path);

    const data = one('script[type="application/ld+json"]');
    assert.deepEqual(JSON.parse(data.textContent), {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": origin + "/#website",
      name: "Dusk Explorer",
      alternateName: ["explorer.dusk.network"],
      url: origin + "/",
      inLanguage: "en",
      publisher: { "@id": "https://dusk.network/#organization" },
    });

    for (const [rel, name, size] of icons) {
      const link = one(`link[rel="${rel}"][href="${base}/${name}"]`);
      assert.equal(link.getAttribute("sizes"), size);
    }
  });
}

// A query identifies each account, block or transaction. Its shared HTML,
// the search page and the fallback must not claim a sitemap page's address.
for (const file of otherFiles) {
  test(file, () => {
    const page = head(file);
    assert.equal(
      page.querySelectorAll('link[rel="canonical"], meta[property="og:url"]')
        .length,
      0,
    );
  });
}
