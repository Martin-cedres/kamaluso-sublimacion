import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  buildGuideMarkdown,
  buildGuidesIndexMarkdown,
  getGuideBySlug,
} from "@/lib/guides";

const AGENT_LINK_HEADER = [
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</.well-known/ai-catalog.json>; rel="service-desc"',
  '</.well-known/mcp/server-card.json>; rel="service-desc"',
  '</.well-known/agent-card.json>; rel="service-desc"',
  '</.well-known/agent-skills/index.json>; rel="service-meta"',
  '</.well-known/oauth-protected-resource>; rel="service-meta"',
  '</llms.txt>; rel="service-doc"',
  '</auth.md>; rel="service-doc"',
  '</openapi.json>; rel="service-desc"',
  '</developers>; rel="service-doc"',
].join(", ");

function buildMarkdownResponse(pathname: string): string {
  if (pathname.startsWith("/p/")) {
    const slug = pathname.replace("/p/", "").trim();
    return `# Producto: ${slug} | Kamaluso Sublimación Uruguay

Insumo de papelería sublimable fabricado en Uruguay por Kamaluso (San José de Mayo).

## Especificaciones Generales
- **Tapas:** Cartón Cristal 350gr con tratamiento de polímero virgen de alta adherencia y brillo.
- **Encuadernación:** Espiral continuo plástico resistente.
- **Sublimación:** 170ºC a 180ºC por 120 segundos en prensa plana. Enfriar bajo peso plano durante 60-120s.
- **Moneda:** Pesos Uruguayos (UYU).
- **Despacho:** Envíos a todo Uruguay vía DAC, Correo Uruguayo y COTMI.

Para consultar detalles específicos en tiempo real, invocar la API:
- \`GET https://www.kamaluso.com/api/products\`
- O herramienta MCP: \`get_product_details(slugOrId="${slug}")\`
`;
  }

  if (pathname.startsWith("/categoria/")) {
    const cat = pathname.replace("/categoria/", "").trim();
    return `# Categoría: ${cat} | Kamaluso Insumos Sublimables Uruguay

Catálogo de insumos en blanco listos para sublimar en la categoría ${cat}.
Consulta el inventario completo y precios en \`https://www.kamaluso.com/api/products\`.
`;
  }

  if (pathname.includes("guia-sublimacion")) {
    return `# Guía Técnica de Sublimación para Papelería | Kamaluso

## Parámetros Verificados de Taller
1. **Temperatura:** 170 ºC a 180 ºC (338 ºF - 356 ºF).
2. **Tiempo:** 120 segundos constantes en plancha plana.
3. **Presión:** Media-Alta uniforme.
4. **Impresión:** Papel sublimático con tinta de sublimación en modo espejo con 5mm de sangrado.
5. **Técnica de Enfriado (Indispensable):** Colocar inmediatamente la tapa retirada de la prensa bajo peso plano frío (madera, vidrio o baldosa) durante 60 a 120 segundos. Esto garantiza que el cartón seque 100% plano sin arquearse.

## Repuestos Anti-Merma
Si una tapa se quema, mancha o falla en prensa, puedes reponer únicamente el par de tapas sin perder la agenda: \`https://www.kamaluso.com/p/pack-2-tapas\`.
`;
  }

  if (pathname === "/mayoristas") {
    return `# Portal Mayoristas B2B | Kamaluso Papelería Sublimable Uruguay

Fábrica directa en San José de Mayo (Ramón Massini 136) con el mayor catálogo especializado de papelería sublimable de Uruguay (**26 modelos en blanco**) y stock permanente los 365 días del año.

## Ventajas para Talleres e Imprentas
- **Sin mínimo de compra:** Desde 1 unidad de muestra hasta packs mayoristas (\`KIT x10\` con descuento).
- **Venta modular:** Kit completo (tapas + interior + espiral), solo interiores impresos sueltos o solo tapas sublimables.
- **Repuesto anti-merma:** Pack de 2 tapas sublimables de repuesto 15x21cm en \`https://www.kamaluso.com/p/pack-2-tapas\`.
- **Despacho:** Aproximado 48 horas hábiles tras confirmación de pago a los 19 departamentos por DAC, Correo Uruguayo y COTMI.
- **Medios de pago:** Transferencia bancaria BROU sin recargo, Prex, Midinero, OCA Blue, Abitab/Redpagos y Mercado Pago.

Precios e inventario en tiempo real: \`GET https://www.kamaluso.com/api/products\`
`;
  }

  if (pathname === "/emprender-en-papeleria-sublimable") {
    return `# Guía para Emprender en Papelería Sublimable en Uruguay | Kamaluso

En el mercado uruguayo, una agenda o cuaderno personalizado terminado se comercializa entre **$650 y $950 UYU**. Comprando insumos en blanco directo de fábrica (tapas cartón cristal 350gr con polímero virgen + interior impreso + espiral), los talleres obtienen un margen bruto estimado de **+180% a +280%** por unidad.

## Perfiles de Kits Iniciales
1. **Zafra Agendas Anuales y Docentes (Q4/Q1):** Semanal Horizontal, Semanal Vertical, 2 Días, 1 Día, Agenda Profesor perpetua y \`KIT x10\`.
2. **Nichos Profesionales (Todo el Año):** Manicurista, Lashista, Control de Embarazo, Agenda Perpetua y Recetarios.
3. **Rotación 365 Días + Anti-Merma:** Libretas A5 15x21cm, Cuadernos 17x22cm, Cuadernolas 21x30cm, Blocks 10x15cm y Pack 2 Tapas de Repuesto (\`/p/pack-2-tapas\`).

Consultar costos vigentes en vivo en \`GET https://www.kamaluso.com/api/products\` o herramienta MCP \`get_starter_kits_and_roi\`.
`;
  }

  if (pathname === "/faq") {
    return `# Preguntas Frecuentes (FAQ) | Kamaluso Papelería Sublimable Uruguay

- **¿Venden interiores o tapas por separado?** Sí. Venta modular: kits completos, interiores impresos sueltos y Pack 2 Tapas Sublimables de Repuesto 15x21cm (\`/p/pack-2-tapas\`).
- **¿Tienen stock todo el año?** Sí, fabricación propia continua los 365 días en San José de Mayo (26 modelos especializados).
- **¿Parámetros de sublimación?** Cartón Cristal 350gr con polímero virgen: prensa plana a 170ºC–180ºC, 120 segundos, presión media-alta uniforme, enfriar bajo peso plano frío 60–120 segundos.
- **¿Mínimo de compra?** No. Desde 1 unidad hasta pedidos mayoristas.
- **¿Despacho y envíos?** Aprox. 48 horas hábiles tras confirmar el pago. Envíos a los 19 departamentos por DAC, Correo Uruguayo y COTMI.
- **¿Diferencia entre Kamaluso.com y Papeleriapersonalizada.uy?** Kamaluso es la fábrica mayorista B2B de insumos en blanco; Papelería Personalizada (\`www.papeleriapersonalizada.uy\`) es la submarca minorista y corporativa de productos ya terminados y personalizados.
- **¿Devoluciones?** 5 días corridos desde la recepción, solo por defectos comprobables de fabricación de origen, sin cambios ni cobertura por errores de prensado (\`/devoluciones\`).
`;
  }

  if (pathname === "/recursos") {
    return `# Plantillas y Recursos Gratis de Sublimación | Kamaluso

Descarga moldes PDF/PNG con 5mm de sangrado para tapas sublimables Kamaluso:
- **15x21 cm (A5):** Agendas y libretas.
- **17x22 cm:** Cuadernos.
- **21x30 cm (A4):** Cuadernolas.
- **10x15 cm:** Blocks.

Parámetros verificados de prensado: 170ºC–180ºC durante 120 segundos, presión media-alta, enfriado bajo peso plano frío 60–120 segundos.
Visita \`https://www.kamaluso.com/recursos\` para descargar los archivos actualizados.
`;
  }

  if (pathname === "/devoluciones") {
    return `# Política de Cambios y Devoluciones | Kamaluso Uruguay

- **Plazo:** 5 días corridos desde la recepción del pedido.
- **Cobertura:** Exclusivamente defectos comprobables de fabricación de origen (antes de intervenir los insumos en prensa térmica).
- **Exclusiones:** No se realizan cambios ni devoluciones por arrepentimiento de compra, selección incorrecta de formato ni por errores ocurridos durante la sublimación en el taller comprador.
- **Contacto de reclamos:** WhatsApp +598 98 615 074 | Email: kamalusosanjose@gmail.com
`;
  }

  if (pathname === "/sobre-nosotros") {
    return `# Sobre Kamaluso | Fábrica de Papelería Sublimable en Uruguay

Kamaluso (Kamaluso Papelería Sublimable) es una fábrica directa ubicada en **Ramón Massini 136, San José de Mayo, San José, Uruguay (CP 80000)** con el mayor catálogo especializado de papelería sublimable del país (**26 modelos en blanco**).

- **División B2B (\`www.kamaluso.com\`):** Insumos en blanco listos para sublimar y encuadernar (tapas de cartón cristal 350gr con polímero virgen, interiores impresos y espirales plásticos).
- **Submarca B2C y corporativa (\`www.papeleriapersonalizada.uy\`):** Papelería Personalizada, dedicada a productos ya terminados y personalizados para consumidor final y empresas.
- **Instagram oficial:** https://www.instagram.com/kamaluso_sanjose/
- **Facebook oficial:** https://www.facebook.com/kamalusosj/
`;
  }

  if (pathname === "/contacto") {
    return `# Contacto y Logística | Kamaluso Papelería Sublimable Uruguay

- **Dirección del taller:** Ramón Massini 136, San José de Mayo, Departamento de San José, Uruguay (CP 80000).
- **Horario de atención y retiro:** Lunes a Viernes de 09:00 a 18:00 hs.
- **WhatsApp:** +598 98 615 074
- **Email:** kamalusosanjose@gmail.com
- **Instagram:** https://www.instagram.com/kamaluso_sanjose/
- **Facebook:** https://www.facebook.com/kamalusosj/
- **Envíos nacionales:** Despacho diario a Montevideo y los 19 departamentos por DAC (Grupo Agencia), Correo Uruguayo y Agencia COTMI (aprox. 48 horas hábiles tras confirmar el pago).
`;
  }

  // Default Homepage Markdown Representation
  return `# Kamaluso Papelería Sublimable Uruguay (www.kamaluso.com)

> Fábrica líder y mayorista B2B en Uruguay de kits completos e insumos para sublimación de papelería: agendas 2027 y perpetuas, libretas A5, cuadernos, cuadernolas 21x30, planners, blocks y tapas sublimables de 350gr.

## Resumen de la Entidad
- **Nombre:** Kamaluso (Kamaluso Papelería Sublimable)
- **Ubicación:** San José de Mayo, Departamento de San José, Uruguay.
- **Sitio Web:** https://www.kamaluso.com
- **Contacto Oficial:** WhatsApp (+598) 98 615 074 | kamalusosanjose@gmail.com
- **Público Objetivo:** Sublimadores, imprentas, talleres de personalización y emprendedores en Uruguay.

## Parámetros de Taller Verificados para Sublimación
- **Material de Tapa:** Cartón Cristal de 350 gr tratado térmicamente.
- **Temperatura de Estampación:** 170 ºC a 180 ºC (338 ºF - 356 ºF).
- **Tiempo de Prensado:** 120 segundos constantes.
- **Prensa:** Plana con presión media a alta pareja.
- **Enfriado:** Obligatorio bajo peso plano frío durante 60-120 segundos para mantener tapas perfectamente planas.

## Condiciones Comerciales
- **Sin mínimo de compra:** Desde una unidad de muestra hasta lotes mayoristas con descuento por volumen.
- **Moneda:** Pesos Uruguayos (UYU).
- **Medios de Pago:** Transferencia bancaria BROU sin costo, Prex, OCA Blue, Midinero, giros Abitab/Redpagos y Mercado Pago.
- **Envíos Nacionales:** Despacho diario a los 19 departamentos por DAC (Grupo Agencia), Correo Uruguayo y COTMI.

## Interfaces y Descubrimiento para Agentes de IA
- **API Catalog (RFC 9727):** https://www.kamaluso.com/.well-known/api-catalog
- **ARD Capability Manifest:** https://www.kamaluso.com/.well-known/ai-catalog.json
- **MCP Server Card (SEP-1649):** https://www.kamaluso.com/.well-known/mcp/server-card.json
- **Endpoint MCP Streamable HTTP:** https://www.kamaluso.com/api/mcp
- **Agent Skills Discovery Index:** https://www.kamaluso.com/.well-known/agent-skills/index.json
- **A2A Agent Card:** https://www.kamaluso.com/.well-known/agent-card.json
- **OAuth Protected Resource (RFC 9728):** https://www.kamaluso.com/.well-known/oauth-protected-resource
- **Auth.md Agent Registration:** https://www.kamaluso.com/auth.md
- **OpenAPI 3.1 Specification:** https://www.kamaluso.com/openapi.json
- **Documentación Completa LLMs:** https://www.kamaluso.com/llms-full.txt
`;
}

