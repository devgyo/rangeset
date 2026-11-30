const defaultIngestHost = "https://us.i.posthog.com";

export const posthogProxyPath = "/ingest";

export function posthogIngestHost(host: string | undefined) {
  try {
    const url = new URL(host || defaultIngestHost);
    if (url.protocol === "https:" && /^[a-z]{2}\.i\.posthog\.com$/.test(url.hostname)) return url.origin;
  } catch {
    // An unset or non-PostHog value stays on the existing US Cloud project.
  }
  return defaultIngestHost;
}

export function posthogAssetHost(ingestHost: string) {
  const url = new URL(ingestHost);
  url.hostname = url.hostname.replace(".i.posthog.com", "-assets.i.posthog.com");
  return url.origin;
}

export function posthogUiHost(ingestHost: string) {
  const region = new URL(ingestHost).hostname.split(".")[0];
  return `https://${region}.posthog.com`;
}

export function posthogRewrites(host: string | undefined) {
  const ingest = posthogIngestHost(host);
  const assets = posthogAssetHost(ingest);
  const path = posthogProxyPath;
  return [
    {source: `${path}/static/:path*`, destination: `${assets}/static/:path*`},
    {source: `${path}/array/:path*`, destination: `${assets}/array/:path*`},
    {source: `${path}/:path*`, destination: `${ingest}/:path*`},
  ];
}
