import {siteUrl} from "./site";

const crawl = {allow: "/", disallow: ["/out", "/ingest"]};

// Answer-engine crawlers are named on purpose. A specific user-agent group
// replaces the `*` group, so each one repeats the /out disallow.
export const aiCrawlers = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
] as const;

export function robotsRules() {
  return {
    rules: [
      {userAgent: "*", ...crawl},
      {userAgent: [...aiCrawlers], ...crawl},
    ],
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
