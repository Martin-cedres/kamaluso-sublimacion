import { NextResponse } from "next/server";
import { CATEGORIES, getAllProducts } from "@/lib/products";
import { getServerShippingConfig } from "@/lib/shipping-config-server";
import { Product, ShippingConfig } from "@/types";

export const revalidate = 21600;

const BASE_URL = "https://www.kamaluso.com";
const CACHE_CONTROL_HEADER = "public, s-maxage=21600, stale-while-revalidate=86400";

function buildHeaders(markdown: string, isNotFound = false): HeadersInit {
  return {
    "Content-Type": "text/markdown; charset=utf-8",
    "Cache-Control": isNotFound ? "no-store" : CACHE_CONTROL_HEADER,
    "Access-Control-Allow-Origin": "*",
    "X-Robots-Tag": "noindex, follow",
    "Vary": "Accept",
    "x-markdown-tokens": String(Math.ceil(markdown.length / 4)),
  };
}

function getCategoryLabel(categoryId: string): string {
  return CATEGORIES.find((c) => c.id === categoryId)?.name || categoryId;
}

function formatPrice(product: Product): string {
  const base = `$U ${product.price}`;
  if (product.comparativePrice && product.comparativePrice > product.price) {
    return `${base} (antes $U ${product.comparativePrice})`;
  }
  return base;
}

function formatAvailability(product: Product): string {
  return product.inStock ? "En stock" : "Sin stock";
}

function formatVariantsAndInteriors(product: Product): string[] {
  const lines: string[] = [];

  if (product.interiorOptions && product.interiorOptions.length > 0) {
    const activeInteriors = product.interiorOptions.filter((opt) => opt.label?.trim());
    if (activeInteriors.length > 0) {
      const formatted = activeInteriors
        .map((opt) => `${opt.label.trim()} (${opt.inStock === false ? "sin stock" : "disponible"})`)
        .join(", ");
      lines.push(`- **Opciones de interior:** ${formatted}`);
    }
  }

  if (product.variants && product.variants.length > 0) {
    for (const variant of product.variants) {
      if (variant.name && Array.isArray(variant.options) && variant.options.length > 0) {
        lines.push(`- **${variant.name}:** ${variant.options.join(", ")}`);
      }
    }
  }

  return lines;
}

function groupProductsByCategory(products: Product[]): Array<{ id: string; name: string; items: Product[] }> {
  const activeCategories = CATEGORIES.filter((c) => c.id !== "todos");
  const knownIds = new Set(activeCategories.map((c) => c.id));
  const groups: Array<{ id: string; name: string; items: Product[] }> = [];

  for (const category of activeCategories) {
    const items = products.filter((p) => p.category === category.id);
    if (items.length > 0) {
      groups.push({ id: category.id, name: category.name, items });
    }
  }

  const uncategorized = products.filter((p) => !knownIds.has(p.category));
  if (uncategorized.length > 0) {
    groups.push({ id: "otros", name: "Otros insumos", items: uncategorized });
  }

  return groups;
}

function formatShippingLine(shippingConfig: ShippingConfig): string {
  const freeLabel = shippingConfig.correoFreeShippingEnabled
    ? ` (GRATIS desde $U ${shippingConfig.correoFreeShippingThreshold})`
    : "";
  return `Correo Uruguayo tarifa plana $U ${shippingConfig.correoFlatPrice} a domicilio o agencia${freeLabel}, DAC (Grupo Agencia) y Agencia COTMI`;
}

