import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {initPostHog, posthogConfig} from "../analytics";
import {posthogProxyPath, posthogRewrites} from "../posthog-proxy";
import {redirectPathname} from "../site-path";

test("posthog config sends through the first-party proxy and leaves replay off", () => {
  const config = posthogConfig("https://us.i.posthog.com");
  assert.equal(config.api_host, "/ingest");
  assert.equal(config.ui_host, "https://us.posthog.com");
  assert.equal(config.defaults, "2026-08-30");
  assert.equal(config.capture_pageview, "history_change");
  assert.equal(config.disable_session_recording, true);
  assert.equal(posthogConfig("https://eu.i.posthog.com").ui_host, "https://eu.posthog.com");
  assert.equal(posthogConfig(undefined).api_host, posthogProxyPath);
  assert.equal(posthogConfig("").ui_host, "https://us.posthog.com");
  const registered: Record<string, unknown>[] = [];
  config.loaded?.({register(properties: Record<string, unknown>) { registered.push(properties); }} as never);
  assert.deepEqual(registered, [{site: "rangeset"}]);
});

test("posthog rewrites target the configured cloud region and keep assets on the asset host", () => {
  assert.deepEqual(posthogRewrites("https://us.i.posthog.com/"), [
    {source: "/ingest/static/:path*", destination: "https://us-assets.i.posthog.com/static/:path*"},
    {source: "/ingest/array/:path*", destination: "https://us-assets.i.posthog.com/array/:path*"},
    {source: "/ingest/:path*", destination: "https://us.i.posthog.com/:path*"},
  ]);
  assert.equal(posthogRewrites("https://eu.i.posthog.com")[2].destination, "https://eu.i.posthog.com/:path*");
  assert.equal(posthogRewrites("https://eu.i.posthog.com")[0].destination, "https://eu-assets.i.posthog.com/static/:path*");
  for (const host of [undefined, "", "https://analytics.example.test", "http://us.i.posthog.com", "https://us.posthog.com"]) {
    assert.equal(posthogRewrites(host)[2].destination, "https://us.i.posthog.com/:path*");
  }
  const proxy = readFileSync(new URL("../../proxy.ts", import.meta.url), "utf8");
  assert.match(proxy, /ingest\(\?:\/\|\$\)/);
  assert.equal(redirectPathname("/zh/products/beta/"), "/zh/products/beta");
  assert.equal(redirectPathname("/"), null);
  assert.equal(redirectPathname("/ingest/e/"), "/ingest/e");
});

test("posthog stays uninitialized when the project key is absent", () => {
  const previous = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
  try {
    assert.doesNotThrow(() => initPostHog());
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
    else process.env.NEXT_PUBLIC_POSTHOG_KEY = previous;
  }
});
