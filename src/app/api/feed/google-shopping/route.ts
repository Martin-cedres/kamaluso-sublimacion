import { NextResponse } from "next/server";
import { getAllProducts } from "@/lib/products";
import { getServerShippingConfig } from "@/lib/shipping-config-server";
import type { Product } from "@/types";

export const dynamic = "force-dynamic";

// Slugs que poseen imagen limpia sin marcas de agua/logos en public/products/feed/<slug>.webp
const CLEAN_FEED_IMAGE_SLUGS = new Set<string>([
  "semanal-vertical-comun",
  "control-de-embarazo",
  "agenda-perpetua",
  "agenda-1-dia-a-la-vista",
  "marcador-sublimable-x10",
  "block-sublimable-10x15cm-sin-renglones",
  "calendario-sublimable-x-20",
  "citas-juntos-100",
  "recetario-color",
  "semanal-sh-horizontal",
  "semanal-vertical-flor",
  "semanal-horizontal-flor",
  "recetario-negro",
  "pack-2-tapas",
  "planner-verde",
  "block-sublimable-10x15cm-con-renglones",
  "manicurista-perpetua",
  "cartulina-sublimable-x10",
  "cuaderno",
  "cuadernola-21x30-sublimable",
  "libreta-sublimable-tamano-15x21-cm",
  "recetario-infantil",
]);

function buildFeedDescriptionSuffix(totalModels: number): string {
  return ` | Fabricantes directos con ${totalModels} modelos de papelería sublimable de Uruguay y stock todo el año. Venta de kit completo, interiores por separado o tapas de repuesto sin mínimo de compra.`;
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeCdata(value: string): string {
  return value.replace(/\]\]>/g, "]] >");
}

function detectProductMeasure(text: string): string {
  if (/21\s*x\s*4/i.test(text)) return "21x4cm";
  if (/7[.,]5\s*x\s*10[.,]5/i.test(text)) return "7.5x10.5cm";
  if (/21\s*x\s*30/i.test(text)) return "21x30cm";
  if (/10\s*x\s*15/i.test(text)) return "10x15cm";
  if (/17\s*x\s*22/i.test(text)) return "17x22cm";
  if (/\bA4\b/i.test(text)) return "A4";
  if (/15\s*x\s*21/i.test(text) || /\bA5\b/i.test(text)) return "15x21cm";
  const m = text.match(/(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)\s*cm/i);
  if (m) return `${m[1].replace(",", ".")}x${m[2].replace(",", ".")}cm`;
  return "15x21cm";
}

