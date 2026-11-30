import {brandDestination, publishedSku} from "./outbound";
import type {SpecFact} from "./spec-facts";
import type {ProductDetail} from "./product-view";

type ProductMetadata = Pick<ProductDetail, "name" | "brand" | "image" | "hero" | "modelNumbers" | "msrp" | "currency" | "brandSlug"> & {
  description?: string;
  category?: string;
  properties?: SpecFact[];
  officialUrl?: string | null;
};

export type ComparisonItem = ProductMetadata & {url: string};

export function comparisonProduct(product: Omit<ProductMetadata, "description" | "category" | "properties" | "hero" | "officialUrl"> & {url?: string | null}, url: string, properties?: SpecFact[]): ComparisonItem {
  return {
    name: product.name,
    brand: product.brand,
    brandSlug: product.brandSlug,
    image: product.image,
    hero: null,
    modelNumbers: product.modelNumbers,
    msrp: product.msrp,
    currency: product.currency,
    officialUrl: product.url,
    properties,
    url,
  };
}

function absoluteImage(value: string | null | undefined) {
  try {
    const parsed = value && new URL(value);
    return parsed && (parsed.protocol === "https:" || parsed.protocol === "http:") ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

function propertyValues(properties: SpecFact[] | undefined) {
  const values = (properties ?? []).flatMap((fact) => {
    const name = fact.name.trim();
    const value = fact.value.trim();
    if (!name || !value) return [];
    const description = fact.description?.trim();
    return [{"@type": "PropertyValue" as const, name, value, ...(description && {description})}];
  });
  return values.length ? values : undefined;
}

function retailerUrl(product: ProductMetadata) {
  const destination = brandDestination(product.brandSlug ?? "", product.officialUrl ?? null);
  if (!destination) return undefined;
  destination.search = "";
  destination.hash = "";
  return destination.href.replace(/\/$/, "");
}

function offerNode(product: ProductMetadata) {
  const url = retailerUrl(product);
  const priceCurrency = product.currency && /^[A-Z]{3}$/.test(product.currency) ? product.currency : undefined;
  const price = product.msrp !== null && Number.isFinite(product.msrp) && product.msrp > 0 ? product.msrp : undefined;
  const seller = product.brand.trim();
  if (!url || price === undefined || !priceCurrency || !seller) return undefined;
  return {
    "@type": "Offer" as const,
    url,
    price,
    priceCurrency,
    seller: {"@type": "Organization" as const, name: seller},
  };
}

export function productNode(product: ProductMetadata, url: string) {
  const sku = publishedSku(product.modelNumbers);
  const image = absoluteImage(product.image) ?? absoluteImage(product.hero);
  const description = product.description?.trim();
  const category = product.category?.trim();
  const additionalProperty = propertyValues(product.properties);
  const offers = offerNode(product);
  return {
    "@type": "Product" as const,
    "@id": `${url}#product`,
    name: product.name,
    ...(description && {description}),
    ...(product.brand && {brand: {"@type": "Brand" as const, name: product.brand}}),
    ...(image && {image}),
    ...(sku && {sku}),
    ...(category && {category}),
    url,
    ...(additionalProperty && {additionalProperty}),
    ...(offers && {offers}),
  };
}

function webPage(url: string, name: string, inLanguage: string, mainEntity: string, description?: string) {
  const text = description?.trim();
  return {
    "@type": "WebPage" as const,
    "@id": url,
    url,
    name,
    inLanguage,
    ...(text && {description: text}),
    mainEntity: {"@id": mainEntity},
  };
}

export function productJsonLd(product: ProductMetadata, url: string, page: {inLanguage: string; name?: string}) {
  const node = productNode(product, url);
  return {
    "@context": "https://schema.org",
    "@graph": [
      webPage(url, page.name?.trim() || product.name, page.inLanguage, node["@id"], product.description),
      node,
    ],
  };
}

export function comparisonJsonLd(page: {url: string; name: string; description?: string; inLanguage: string}, items: ComparisonItem[]) {
  if (items.length < 2) return null;
  const listId = `${page.url}#comparison`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      webPage(page.url, page.name, page.inLanguage, listId, page.description),
      {
        "@type": "ItemList" as const,
        "@id": listId,
        name: page.name,
        ...(page.description?.trim() && {description: page.description.trim()}),
        numberOfItems: items.length,
        itemListOrder: "https://schema.org/ItemListUnordered",
        itemListElement: items.map((item, index) => {
          const {url, ...product} = item;
          return {
            "@type": "ListItem" as const,
            position: index + 1,
            item: productNode(product, url),
          };
        }),
      },
    ],
  };
}

export function serializeJsonLd(value: object) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
