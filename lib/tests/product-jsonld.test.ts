import assert from "node:assert/strict";
import {test} from "node:test";
import {createTranslator} from "next-intl";
import en from "../../messages/en.json";
import zh from "../../messages/zh.json";
import ja from "../../messages/ja.json";
import {known, missing, type ParameterRow} from "../parameters/model";
import {fieldsByKey} from "../parameters/registry";
import {comparisonJsonLd, productJsonLd, serializeJsonLd} from "../product-jsonld";
import {publishedSpecFacts} from "../spec-facts";

const url = "https://rangeset.com/ja/products/beta-ar";
const base = {name: "Beta AR Jacket", brand: "Arc’teryx", image: null, hero: null, msrp: null};
const jaPage = {inLanguage: "ja", name: "Beta AR Jacket · メンズ"};

function nodes(value: object) {
  const parsed = JSON.parse(serializeJsonLd(value)) as {"@context": string; "@graph": Array<Record<string, unknown>>};
  const graph = parsed["@graph"];
  return {
    parsed,
    page: graph.find((node) => node["@type"] === "WebPage"),
    product: graph.find((node) => node["@type"] === "Product"),
    list: graph.find((node) => node["@type"] === "ItemList"),
  };
}

function keys(value: unknown, found = new Set<string>()): Set<string> {
  if (Array.isArray(value)) for (const item of value) keys(item, found);
  else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      found.add(key);
      keys(item, found);
    }
  }
  return found;
}

test("Product JSON-LD emits the known Brand, SKU, and image without a Rangeset offer", () => {
  const image = "https://images.arcteryx.com/beta.jpg";
  const {parsed, page, product} = nodes(productJsonLd({...base, image, modelNumbers: ["1062", "X000011062"],
    msrp: 650, currency: "USD", description: "公表仕様", category: "ハードシェル",
    properties: [{name: "重量", value: "455 g"}]}, url, jaPage));
  assert.equal(parsed["@context"], "https://schema.org");
  assert.equal(page?.inLanguage, "ja");
  assert.equal(page?.name, jaPage.name);
  assert.equal(page?.description, "公表仕様");
  assert.equal(page?.mainEntity && (page.mainEntity as {"@id": string})["@id"], `${url}#product`);
  assert.deepEqual(product, {
    "@type": "Product", "@id": `${url}#product`, name: "Beta AR Jacket", description: "公表仕様",
    brand: {"@type": "Brand", name: "Arc’teryx"}, image, sku: "X000011062", category: "ハードシェル", url,
    additionalProperty: [{"@type": "PropertyValue", name: "重量", value: "455 g"}],
  });
  const present = keys(parsed);
  for (const forbidden of ["availability", "aggregateRating", "review", "reviewCount", "offers"]) assert.equal(present.has(forbidden), false);
});

test("Product JSON-LD omits unknown facts and safely serializes product names for HTML", () => {
  const json = serializeJsonLd(productJsonLd({...base, name: "Sample </script>", properties: [{name: " ", value: "x"}]}, url, {inLanguage: "en"}));
  assert.doesNotMatch(json, /<\/script>|"sku"|"image"|"offers"|null/);
  const {product} = nodes(JSON.parse(json));
  assert.equal(product?.name, "Sample </script>");
  assert.equal(product?.additionalProperty, undefined);
  assert.equal(nodes(productJsonLd({...base, msrp: 249, currency: "USD"}, url, {inLanguage: "en"})).product?.offers, undefined);
});

test("a list price is one Offer on the official retailer and the image must be absolute", () => {
  const retailer = "https://arcteryx.com/us/en/shop/mens/beta-ar-jacket-1062/?color=black";
  const {product} = nodes(productJsonLd({...base, image: "/missing.jpg", hero: "https://images.arcteryx.com/beta.jpg",
    brandSlug: "arcteryx", officialUrl: retailer, currency: "USD", msrp: 650}, url, {inLanguage: "ja"}));
  assert.equal(product?.image, "https://images.arcteryx.com/beta.jpg");
  assert.equal(product?.url, url);
  assert.deepEqual(product?.offers, {
    "@type": "Offer", url: "https://arcteryx.com/us/en/shop/mens/beta-ar-jacket-1062", price: 650, priceCurrency: "USD",
    seller: {"@type": "Organization", name: "Arc’teryx"},
  });
  const leaf = "https://leaf.arcteryx.com/us/en/shop/mens/gamma-hoody";
  assert.equal((nodes(productJsonLd({...base, brandSlug: "arcteryx", officialUrl: leaf, currency: "USD", msrp: 400}, url, {inLanguage: "en"})).product?.offers as {url: string}).url, leaf);
  const mammut = "https://www.mammut.com/us/en/products/1010-33030/eiger-free";
  assert.equal((nodes(productJsonLd({...base, brand: "Mammut", brandSlug: "mammut", officialUrl: mammut, currency: "USD", msrp: 399}, url, {inLanguage: "en"})).product?.offers as {seller: {name: string}}).seller.name, "Mammut");
  for (const officialUrl of [url, "https://arcteryx.com.bad.test/us/en/shop/mens/beta", "https://example.com/shop/beta", null]) {
    const offered = nodes(productJsonLd({...base, brandSlug: "arcteryx", officialUrl, currency: "USD", msrp: 650}, url, {inLanguage: "en"})).product;
    assert.equal(offered?.offers, undefined, String(officialUrl));
    assert.equal(offered?.url, url);
  }
  assert.equal(nodes(productJsonLd({...base, image: "/missing.jpg"}, url, {inLanguage: "en"})).product?.image, undefined);
  assert.equal(keys(product).has("offerCount"), false);
});