function buildSeoProductTitle(product: Product): string {
  const baseName = product.name.trim();
  const lowerName = baseName.toLowerCase();
  const combinedLower = `${baseName} ${product.description || ""}`.toLowerCase();

  if (product.slug === "marcador-sublimable-x10" || lowerName.includes("marcador")) {
    return "Pack x10 Marcadores Señaladores Sublimables 21x4cm (Cartulina Cristal 350gr) - Kamaluso";
  }

  if (product.slug === "calendario-sublimable-x-20" || lowerName.includes("calendario")) {
    return "Pack x20 Calendarios Sublimables 2027 para Heladera 7.5x10.5cm (Cartulina 350gr + Almanaque + Imán) - Kamaluso";
  }

  if (product.slug === "pack-2-tapas" || lowerName.includes("pack 2 tapas")) {
    return "Pack 2 Tapas Sublimables 350gr Repuesto 15x21cm A5 Por Separado - Kamaluso";
  }

  if (product.slug === "kit-x10") {
    return "Kit Mayorista x10 Agendas Semanales Sublimables 2027 15x21cm en Blanco - Kamaluso";
  }

  if (product.slug === "planner-rombos" || lowerName.includes("planner")) {
    return `${baseName} Sublimable Perpetuo 15x21cm (Tapas 350gr + Interior + Espiral) - Kamaluso`;
  }

  if (product.slug === "control-de-embarazo") {
    return "Cuaderno Control de Embarazo Sublimable 15x21cm (Tapas 350gr + Interior + Espiral) - Kamaluso";
  }

  if (product.category === "agendas") {
    let title = baseName;
    if (!/agenda\s+sublimable/i.test(title)) {
      title = /^agenda\b/i.test(title)
        ? title.replace(/^agenda\b/i, "Agenda Sublimable")
        : `Agenda Sublimable ${title}`;
    }

    const isUndatedOrSpecialAgenda =
      lowerName.includes("202") ||
      lowerName.includes("perpetua") ||
      lowerName.includes("perpetuo") ||
      combinedLower.includes("perpetuo") ||
      combinedLower.includes("perpetua") ||
      lowerName.includes("profesor") ||
      lowerName.includes("lashista") ||
      lowerName.includes("manicurista") ||
      lowerName.includes("embarazo") ||
      lowerName.includes("pack") ||
      lowerName.includes("planner") ||
      lowerName.includes("kit");

    if (!isUndatedOrSpecialAgenda && !/\b202\d\b/.test(title)) {
      title = `${title} 2027`;
    }

    if (!/15\s*x\s*21\s*cm/i.test(title)) {
      title = `${title} 15x21cm`;
    } else {
      title = title.replace(/15\s*x\s*21\s*cm/gi, "15x21cm");
    }

    return `${title} (Kit Completo o Interior) - Kamaluso`;
  }

  const stationeryKeywords = [
    "libreta",
    "cuaderno",
    "cuadernola",
    "block",
    "planner",
    "recetario",
    "cartulina",
  ];
  const isStationeryItem =
    stationeryKeywords.some((kw) => combinedLower.includes(kw)) ||
    product.category === "libretas" ||
    product.category === "blocks-planners" ||
    product.category === "especiales";

  if (isStationeryItem) {
    let title = baseName;
    const isCartulina =
      lowerName.includes("cartulina") || product.slug.includes("cartulina");

    if (!/sublimable/i.test(title)) {
      title = `${title} Sublimable`;
    }

    const measure = detectProductMeasure(`${baseName} ${product.description || ""}`);
    const measurePattern = new RegExp(
      measure.replace("cm", "\\s*cm").replace("x", "\\s*x\\s*"),
      "i"
    );

    if (measurePattern.test(title)) {
      title = title.replace(measurePattern, measure);
    } else {
      const bareMeasure = measure.replace(/cm$/i, "");
      const barePattern = new RegExp(bareMeasure.replace("x", "\\s*x\\s*"), "i");
      if (barePattern.test(title)) {
        title = title.replace(barePattern, measure);
      } else {
        title = `${title} ${measure}`;
      }
    }

    const suffix = isCartulina
      ? "(Cartón Cristal 350gr) - Kamaluso"
      : "(Kit Tapas 350gr + Interior + Espiral) - Kamaluso";

    return `${title} ${suffix}`;
  }

  return /sublimable/i.test(baseName)
    ? `${baseName} - Kamaluso`
    : `${baseName} Sublimable - Kamaluso`;
}

function buildSeoProductDescription(product: Product, suffix: string): string {
  const rawBase = (product.description || product.name)
    .replace(/\s+/g, " ")
    .replace(/\]\]>/g, "]] >")
    .trim();

  const maxTotalLength = 1000;
  const maxBaseLength = maxTotalLength - suffix.length;

  const trimmedBase =
    rawBase.length > maxBaseLength
      ? `${rawBase.slice(0, Math.max(0, maxBaseLength - 3)).trimEnd()}...`
      : rawBase;

  return escapeCdata(`${trimmedBase}${suffix}`).slice(0, maxTotalLength);
}

function resolveGoogleProductCategory(product: Product): string {
  const slug = product.slug.toLowerCase();
  if (
    slug === "cartulina-sublimable-x10" ||
    slug === "pack-2-tapas" ||
    slug === "marcador-sublimable-x10"
  ) {
    return "505395";
  }
  if (product.category === "libretas" || slug.includes("block")) {
    return "922";
  }
  return "927";
}

function resolveMultipackCount(product: Product): number | null {
  if (
    product.slug === "kit-x10" ||
    product.slug === "cartulina-sublimable-x10" ||
    product.slug === "marcador-sublimable-x10"
  ) {
    return 10;
  }
  if (product.slug === "calendario-sublimable-x-20") {
    return 20;
  }
  if (product.slug === "pack-2-tapas") {
    return 2;
  }
  const slugMatch = product.slug.match(/\bx\s*(\d+)\b/i);
  if (slugMatch) {
    const count = Number(slugMatch[1]);
    if (count >= 2) return count;
  }
  const nameMatch = product.name.match(/\bx\s*(\d+)\b/i);
  if (nameMatch) {
    const count = Number(nameMatch[1]);
    if (count >= 2) return count;
  }
  return null;
}