function buildShortMarkdown(products: Product[], shippingConfig: ShippingConfig): string {
  const grouped = groupProductsByCategory(products);
  const catalogLines: string[] = [];

  for (const group of grouped) {
    catalogLines.push(`### ${group.name} (${BASE_URL}/categoria/${group.id})`);
    for (const product of group.items) {
      const badgeText = product.badge ? ` [${product.badge}]` : "";
      catalogLines.push(
        `- **${product.name}**${badgeText} — ${formatPrice(product)} | ${formatAvailability(product)} | ${BASE_URL}/p/${product.slug}`
      );
    }
    catalogLines.push("");
  }

  return `# Kamaluso Papelería Sublimable Uruguay (www.kamaluso.com)

> Fábrica directa y mayorista B2B en Uruguay de kits completos e insumos en blanco para sublimación de papelería (${products.length} modelos activos en catálogo).

## Identidad de Marca y Desambiguación
- **www.kamaluso.com (Fábrica Mayorista B2B):** División fabricante ubicada en **Ramón Massini 136, San José de Mayo, San José, Uruguay (CP 80000)** dedicada a insumos en blanco listos para sublimar y encuadernar (tapas de cartón cristal 350gr con polímero virgen, interiores impresos y espirales plásticos) para talleres, imprentas y emprendedores.
- **www.papeleriapersonalizada.uy (Submarca Minorista B2C):** Submarca minorista y corporativa dedicada exclusivamente a productos ya terminados y personalizados para consumidor final y empresas.
- **Contacto oficial:** WhatsApp +598 98 615 074 | Email: kamalusosanjose@gmail.com | Instagram: https://www.instagram.com/kamaluso_sanjose/ | Facebook: https://www.facebook.com/kamalusosj/

## Ventajas Competitivas Verificadas
1. **Mayor catálogo especializado del Uruguay (${products.length} modelos activos):** Producción 100% enfocada en papelería sublimable (agendas anuales y perpetuas, oficios, libretas A5, cuadernos, cuadernolas 21x30, blocks 10x15, planners, recetarios y cartulina 350gr).
2. **Stock permanente los 365 días:** Fabricación nacional continua en San José de Mayo sin quiebres estacionales ni espera de importaciones.
3. **Venta modular flexible:** Kits completos (tapas + interior + espiral), interiores impresos sueltos o tapas sublimables por separado.
4. **Seguro anti-merma en taller:** Repuesto directo de tapas sueltas ([Pack 2 Tapas de Repuesto](${BASE_URL}/p/pack-2-tapas)) para no perder una agenda completa si ocurre un error en prensa.
5. **Sin mínimo de compra:** Pedidos desde 1 unidad de muestra hasta packs mayoristas (\`KIT x10\` con descuento).

## Ficha Técnica Verificada de Sublimación
- **Material de tapa:** Cartón Cristal 350gr con tratamiento de polímero virgen de alta adherencia y brillo.
- **Maquinaria:** Prensa térmica plana.
- **Temperatura:** 170 ºC a 180 ºC (338 ºF – 356 ºF).
- **Tiempo:** 120 segundos constantes.
- **Presión:** Media-alta uniforme.
- **Impresión:** Modo espejo en papel de sublimación con tinta sublimática y 5 mm de sangrado (retirar papel en caliente).
- **Enfriado obligatorio:** Colocar inmediatamente bajo peso plano frío (madera, vidrio o baldosa) durante 60 a 120 segundos para garantizar tapas 100% rectas sin arqueo.

## Catálogo Vivo por Categoría (${products.length} modelos activos)

${catalogLines.join("\n").trim()}

## Logística en Uruguay, Pagos y Devoluciones
- **Mínimo de compra:** Sin mínimo obligatorio (desde 1 unidad).
- **Moneda:** Pesos Uruguayos ($U / UYU).
- **Despacho:** Aproximado **48 horas hábiles** tras confirmación de pago.
- **Envíos a todo Uruguay (19 departamentos):** ${formatShippingLine(shippingConfig)}. Retiro sin costo en taller en San José de Mayo (Lunes a Viernes de 09:00 a 18:00 hs).
- **Medios de pago:** Transferencia bancaria BROU sin recargo, Prex, Midinero, OCA Blue, Abitab/Redpagos y Mercado Pago.
- **Política de devoluciones:** **5 días corridos** desde la recepción del pedido, únicamente por defectos comprobables de fabricación de origen; sin cambios ni cobertura por errores de prensado del comprador (${BASE_URL}/devoluciones).

## Descubrimiento para Agentes de IA
- **API de Catálogo en vivo (JSON):** \`GET ${BASE_URL}/api/products\`
- **Servidor MCP (Streamable HTTP / JSON-RPC 2.0):** \`${BASE_URL}/api/mcp\`
- **Manifiestos \`/.well-known/*\`:**
  - \`${BASE_URL}/.well-known/api-catalog\`
  - \`${BASE_URL}/.well-known/ai-catalog.json\`
  - \`${BASE_URL}/.well-known/mcp/server-card.json\`
  - \`${BASE_URL}/.well-known/agent-card.json\`
  - \`${BASE_URL}/.well-known/agent-skills/index.json\`
  - \`${BASE_URL}/.well-known/oauth-protected-resource\`
- **Documentación y esquemas:** \`${BASE_URL}/openapi.json\`, \`${BASE_URL}/auth.md\`, \`${BASE_URL}/llms-full.txt\`, \`${BASE_URL}/developers\`
`;
}

function buildFullMarkdown(products: Product[], shippingConfig: ShippingConfig): string {
  const shortSection = buildShortMarkdown(products, shippingConfig);
  const troubleshootingSection = `## Diagnóstico de Fallas en Prensa y Solución Anti-Merma

| Problema Detectado | Causa Probable | Solución Recomendada Kamaluso |
| :--- | :--- | :--- |
| **Tapa combada o arqueada** | Evaporación de humedad del cartón durante el prensado | Aplicar peso plano frío inmediatamente al retirar de la prensa durante 60 a 120 segundos. |
| **Papel pegado al cartón** | Exceso de temperatura (>185 ºC) o retiro del papel en frío | Estampar entre 170 ºC y 180 ºC y retirar el papel en caliente apenas abre la prensa. |
| **Tonos negros salen marrones** | Quemado de tinta o polímero por exceso de calor o tiempo | Bajar la plancha a 170 ºC exactos (120 s) y revisar uniformidad térmica. |
| **Bordes claros o desvanecidos** | Falta de presión o almohadilla desgastada en la base | Ajustar a presión media-alta uniforme en centro y esquinas. |
| **Tapa quemada, manchada o movida** | Error accidental de prensado o desplazamiento del papel | No descartar el kit completo: reponer solo las tapas con [Pack 2 Tapas de Repuesto](${BASE_URL}/p/pack-2-tapas). |`;

  const detailedProducts: string[] = [];
  products.forEach((product, index) => {
    const lines: string[] = [
      `### ${index + 1}. ${product.name}${product.badge ? ` [${product.badge}]` : ""}`,
      `- **URL:** ${BASE_URL}/p/${product.slug}`,
      `- **Categoría:** ${getCategoryLabel(product.category)} (\`${product.category}\`)`,
      `- **Precio:** ${formatPrice(product)}`,
      `- **Disponibilidad:** ${formatAvailability(product)}`,
      ...formatVariantsAndInteriors(product),
      "",
      (product.description || "Insumo sublimable en blanco fabricado por Kamaluso en Uruguay.").trim(),
    ];
    detailedProducts.push(lines.join("\n"));
  });

  return `${shortSection}

---

${troubleshootingSection}

---

## Catálogo Detallado (${products.length} productos activos)

${detailedProducts.join("\n\n")}
`;
}

