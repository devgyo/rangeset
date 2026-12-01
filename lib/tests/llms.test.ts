import assert from "node:assert/strict";
import {test} from "node:test";
import {llmsTxt, publicSite} from "../llms";
import {aiCrawlers, robotsRules} from "../robots-policy";
import {siteUrl} from "../site";

test("llms.txt follows the v2.1 section order and points at the public sitemap", () => {
  const text = llmsTxt();
  const lines = text.trim().split("\n");
  assert.equal(lines[0], "# Rangeset");
  assert.match(lines[2], /^> Rangeset is an Arc'teryx US catalog and specification comparison site/);
  assert.match(text, /English \(en\), Simplified Chinese \(zh\), and Japanese \(ja\)/);
  const base = lines.indexOf(`Base URL: ${publicSite}/`);
  const firstSection = lines.findIndex((line) => line.startsWith("## "));
  assert.ok(base > 2 && base < firstSection);
  assert.match(text, /\[Sitemap\]\(https:\/\/rangeset\.com\/sitemap\.xml\)/);
  for (const path of ["/", "/products", "/zh", "/zh/products", "/ja", "/ja/products", "/compare/beta-ar-vs-beta-sl", "/zh/compare/beta-ar-vs-beta-sl", "/ja/compare/beta-ar-vs-beta-sl"]) {
    assert.match(text, new RegExp(`\\]\\(${path.replaceAll("/", "\\/")}\\)`));
  }
  assert.doesNotMatch(text, /^## Optional$/m);
  assert.match(text, /does not publish ratings, reviews, or availability/);
});

test("robots.txt keeps the site crawlable, names answer-engine crawlers, and declares the sitemap", () => {
  const policy = robotsRules();
  assert.equal(policy.sitemap, new URL("/sitemap.xml", siteUrl).href);
  assert.deepEqual(policy.rules[0], {userAgent: "*", allow: "/", disallow: ["/out", "/ingest"]});
  assert.deepEqual(policy.rules[1].allow, "/");
  assert.deepEqual(policy.rules[1].disallow, ["/out", "/ingest"]);
  for (const agent of ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"] as const) {
    assert.ok(policy.rules[1].userAgent.includes(agent), agent);
  }
  assert.deepEqual(policy.rules[1].userAgent, [...aiCrawlers]);
});
