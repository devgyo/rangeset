import assert from "node:assert/strict";
import {test} from "node:test";
import {initPostHog, posthogConfig} from "../analytics";

test("posthog config uses the configured host and leaves replay off", () => {
  const host = "https://analytics.example.test";
  const config = posthogConfig(host);
  assert.equal(config.api_host, host);
  assert.equal(config.defaults, "2026-08-30");
  assert.equal(config.capture_pageview, "history_change");
  assert.equal(config.disable_session_recording, true);
  assert.equal("api_host" in posthogConfig(undefined), false);
  assert.equal("api_host" in posthogConfig(""), false);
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