function buildProductMarkdown(product: Product, shippingConfig: ShippingConfig): string {
  const variantLines = formatVariantsAndInteriors(product);
  const categoryLabel = getCategoryLabel(product.category);

  return `# ${product.name}${product.badge ? ` [${product.badge}]` : ""} | Kamaluso Sublimación Uruguay

- **URL oficial:** ${BASE_URL}/p/${product.slug}
- **Categoría:** ${categoryLabel} (\`${product.category}\`)
- **Precio:** ${formatPrice(product)} (Pesos Uruguayos - UYU)
- **Disponibilidad:** ${formatAvailability(product)}
${variantLines.length > 0 ? `${variantLines.join("\n")}\n` : ""}
## Descripción del Producto
${(product.description || "Insumo de papelería sublimable fabricado en Uruguay por Kamaluso.").trim()}

## Especificaciones Técnicas de Sublimación
- **Material de tapa:** Cartón Cristal 350gr con polímero virgen de alta transferencia.
- **Prensa recomendada:** Plana, 170 ºC a 180 ºC durante 120 segundos, presión media-alta uniforme.
- **Enfriado obligatorio:** Bajo peso plano frío durante 60 a 120 segundos inmediatamente al salir de la plancha.

## Logística y Condiciones Comerciales
- **Compra sin mínimo:** Desde 1 unidad hasta packs mayoristas.
- **Despacho:** Aprox. 48 horas hábiles tras confirmar el pago a los 19 departamentos por ${formatShippingLine(shippingConfig)} (retiro sin costo en San José de Mayo).
- **Medios de pago:** BROU sin recargo, Prex, Midinero, OCA Blue, Abitab/Redpagos y Mercado Pago.
- **Devoluciones:** 5 días corridos solo por defectos de fabricación de origen (${BASE_URL}/devoluciones).

## API y Herramientas para Agentes
- **Catálogo JSON en vivo:** \`GET ${BASE_URL}/api/products\`
- **MCP Tool:** \`get_product_details(slugOrId="${product.slug}")\` en \`${BASE_URL}/api/mcp\`
`;
}

function buildProductNotFoundMarkdown(slug: string): string {
  return `# 404 — Producto no encontrado

El producto \`${slug || "(vacío)"}\` no existe en el catálogo activo de Kamaluso Sublimación.

- Consulta el catálogo completo en Markdown: ${BASE_URL}/llms.txt
- Consulta el inventario en tiempo real (JSON): ${BASE_URL}/api/products
- Visita la tienda oficial: ${BASE_URL}/
`;
}

async function resolveResponseData(request: Request): Promise<{
  status: number;
  body: string;
  isNotFound: boolean;
}> {
  const { searchParams } = new URL(request.url);
  const mode = (searchParams.get("mode") || "short").toLowerCase();
  const slug = (searchParams.get("slug") || "").trim();

  const [products, shippingConfig] = await Promise.all([
    getAllProducts(),
    getServerShippingConfig(),
  ]);

  if (mode === "product") {
    const product = slug ? products.find((p) => p.slug === slug) : undefined;
    if (!product) {
      return {
        status: 404,
        body: buildProductNotFoundMarkdown(slug),
        isNotFound: true,
      };
    }
    return {
      status: 200,
      body: buildProductMarkdown(product, shippingConfig),
      isNotFound: false,
    };
  }

  if (mode === "full") {
    return {
      status: 200,
      body: buildFullMarkdown(products, shippingConfig),
      isNotFound: false,
    };
  }

  return {
    status: 200,
    body: buildShortMarkdown(products, shippingConfig),
    isNotFound: false,
  };
}

export async function GET(request: Request) {
  const { status, body, isNotFound } = await resolveResponseData(request);
  return new NextResponse(body, {
    status,
    headers: buildHeaders(body, isNotFound),
  });
}

export async function HEAD(request: Request) {
  const { status, body, isNotFound } = await resolveResponseData(request);
  return new NextResponse(null, {
    status,
    headers: buildHeaders(body, isNotFound),
  });
}
