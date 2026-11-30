export const publicSite = "https://rangeset.com";

export function llmsTxt() {
  return `# Rangeset

> Rangeset is an Arc'teryx US catalog and specification comparison site. It publishes product specifications and side-by-side comparisons in English (en), Simplified Chinese (zh), and Japanese (ja). It does not sell products.

Base URL: ${publicSite}/

English URLs have no locale prefix. Simplified Chinese URLs start with \`/zh\`. Japanese URLs start with \`/ja\`. Product names stay in the brand's published wording. Specification labels and comparison copy follow the page language. Product and comparison pages include the specification tables in the initial HTML, plus schema.org JSON-LD in that same language. A published list price is included as an offer only when the offer URL is the brand's official product page. Rangeset does not publish ratings, reviews, or availability.

### Structured data

- Product pages use schema.org Product.
- Comparison pages use schema.org ItemList of those products.
- Pages do not use FAQ, review, or rating markup.

## Catalog

- [Home](/): English entry point
- [Catalog](/products): Arc'teryx US product catalog in English
- [简体中文](/zh): Simplified Chinese entry point
- [简体中文目录](/zh/products): Arc'teryx US catalog in Simplified Chinese
- [日本語](/ja): Japanese entry point
- [日本語カタログ](/ja/products): Arc'teryx US catalog in Japanese

## Comparisons

Published specification comparisons. The on-demand tool at \`/compare\` accepts up to four product ids and is not a catalog index.

- [Beta AR vs Beta SL](/compare/beta-ar-vs-beta-sl): Men's Beta AR and Beta SL shell comparison in English
- [Beta AR 与 Beta SL](/zh/compare/beta-ar-vs-beta-sl): The same comparison in Simplified Chinese
- [Beta ARとBeta SL](/ja/compare/beta-ar-vs-beta-sl): The same comparison in Japanese

## Crawl files

- [Sitemap](${publicSite}/sitemap.xml): Indexable English, Simplified Chinese, and Japanese URLs
- [robots.txt](${publicSite}/robots.txt): Crawl rules. Major AI crawlers may fetch the site. Outbound brand redirects under /out and the analytics proxy under /ingest are disallowed.
`;
}
