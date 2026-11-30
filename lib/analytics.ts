import posthog, {type PostHogConfig} from "posthog-js";
import {posthogIngestHost, posthogProxyPath, posthogUiHost} from "./posthog-proxy";

const site = "rangeset";

export function posthogConfig(host: string | undefined): Partial<PostHogConfig> {
  const ingest = posthogIngestHost(host);
  return {
    api_host: posthogProxyPath,
    ui_host: posthogUiHost(ingest),
    defaults: "2026-08-30",
    capture_pageview: "history_change",
    disable_session_recording: true,
    loaded(client) {
      client.register({site});
    },
  };
}

export function initPostHog() {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return;
  posthog.init(key, posthogConfig(process.env.NEXT_PUBLIC_POSTHOG_HOST));
}

export function capture(event: string, properties?: Record<string, string>) {
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY || !posthog.__loaded) return;
  posthog.capture(event, properties);
}
