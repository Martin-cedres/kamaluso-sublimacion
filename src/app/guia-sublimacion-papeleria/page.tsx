import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { Flame, ShieldCheck, HelpCircle, CheckCircle2, ArrowRight, AlertTriangle, Sparkles, BookOpen, Layers, ShoppingBag } from "lucide-react";
import { getAllProducts } from "@/lib/products";
import { Product } from "@/types";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Cómo Sublimar Tapas 350gr: 170ºC / 120s sin Curvar | Kamaluso",
  description:
    "Guía técnica oficial para sublimar tapas 350gr en prensa plana: 170ºC–180ºC por 120s, enfriado bajo peso plano, solución de errores y repuestos desde $U 20.",
  alternates: {
    canonical: "https://www.kamaluso.com/guia-sublimacion-papeleria",
  },
  openGraph: {
    title: "Cómo Sublimar Tapas de Cartón 350gr: Tiempos y Temperatura (170ºC / 120s) | Kamaluso",
    description:
      "Guía técnica oficial para sublimar tapas de cartón cristal de 350gr en prensa plana: 170ºC a 180ºC por 120 segundos, presión media-alta y técnica de enfriamiento bajo peso plano sin curvar.",
    url: "https://www.kamaluso.com/guia-sublimacion-papeleria",
    siteName: "Kamaluso Sublimación",
    locale: "es_UY",
    type: "article",
    images: [
      {
        url: "https://www.kamaluso.com/agenda_fondo_kamaluso.jpg",
        width: 1200,
        height: 630,
        alt: "Guía Técnica Oficial de Sublimación de Tapas Kamaluso",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Cómo Sublimar Tapas de Cartón 350gr: Tiempos y Temperatura (170ºC / 120s) | Kamaluso",
    description:
      "Guía técnica oficial para sublimar tapas de cartón cristal de 350gr en prensa plana: 170ºC a 180ºC por 120 segundos, presión media-alta y técnica de enfriamiento bajo peso plano sin curvar.",
    images: ["https://www.kamaluso.com/agenda_fondo_kamaluso.jpg"],
  },
};

const jsonLdHowTo = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "name": "Cómo sublimar tapas de cartón de 350gr para agendas y libretas sin que se doblen",
  "description": "Procedimiento paso a paso para estampar tapas de papelería sublimable con polímero virgen en Uruguay.",
  "totalTime": "PT5M",
  "supply": [
    { "@type": "HowToSupply", "name": "Tapas de cartón cristal 350gr Kamaluso con polímero virgen" },
    { "@type": "HowToSupply", "name": "Papel de sublimación impreso en modo espejo con 5mm de sangrado" },
    { "@type": "HowToSupply", "name": "Cinta térmica de alta temperatura" },
    { "@type": "HowToSupply", "name": "Papel manteca o teflón protector" }
  ],
  "tool": [
    { "@type": "HowToTool", "name": "Prensa térmica plana de calor" },
    { "@type": "HowToTool", "name": "Objeto plano y pesado (libro, tabla o bloque de madera) para enfriar bajo peso" }
  ],
  "step": [
    {
      "@type": "HowToStep",
      "position": 1,
      "name": "Diseño en espejo con 5mm de sangrado",
      "text": "Diseña tu portada dejando 5mm de sangrado por lado e imprime en papel de sublimación de secado rápido siempre en modo espejo con perfil de color fotográfico."
    },
    {
      "@type": "HowToStep",
      "position": 2,
      "name": "Encintado térmico firme",
      "text": "Coloca la tapa con el lado blanco resinado frente al papel impreso y pega con cinta térmica firme en las cuatro esquinas para evitar imágenes fantasma o desenfoque."
    },
    {
      "@type": "HowToStep",
      "position": 3,
      "name": "Prensado a 170ºC–180ºC por 120s",
      "text": "Estampa en prensa plana térmica a 170ºC – 180ºC durante 120 segundos constantes con presión uniforme media a alta."
    },
    {
      "@type": "HowToStep",
      "position": 4,
      "name": "Enfriamiento bajo peso plano por 60–120s",
      "text": "Retira el papel de sublimación de inmediato al salir de la prensa y coloca la tapa caliente sobre una mesa plana bajo un objeto pesado plano durante 60 a 120 segundos para fijar la rigidez del cartón sin curvatura."
    }
  ]
};