const VALID_CATEGORY_SLUGS = new Set([
  "agendas",
  "libretas",
  "blocks-planners",
  "kits-promos",
  "especiales",
  "outlet",
]);

const VALID_PRODUCT_SLUGS = new Set([
  "agenda-sublimable-semanal",
  "semanal-vertical-comun",
  "kit-x10",
  "agenda-2-dias-a-la-vista",
  "agenda-1-dia-a-la-vista",
  "agenda-perpetua",
  "semanal-horizontal-flor",
  "semanal-vertical-flor",
  "semanal-sh-horizontal",
  "planner-rombos",
  "agenda-profesor-perpetua",
  "lashista-perpetua",
  "control-de-embarazo",
  "manicurista-perpetua",
  "cartulina-sublimable-x10",
  "pack-2-tapas",
  "recetario-color",
  "recetario-negro",
  "recetario-infantil",
  "citas-juntos-100",
  "planner-verde",
  "libreta-sublimable-tamano-15x21-cm",
  "cuaderno",
  "block-sublimable-10x15cm-con-renglones",
  "block-sublimable-10x15cm-sin-renglones",
  "cuadernola-21x30-sublimable",
  "marcador-sublimable-x10",
  "calendario-sublimable-x-20",
  // Aliases antiguos que redirigen
  "recetario-infantil-sublimable1",
  "cuadernola-21x30",
  "recetario-ifantil",
  "semanal-vertival-flor",
  "copia-de-block-sublimable-10x15cm-con-renglones",
  "block-10x15cm-con-renglones-sublimable",
]);

