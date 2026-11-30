import {displayParameter, localNote, partDisplay, type Translator} from "@/i18n/copy";
import type {ParameterRow} from "@/lib/parameters/model";

export type SpecFact = {name: string; value: string; description?: string};

const omittedValues = new Set(["", "—", "–", "●", "○", "N/A"]);

export function publishedSpecFacts(t: Translator, locale: string, rows: readonly ParameterRow[], index: number): SpecFact[] {
  const facts: SpecFact[] = [];
  for (const row of rows) {
    if (row.field.key === "msrp" || row.field.type === "parts" || row.field.dataOnly) continue;
    const parameter = row.cells[index];
    if (!parameter || parameter.state !== "known" || parameter.reviewCode) continue;
    const value = (row.field.type === "boolean" && (parameter.value === true || parameter.value === false)
      ? t(parameter.value ? "status.yes" : "status.no")
      : displayParameter(t, locale, row.field, parameter)).replace(/\s+/g, " ").trim();
    if (omittedValues.has(value)) continue;
    const label = row.label === row.field.label ? t("field." + row.field.key)
      : locale === "en" ? row.label : partDisplay(t, row.label) ?? row.label;
    const scope = row.subgroup ? partDisplay(t, row.subgroup) ?? row.subgroup : "";
    const name = [scope, label].filter(Boolean).join(" · ").replace(/\s+/g, " ").trim();
    if (!name) continue;
    const description = [row.referenceNote, row.note].filter((text): text is string => Boolean(text))
      .map((text) => localNote(t, text)).filter(Boolean).join(" ");
    facts.push({name, value, ...(description && {description})});
  }
  return facts;
}