test("comparison JSON-LD is an unordered ItemList in the page language", () => {
  const pageUrl = "https://rangeset.com/zh/compare/beta-ar-vs-beta-sl";
  assert.equal(comparisonJsonLd({url: pageUrl, name: "对比", inLanguage: "zh-Hans"}, [{...base, url}]), null);
  const {page, list} = nodes(comparisonJsonLd({
    url: pageUrl, name: "Beta AR 和 Beta SL 对比", description: "对比官方参数。", inLanguage: "zh-Hans",
  }, [
    {...base, url, properties: [{name: "重量", value: "455 g", description: "测量基准不同或未公布"}]},
    {...base, name: "Beta SL Jacket", url: "https://rangeset.com/zh/products/beta-sl", msrp: 450, currency: "USD",
      brandSlug: "arcteryx", officialUrl: "https://arcteryx.com/us/en/shop/mens/beta-sl-jacket"},
  ])!);
  assert.equal(page?.inLanguage, "zh-Hans");
  assert.equal(page?.mainEntity && (page.mainEntity as {"@id": string})["@id"], `${pageUrl}#comparison`);
  assert.equal(list?.numberOfItems, 2);
  assert.equal(list?.itemListOrder, "https://schema.org/ItemListUnordered");
  const elements = list?.itemListElement as Array<{position: number; item: {"@type": string; name: string; offers?: object; additionalProperty?: object}}>;
  assert.deepEqual(elements.map(({position}) => position), [1, 2]);
  assert.equal(elements[0].item["@type"], "Product");
  assert.equal(elements[0].item.name, "Beta AR Jacket");
  assert.equal(elements[0].item.offers, undefined);
  assert.deepEqual(elements[0].item.additionalProperty, [{"@type": "PropertyValue", name: "重量", value: "455 g", description: "测量基准不同或未公布"}]);
  assert.deepEqual(elements[1].item.offers, {
    "@type": "Offer", url: "https://arcteryx.com/us/en/shop/mens/beta-sl-jacket", price: 450, priceCurrency: "USD",
    seller: {"@type": "Organization", name: "Arc’teryx"},
  });
  assert.equal((elements[1].item as {url?: string}).url, "https://rangeset.com/zh/products/beta-sl");
  const present = keys(list);
  for (const forbidden of ["availability", "aggregateRating", "review"]) assert.equal(present.has(forbidden), false);
});

const translators = {
  en: createTranslator({locale: "en", messages: en}),
  zh: createTranslator({locale: "zh", messages: zh}),
  ja: createTranslator({locale: "ja", messages: ja}),
};
const field = (key: string) => fieldsByKey.get(key)!;

function row(key: string, cell: ParameterRow["cells"][number], extra: Partial<ParameterRow> = {}): ParameterRow {
  const definition = field(key);
  return {key, field: definition, label: definition.label, cells: [cell], differs: false, ...extra};
}

test("published spec facts use the page language and skip unpublished, price, and fabric-part rows", () => {
  const rows = [
    row("weight", known(455, [], {unit: "g", size: "M"}), {note: "Different or unpublished measurement references"}),
    row("hood", known(true, [])),
    row("fit", missing()),
    row("msrp", known(650, [], {unit: "USD"})),
    row("materials", known([], [])),
  ];
  assert.deepEqual(publishedSpecFacts(translators.en, "en", rows, 0), [
    {name: "Weight", value: "455 g (M)", description: "Different or unpublished measurement references"},
    {name: "Hood", value: "Yes"},
  ]);
  const zhFacts = publishedSpecFacts(translators.zh, "zh", rows, 0);
  assert.equal(zhFacts[0].name, zh.field.weight);
  assert.equal(zhFacts[0].description, zh.ui.different_or_unpublished_measurement_ref);
  assert.equal(zhFacts[1].value, zh.status.yes);
  const jaFacts = publishedSpecFacts(translators.ja, "ja", rows, 0);
  assert.equal(jaFacts[0].name, ja.field.weight);
  assert.equal(jaFacts[1].value, ja.status.yes);
});

test("fabric facts keep the localized material location", () => {
  const composition = known([{fiber: "Nylon", pct: 100, recycled: false}], []);
  const rows = [
    row("fiber_content", composition, {subgroup: "Body", key: "materials.body.fiber_content"}),
    row("fiber_content", composition, {subgroup: "Lining", key: "materials.lining.fiber_content"}),
    row("denier", known([40], []), {subgroup: "Body / Backer", key: "materials.body.backer.denier"}),
    row("garment_recycled_content", known([{pct: 80, scope: "garment"}], []), {subgroup: "Whole garment"}),
  ];
  const enFacts = publishedSpecFacts(translators.en, "en", rows, 0);
  assert.deepEqual(enFacts.map(({name}) => name), [
    "Body · Composition",
    "Lining · Composition",
    "Body / Backer · Yarn denier",
    "Whole garment · Garment recycled content",
  ]);
  const zhFacts = publishedSpecFacts(translators.zh, "zh", rows, 0);
  assert.deepEqual(zhFacts.map(({name}) => name), [
    "衣身 · 成分",
    "里衬 · 成分",
    "衣身 / 背衬 · 旦数",
    "整件 · 整件再生成分",
  ]);
  assert.deepEqual(publishedSpecFacts(translators.ja, "ja", rows, 0).map(({name}) => name), [
    "ボディ · 組成",
    "裏地 · 組成",
    "ボディ / バッカー · デニール",
    "製品全体 · 製品全体のリサイクル素材比率",
  ]);
});
