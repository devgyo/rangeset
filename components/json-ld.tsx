import {serializeJsonLd} from "@/lib/product-jsonld";

export function JsonLd({data}: {data: object | null | undefined}) {
  if (!data) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html: serializeJsonLd(data)}} />;
}
