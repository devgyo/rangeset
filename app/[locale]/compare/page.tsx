import {ClientMessages} from "@/i18n/client-messages";
import {getTranslations} from "next-intl/server";
import {currentLocale} from "@/i18n/seo";
import {languageTags, localizedPath, pageAlternates} from "@/i18n/routing";
import {displayParameter} from "@/i18n/copy";
import type { Metadata } from "next";
import { ComparisonGrid, type ComparisonProduct, type PickerProduct } from "@/components/catalog/comparison-grid";
import {JsonLd} from "@/components/json-ld";
import { type CatalogCard, type ProductDetail } from "@/lib/product-view";
import { listProducts, readProducts, type CatalogListing } from "@/lib/catalog";
import {brandLink} from "@/lib/outbound";
import { buildComparison, comparisonHref, comparisonIds } from "@/lib/comparison";
import {comparisonJsonLd, comparisonProduct} from "@/lib/product-jsonld";
import {publishedSpecFacts} from "@/lib/spec-facts";
import {siteUrl} from "@/lib/site";

import { parametersOf } from "@/lib/brands";
import { getParameter } from "@/lib/parameters/model";
import { fieldsByKey } from "@/lib/parameters/registry";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([currentLocale(), getTranslations()]);
  return {
    title: t("ui.compare_products"),
    description: t("seo.compare_description"),
    alternates: pageAlternates("/compare", locale),
    robots: {index: false, follow: true},
  };
}

function summary(product: Pick<CatalogCard, "slug" | "name" | "image" | "gender" | "category" | "taxonomy" | "msrp" | "currency" | "example" | "status">): ComparisonProduct {
  return { slug: product.slug, name: product.name, image: product.image, gender: product.gender,
    category: product.category, taxonomy: product.taxonomy, msrp: product.msrp, currency: product.currency, example: product.example, discontinued: product.status === "discontinued" };
}

function picker(product: CatalogListing): PickerProduct {
  const {brand, brandSlug, family, subTags, modelNumbers, series, membrane} = product;
  return {...summary(product), brand, brandSlug, family, subTags, modelNumbers, series, membrane};
}

export default async function ComparePage({ searchParams }: PageProps<"/[locale]/compare">) {
  const { ids } = await searchParams;
  const [products, catalog, t, locale] = await Promise.all([readProducts(comparisonIds(ids)), listProducts(), getTranslations(), currentLocale()]);
  const price = fieldsByKey.get("msrp")!;
  const compared = products.slice(0, 4);
  const selected = compared.map((product: ProductDetail) => ({
    ...summary(product), outbound: brandLink(product, locale), priceLabel: displayParameter(t, locale, price, getParameter(parametersOf(product), price)),
  }));
  const groups = buildComparison(compared);
  const pageName = t("ui.compare_products");
  const description = t("seo.compare_description");
  const structured = compared.length >= 2 && compared.every((product) => !product.example) ? comparisonJsonLd({
    url: new URL(localizedPath(comparisonHref(compared.map(({slug}) => slug)), locale), siteUrl).href,
    name: pageName,
    description,
    inLanguage: languageTags[locale],
  }, compared.map((product, index) => comparisonProduct(
    product,
    new URL(localizedPath(`/products/${product.slug}`, locale), siteUrl).href,
    publishedSpecFacts(t, locale, groups.flatMap(({rows}) => rows), index),
  ))) : null;
  return (
    <div className="site-width py-7 sm:py-11">
      <JsonLd data={structured} />
      <h1 className="page-title mb-5 sm:mb-7">{pageName}</h1>
      <ClientMessages scope="compare">
        <ComparisonGrid products={selected} catalog={catalog.map(picker)}
          groups={groups} explicitIds={ids !== undefined} />
      </ClientMessages>
    </div>
  );
}