const jsonLdFaqTroubleshooting = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "¿Por qué la tapa queda combada o doblada al sublimar?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "El calor evapora la humedad natural del cartón y provoca tensión superficial. Se soluciona al 100% aplicando peso plano inmediatamente al retirarla de la prensa mientras las fibras se enfrían durante 60 a 120 segundos."
      }
    },
    {
      "@type": "Question",
      "name": "¿Por qué el papel se pega al cartón sublimable?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Ocurre por exceso de temperatura (más de 185ºC) o por retirar el papel cuando la tapa ya se enfrió. Asegúrate de retirar el papel en caliente con un movimiento fluido apenas sale de la prensa."
      }
    },
    {
      "@type": "Question",
      "name": "¿Por qué los tonos negros salen marrones al estampar?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Es el clásico síntoma de 'quemado' por exceso de tiempo o temperatura. Baja la plancha a 170ºC exactos y comprueba con un termómetro láser que la resistencia de la prensa sea uniforme."
      }
    },
    {
      "@type": "Question",
      "name": "¿Por qué los bordes quedan con menos color o desvanecidos?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Indica falta de presión o silicona desgastada en la base de la prensa térmica. Ajusta la perilla de presión a media-alta para que la fuerza sea pareja tanto en el centro como en las esquinas."
      }
    },
    {
      "@type": "Question",
      "name": "¿Qué hago si me equivoqué y se quemó, manchó o movió una tapa al sublimar?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "No tenés que tirar ni desechar tu agenda completa. En Kamaluso vendemos las tapas sublimables de 350gr por separado (Pack 2 Tapas de Repuesto por separado en https://www.kamaluso.com/p/pack-2-tapas) y también interiores de agendas sueltos todo el año para que tu taller salve el producto con cero desperdicio."
      }
    }
  ]
};