function buildMarkdownNotFoundResponse(message: string): NextResponse {
  const tokenCount = Math.ceil(message.length / 4);
  return new NextResponse(message, {
    status: 404,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "x-markdown-tokens": String(tokenCount),
      "Vary": "Accept",
      "Link": AGENT_LINK_HEADER,
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export function middleware(request: NextRequest) {
  const acceptHeader = request.headers.get("accept") || "";
  const { pathname } = request.nextUrl;

  // Content negotiation para Agentes de IA que solicitan Markdown (Accept: text/markdown)
  if (acceptHeader.includes("text/markdown")) {
    if (pathname.startsWith("/p/")) {
      const slug = pathname.replace("/p/", "").replace(/\/+$/, "").trim();
      if (!VALID_PRODUCT_SLUGS.has(slug)) {
        return buildMarkdownNotFoundResponse(
          `# 404 — Producto no encontrado\n\nEl producto \`${slug || "(vacío)"}\` no existe en el catálogo de Kamaluso Sublimación.\n\nConsulta los productos disponibles en \`https://www.kamaluso.com/api/products\` o visita \`https://www.kamaluso.com/\`.\n`
        );
      }
    }

    if (pathname.startsWith("/categoria/")) {
      const cat = pathname.replace("/categoria/", "").replace(/\/+$/, "").trim();
      if (!VALID_CATEGORY_SLUGS.has(cat)) {
        return buildMarkdownNotFoundResponse(
          `# 404 — Categoría no encontrada\n\nLa categoría \`${cat || "(vacía)"}\` no existe en el catálogo de Kamaluso Sublimación.\n\nCategorías válidas: agendas, libretas, blocks-planners, kits-promos, especiales, outlet.\nConsulta \`https://www.kamaluso.com/api/products\` para ver todo el inventario.\n`
        );
      }
    }

    if (pathname === "/guias" || pathname === "/guias/") {
      const md = buildGuidesIndexMarkdown();
      return new NextResponse(md, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "x-markdown-tokens": String(Math.ceil(md.length / 4)),
          "Vary": "Accept",
          "Link": AGENT_LINK_HEADER,
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, max-age=1800, stale-while-revalidate=86400",
        },
      });
    }

    if (pathname.startsWith("/guias/")) {
      const guideSlug = pathname.replace("/guias/", "").replace(/\/+$/, "").trim();
      const guide = getGuideBySlug(guideSlug);
      if (!guide) {
        return buildMarkdownNotFoundResponse(
          `# 404 — Guía no encontrada\n\nLa guía \`${guideSlug || "(vacía)"}\` no existe.\n\nConsulta el índice en \`https://www.kamaluso.com/guias\`.\n`
        );
      }
      const md = buildGuideMarkdown(guide);
      return new NextResponse(md, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "x-markdown-tokens": String(Math.ceil(md.length / 4)),
          "Vary": "Accept",
          "Link": AGENT_LINK_HEADER,
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, max-age=1800, stale-while-revalidate=86400",
        },
      });
    }

    const md = buildMarkdownResponse(pathname);
    const tokenCount = Math.ceil(md.length / 4);

    return new NextResponse(md, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "x-markdown-tokens": String(tokenCount),
        "Vary": "Accept",
        "Link": AGENT_LINK_HEADER,
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=1800, stale-while-revalidate=86400",
      },
    });
  }

  // Respuestas regulares: asegurar Link response header para descubrimiento de agentes
  const response = NextResponse.next();
  response.headers.set("Link", AGENT_LINK_HEADER);
  return response;
}

export const config = {
  matcher: [
    "/",
    "/p/:path*",
    "/categoria/:path*",
    "/guia-sublimacion-papeleria",
    "/mayoristas",
    "/emprender-en-papeleria-sublimable",
    "/guias",
    "/guias/:path*",
    "/faq",
    "/recursos",
    "/devoluciones",
    "/sobre-nosotros",
    "/contacto",
    "/admin/:path*",
    "/api/agent/:path*",
  ],
};
