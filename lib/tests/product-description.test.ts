import assert from "node:assert/strict";
import {test} from "node:test";
import {createTranslator} from "next-intl";
import ja from "../../messages/ja.json";
import zh from "../../messages/zh.json";
import {publishedProductDescription} from "../product-description";

const summary = "Durable, breathable, weatherproof GORE-TEX PRO ePE shell for all-round mountain use.";

test("english metadata keeps the plain official summary and other locales use translated copy", () => {
  assert.equal(publishedProductDescription("en", `<p>${summary}</p>`, "fallback"), summary);
  assert.equal(publishedProductDescription("en", "   ", "Published configuration and specs for the Arc'teryx Beta AR Jacket."),
    "Published configuration and specs for the Arc'teryx Beta AR Jacket.");
  for (const [locale, messages] of [["zh", zh], ["ja", ja]] as const) {
    const fallback = createTranslator({locale, messages})("seo.product_description", {brand: "Arc'teryx", name: "Beta AR Jacket"});
    assert.equal(publishedProductDescription(locale, summary, fallback), fallback);
    assert.equal(fallback.includes(summary), false);
    assert.match(fallback, /Beta AR Jacket/);
  }
});