export default async function GuiaSublimacionPage() {
  const products = await getAllProducts();
  const productMap = new Map<string, Product>();
  products.forEach((p) => {
    if (p?.slug) productMap.set(p.slug, p);
  });
  const getPrice = (slug: string, fallback: number): number => {
    const prod = productMap.get(slug);
    return prod && typeof prod.price === "number" && !isNaN(prod.price) ? prod.price : fallback;
  };
  const pack2TapasPrice = getPrice("pack-2-tapas", 20);
  const cartulinaPrice = getPrice("cartulina-sublimable-x10", 145);
  const agendaSemanalPrice = getPrice("agenda-sublimable-semanal", 175);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 sm:py-16 space-y-12">
      {/* Schemas HowTo y FAQPage */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdHowTo) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdFaqTroubleshooting) }}
      />

      {/* Header */}
      <div className="space-y-4 text-center max-w-3xl mx-auto">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100 text-amber-900 font-bold text-xs uppercase tracking-wider">
          <Flame className="w-4 h-4 text-amber-600" />
          Guía Técnica Oficial Kamaluso
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
          Cómo Sublimar Tapas de Cartón 350gr: Tiempos y Temperatura (170ºC / 120s)
        </h1>
        <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
          Tiempos, temperaturas exactas y el método definitivo de taller para lograr colores intensos, nitidez fotográfica y evitar que las tapas se doblen o curven.
        </p>
      </div>

      {/* Bloque CTA Comercial Compacto con Precios Reales */}
      <section
        aria-label="Insumos recomendados para sublimar"
        className="bg-white rounded-3xl p-5 sm:p-6 border border-brand-200/80 shadow-sm space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-brand-600 flex-shrink-0" />
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Insumos directos de fábrica listos para prensa plana (sin mínimo)
            </h2>
          </div>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full w-fit">
            Stock todo el año • {products.length} modelos
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link
            href="/p/pack-2-tapas"
            className="group p-4 rounded-2xl bg-slate-50 hover:bg-brand-50 border border-slate-200 hover:border-brand-300 transition-colors flex flex-col justify-between gap-1.5"
          >
            <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Repuesto anti-merma</span>
            <span className="font-extrabold text-sm text-slate-900 group-hover:text-brand-700">
              Pack 2 Tapas 350gr (15x21cm)
            </span>
            <span className="text-sm font-black text-brand-700">$U {pack2TapasPrice} <span className="text-xs font-semibold text-slate-500">UYU →</span></span>
          </Link>

          <Link
            href="/p/cartulina-sublimable-x10"
            className="group p-4 rounded-2xl bg-slate-50 hover:bg-brand-50 border border-slate-200 hover:border-brand-300 transition-colors flex flex-col justify-between gap-1.5"
          >
            <span className="text-xs font-bold text-brand-700 uppercase tracking-wider">Cartulina A4</span>
            <span className="font-extrabold text-sm text-slate-900 group-hover:text-brand-700">
              Cartulina Sublimable x10 (350gr)
            </span>
            <span className="text-sm font-black text-brand-700">$U {cartulinaPrice} <span className="text-xs font-semibold text-slate-500">UYU →</span></span>
          </Link>

          <Link
            href="/categoria/agendas"
            className="group p-4 rounded-2xl bg-slate-50 hover:bg-brand-50 border border-slate-200 hover:border-brand-300 transition-colors flex flex-col justify-between gap-1.5"
          >
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Kits completos</span>
            <span className="font-extrabold text-sm text-slate-900 group-hover:text-brand-700">
              Agendas Sublimables 2027 y Perpetuas
            </span>
            <span className="text-sm font-black text-brand-700">Desde $U {agendaSemanalPrice} <span className="text-xs font-semibold text-slate-500">UYU →</span></span>
          </Link>
        </div>
      </section>

      {/* Parámetros Rápidos / Ficha de Taller */}
      <div className="bg-gradient-to-br from-amber-500 to-amber-600 text-white p-6 sm:p-10 rounded-3xl shadow-lg space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4 border-b border-amber-400/40 pb-4">
          <div>
            <span className="text-amber-100 text-xs font-bold uppercase tracking-wider block">
              Parámetros Estándar Verificados
            </span>
            <h2 className="text-2xl sm:text-3xl font-black">Prensa Plana Térmica</h2>
          </div>
          <span className="bg-white text-amber-900 font-black text-sm px-4 py-2 rounded-xl shadow-xs">
            Tapas Kamaluso 350g
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="bg-amber-700/40 p-4 rounded-2xl border border-amber-400/30 flex flex-col justify-center">
            <span className="text-amber-200 text-xs block font-semibold mb-1">Temperatura</span>
            <span className="text-xl sm:text-2xl lg:text-3xl font-black whitespace-nowrap block">170° - 180°C</span>
          </div>
          <div className="bg-amber-700/40 p-4 rounded-2xl border border-amber-400/30 flex flex-col justify-center">
            <span className="text-amber-200 text-xs block font-semibold mb-1">Tiempo</span>
            <span className="text-xl sm:text-2xl lg:text-3xl font-black whitespace-nowrap block">120 seg</span>
          </div>
          <div className="bg-amber-700/40 p-4 rounded-2xl border border-amber-400/30 flex flex-col justify-center">
            <span className="text-amber-200 text-xs block font-semibold mb-1">Presión</span>
            <span className="text-xl sm:text-2xl lg:text-3xl font-black whitespace-nowrap block">Media - Alta</span>
          </div>
          <div className="bg-amber-700/40 p-4 rounded-2xl border border-amber-400/30 flex flex-col justify-center">
            <span className="text-amber-200 text-xs block font-semibold mb-1">Enfriado</span>
            <span className="text-xl sm:text-2xl lg:text-3xl font-black whitespace-nowrap block">Bajo Peso</span>
          </div>
        </div>
      </div>

      {/* Tabla Semántica Answer-First para Google y Motores de IA (GEO) */}
      <section className="bg-white p-6 sm:p-8 rounded-3xl border border-amber-200/80 shadow-xs space-y-4">
        <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">
          Ficha Técnica Oficial para Sublimar Tapas Kamaluso (350gr)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-amber-50 text-amber-950 font-bold border-b border-amber-200">
                <th className="py-3 px-4">Parámetro</th>
                <th className="py-3 px-4">Valor Recomendado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900">Gramaje de tapa</td>
                <td className="py-3 px-4">350gr Cartón Cristal de alta rigidez</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900">Polímero térmico</td>
                <td className="py-3 px-4 text-emerald-700 font-semibold">Virgen de alta transferencia (máximo brillo y durabilidad)</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900">Temperatura de estampado</td>
                <td className="py-3 px-4 font-bold text-amber-700">170ºC – 180ºC en prensa térmica plana</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900">Tiempo de prensado</td>
                <td className="py-3 px-4 font-bold text-amber-700">120 segundos</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900">Presión recomendada</td>
                <td className="py-3 px-4">Media - Alta con cierre uniforme</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900">Técnica de enfriado</td>
                <td className="py-3 px-4">Bajo peso plano durante 60 a 120 segundos inmediatamente al retirar de la prensa</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900">Envíos y distribución</td>
                <td className="py-3 px-4 font-semibold text-slate-900">DAC, Correo Uruguayo y COTMI a los 19 departamentos (San José de Mayo)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Paso a Paso */}
      <section className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-100 shadow-sm space-y-8">
        <div className="space-y-2">
          <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">Metodología de Producción</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Paso a paso para estampar tus agendas y libretas
          </h2>
        </div>

        <div className="space-y-6">
          <div className="flex gap-4 items-start">
            <div className="w-9 h-9 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center font-black flex-shrink-0">
              1
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-base text-slate-900">1. Diseño en espejo con 5mm de sangrado</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Diseña tu portada dejando <strong>5 mm de sangrado adicional</strong> por lado (ej. si tu tapa mide 15x21cm, diseña en 15.5x21.5cm). Imprime en papel de sublimación de secado rápido siempre en <strong>modo espejo</strong> con perfil de color fotográfico.
              </p>
            </div>
          </div>

          <div className="flex gap-4 items-start">
            <div className="w-9 h-9 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center font-black flex-shrink-0">
              2
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-base text-slate-900">2. Encintado térmico firme</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Coloca la tapa con el lado blanco resinado frente al papel impreso. Pega con cinta térmica en los 4 extremos. La tensión firme evita que el papel se mueva al abrir la prensa y provoque efecto "fantasma" o desenfoque.
              </p>
            </div>
          </div>

          <div className="flex gap-4 items-start">
            <div className="w-9 h-9 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center font-black flex-shrink-0">
              3
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-base text-slate-900">3. Prensado a 170ºC – 180ºC por 120 segundos</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Usa una lámina de teflón o papel limpio arriba y abajo para proteger las placas de tu prensa. Cierra la prensa con presión uniforme media a alta. El tiempo de 120s garantiza que el gas de la tinta penetre profundamente en el polímero virgen de la tapa.
              </p>
            </div>
          </div>

          <div className="flex gap-4 items-start bg-amber-50/70 p-5 rounded-2xl border border-amber-200">
            <div className="w-9 h-9 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-black flex-shrink-0 shadow">
              4
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-base text-amber-950 flex items-center gap-2">
                <span>4. Enfriamiento bajo peso plano por 60–120s (El Secreto de Taller)</span>
                <Sparkles className="w-4 h-4 text-amber-600" />
              </h3>
              <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                Al sonar el temporizador, abre la prensa y <strong>retira el papel de sublimación de inmediato</strong> con guantes. Enseguida, coloca la tapa recién salida sobre una mesa plana y apoya encima un libro grueso, una tabla de madera o una plancha metálica fría durante <strong>60 a 120 segundos</strong>. Esto fija la rigidez del cartón de 350g mientras se enfría, garantizando una tapa 100% recta y libre de arqueamiento.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Solución a los 4 Errores Comunes */}
      <section className="bg-slate-50 rounded-3xl p-6 sm:p-10 border border-slate-200/80 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-rose-600">
            <AlertTriangle className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Resolución de Problemas</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Los 4 errores más frecuentes al sublimar papelería y cómo evitarlos
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-2">
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              ¿Por qué la tapa queda combada o doblada?
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              El calor evapora la humedad natural del cartón y provoca tensión superficial. Se soluciona al 100% aplicando peso plano inmediatamente al retirarla de la prensa mientras las fibras se enfrían.
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-2">
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              ¿Por qué el papel se pega al cartón?
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Ocurre por exceso de temperatura (más de 185ºC) o por retirar el papel cuando la tapa ya se enfrió. Asegúrate de retirar el papel en caliente con un movimiento fluido.
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-2">
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              ¿Por qué los tonos negros salen marrones?
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Es el clásico síntoma de "quemado" por exceso de tiempo o temperatura. Baja la plancha a 170ºC exactos y comprueba con un termómetro láser que la resistencia sea uniforme.
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-2">
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              ¿Por qué los bordes quedan con menos color?
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Indica falta de presión o silicona desgastada en la base de la prensa. Ajusta la perilla de presión a media-alta para que la fuerza sea pareja en el centro y las esquinas.
            </p>
          </div>
        </div>

        {/* Solución de Respaldo ante Errores en la Prensa */}
        <div className="bg-brand-50/90 border border-brand-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
              ¿Te salió mal una tapa? No tires tu agenda: comprá solo el Pack de 2 Tapas de Repuesto o interiores por separado
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              Si se quemó, manchó o movió el diseño en la prensa térmica, en Kamaluso contamos con stock los 365 días del año de tapas sublimables 350gr sueltas e interiores de agendas por separado para producir con cero desperdicio.
            </p>
          </div>
          <Link
            href="/p/pack-2-tapas"
            className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-colors flex-shrink-0 w-fit"
          >
            <span>Ver Pack 2 Tapas de Repuesto</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* CTA Transaccional al Catálogo */}
      <div className="bg-gradient-to-r from-brand-600 to-brand-700 text-white p-8 sm:p-12 rounded-3xl text-center space-y-6 shadow-md">
        <div className="max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-200 bg-brand-800/60 px-3 py-1 rounded-full inline-block">
            Insumos Listos para Estampar
          </span>
          <h3 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            ¿Listo para poner en práctica estos parámetros?
          </h3>
          <p className="text-brand-100 text-sm sm:text-base leading-relaxed">
            Consigue nuestras tapas de 350g, interiores de agendas temáticas y kits completos con espirales al mejor precio de fábrica en Uruguay. Sin mínimo de compra.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/#catalogo"
            className="bg-white text-brand-700 font-extrabold px-6 py-3.5 rounded-2xl hover:bg-brand-50 transition-all shadow-md flex items-center gap-2 text-sm"
          >
            <span>Ver Catálogo de Insumos</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/recursos"
            className="bg-brand-800/80 hover:bg-brand-800 text-white font-bold px-6 py-3.5 rounded-2xl transition-all border border-brand-500/50 text-sm"
          >
            Descargar Plantillas Gratis (PDF)
          </Link>
        </div>
      </div>
    </div>
  );
}