export async function GET() {
  const [products, shippingConfig] = await Promise.all([
    getAllProducts(),
    getServerShippingConfig(),
  ]);
  const baseUrl = "https://www.kamaluso.com";
  const feedDescriptionSuffix = buildFeedDescriptionSuffix(products.length);

  const itemsXml = products
    .map((product: Product) => {
      const productUrl = `${baseUrl}/p/${product.slug}`;
      const resolveImgUrl = (img: string) =>
        img.startsWith("http")
          ? img
          : `${baseUrl}${img.startsWith("/") ? img : `/${img}`}`;

      const hasCleanFeedImage = CLEAN_FEED_IMAGE_SLUGS.has(product.slug);

      const rawImages = (product.images || []).filter(Boolean);
      const primaryImage = hasCleanFeedImage
        ? `${baseUrl}/products/feed/${product.slug}.webp`
        : rawImages.length > 0
        ? resolveImgUrl(rawImages[0])
        : `${baseUrl}/agenda_fondo_kamaluso.jpg`;

      // Si usamos imagen limpia de feed para evitar "Promotional overlay on image",
      // omitimos additional_image_link con posibles marcas de agua / logos "K".
      const additionalImagesXml = hasCleanFeedImage
        ? ""
        : rawImages
            .slice(1, 11)
            .map(
              (img) =>
                `      <g:additional_image_link>${escapeXml(resolveImgUrl(img))}</g:additional_image_link>`
            )
            .join("\n");

      const shippingPrice =
        shippingConfig.correoFreeShippingEnabled &&
        product.price >= shippingConfig.correoFreeShippingThreshold
          ? 0
          : shippingConfig.correoFlatPrice;

      const availability = product.inStock ? "in_stock" : "out_of_stock";
      const seoTitle = escapeCdata(buildSeoProductTitle(product));
      const seoDescription = buildSeoProductDescription(product, feedDescriptionSuffix);
      const safeProductType = escapeCdata(`Papelería Sublimable > ${product.category}`);
      const googleCategory = resolveGoogleProductCategory(product);
      const measure = detectProductMeasure(`${product.name} ${product.description || ""}`);
      const multipack = resolveMultipackCount(product);
      const isCoverOrCardstockOnly =
        product.slug === "pack-2-tapas" ||
        product.slug === "cartulina-sublimable-x10" ||
        product.slug === "marcador-sublimable-x10";
      const isCalendario = product.slug === "calendario-sublimable-x-20";
      const materialText = isCoverOrCardstockOnly
        ? "Cartón cristal sublimable 350gr con polímero virgen"
        : isCalendario
        ? "Cartón cristal sublimable 350gr con polímero virgen, almanaque impreso 12 meses e imán"
        : "Cartón cristal sublimable 350gr con polímero virgen, papel obra y espiral";

      const hasDiscount =
        typeof product.comparativePrice === "number" &&
        product.comparativePrice > product.price;
      const regularPriceXml = hasDiscount
        ? `<g:price>${Number(product.comparativePrice).toFixed(2)} UYU</g:price>\n      <g:sale_price>${Number(product.price).toFixed(2)} UYU</g:sale_price>`
        : `<g:price>${Number(product.price).toFixed(2)} UYU</g:price>`;

      return `    <item>
      <g:id>${escapeXml(product.id)}</g:id>
      <g:title><![CDATA[${seoTitle}]]></g:title>
      <g:description><![CDATA[${seoDescription}]]></g:description>
      <g:link>${escapeXml(productUrl)}</g:link>
      <g:image_link>${escapeXml(primaryImage)}</g:image_link>
${additionalImagesXml ? `${additionalImagesXml}\n` : ""}      <g:availability>${availability}</g:availability>
      ${regularPriceXml}
      <g:brand>Kamaluso</g:brand>
      <g:condition>new</g:condition>
      <g:identifier_exists>no</g:identifier_exists>
      <g:google_product_category>${googleCategory}</g:google_product_category>
      <g:product_type><![CDATA[${safeProductType}]]></g:product_type>
      <g:material><![CDATA[${escapeCdata(materialText)}]]></g:material>
      <g:color>Blanco sublimable</g:color>
      <g:size>${escapeXml(measure)}</g:size>
${multipack ? `      <g:multipack>${multipack}</g:multipack>\n` : ""}      <g:custom_label_0>${escapeXml(product.category)}</g:custom_label_0>
      <g:custom_label_1>B2B-Sublimacion</g:custom_label_1>
      <g:shipping>
        <g:country>UY</g:country>
        <g:service>Correo Uruguayo (Domicilio o Agencia)</g:service>
        <g:price>${shippingPrice.toFixed(2)} UYU</g:price>
      </g:shipping>
    </item>`;
    })
    .join("\n");

  const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>Kamaluso Sublimación Uruguay</title>
    <link>${baseUrl}</link>
    <description>Catálogo oficial de insumos de papelería sublimable de 350gr en Uruguay</description>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xmlContent, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=14400, stale-while-revalidate=86400",
    },
  });
}
