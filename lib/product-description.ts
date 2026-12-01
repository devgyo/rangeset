import {plainText} from "./product-view";

export function publishedProductDescription(locale: string, summary: unknown, fallback: string) {
  const english = locale === "en" ? plainText(summary) : "";
  return english || fallback;
}
