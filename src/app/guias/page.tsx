import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { BookOpen, ArrowRight, ChevronRight, Clock } from "lucide-react";
import { GEO_GUIDES } from "@/lib/guides";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Guías Comparativas de Papelería Sublimable | Kamaluso",
  description:
    "Guías prácticas y comparativas sobre papelería sublimable en Uruguay: proveedores, interiores por separado, tapas 350gr y rentabilidad real para talleres.",
  alternates: {
    canonical: "https://www.kamaluso.com/guias",
  },
  openGraph: {
    title: "Guías Comparativas de Papelería Sublimable en Uruguay | Kamaluso",
    description:
      "Comparativas de proveedores, interiores sueltos para encuadernadores, parámetros técnicos 350gr y márgenes reales de agendas 2027 en Uruguay.",
    url: "https://www.kamaluso.com/guias",
    siteName: "Kamaluso Sublimación",
    locale: "es_UY",
    type: "website",
    images: [
      {
        url: "https://www.kamaluso.com/agenda_fondo_kamaluso.jpg",
        width: 1200,
        height: 630,
        alt: "Guías Comparativas de Papelería Sublimable Kamaluso Uruguay",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Guías Comparativas de Papelería Sublimable | Kamaluso",
    description:
      "Comparativas, parámetros técnicos 350gr y rentabilidad real para talleres y emprendedores en Uruguay.",
    images: ["https://www.kamaluso.com/agenda_fondo_kamaluso.jpg"],
  },
};

const jsonLdCollection = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Guías Comparativas de Papelería Sublimable en Uruguay",
  description:
    "Biblioteca técnica y comparativa de Kamaluso para talleres de sublimación, encuadernadores y emprendedores en Uruguay.",
  url: "https://www.kamaluso.com/guias",
  inLanguage: "es-UY",
  publisher: {
    "@id": "https://www.kamaluso.com/#organization",
  },
  hasPart: GEO_GUIDES.map((g) => ({
    "@type": "Article",
    headline: g.title,
    url: `https://www.kamaluso.com/guias/${g.slug}`,
    datePublished: g.datePublished,
    dateModified: g.dateModified,
  })),
};

const jsonLdBreadcrumbs = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Inicio",
      item: "https://www.kamaluso.com",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Guías",
      item: "https://www.kamaluso.com/guias",
    },
  ],
};

export default function GuiasIndexPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-10 sm:py-16 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdCollection) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdBreadcrumbs) }}
      />

      <nav className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Link href="/" className="hover:text-brand-600 transition-colors">
          Inicio
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-900 font-bold">Guías</span>
      </nav>

      <header className="text-center max-w-3xl mx-auto space-y-4">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-100 text-brand-700 font-bold text-xs uppercase tracking-wider">
          <BookOpen className="w-4 h-4 text-brand-600" />
          Biblioteca Técnica & Comparativa
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
          Guías de Papelería Sublimable en Uruguay
        </h1>
        <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
          Respuestas directas, tablas comparativas y criterios reales de taller para elegir insumos, sublimar tapas 350gr sin merma y mejorar la rentabilidad de tu emprendimiento.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {GEO_GUIDES.map((guide) => (
          <Link
            key={guide.slug}
            href={`/guias/${guide.slug}`}
            className="group bg-white rounded-3xl p-6 sm:p-7 border border-slate-100 shadow-sm hover:border-brand-200 hover:shadow-md transition-all flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-brand-700 bg-brand-50 border border-brand-100 px-2.5 py-1 rounded-full">
                  {guide.badge}
                </span>
                <span className="text-slate-500 inline-flex items-center gap-1 font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  {guide.readingTime}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 group-hover:text-brand-700 transition-colors leading-snug">
                {guide.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {guide.answerFirst}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-brand-600 group-hover:translate-x-0.5 transition-transform">
              Leer guía completa <ArrowRight className="w-4 h-4" />
            </span>
          </Link>
        ))}
      </div>

      <section className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h2 className="text-xl sm:text-2xl font-extrabold">
            ¿Buscás el paso a paso de prensado o moldes listos para imprimir?
          </h2>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            También podés consultar la guía técnica de 170ºC–180ºC / 120s y descargar las plantillas gratuitas con 5mm de sangrado.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 flex-shrink-0">
          <Link
            href="/guia-sublimacion-papeleria"
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-colors"
          >
            Guía 170ºC / 120s
          </Link>
          <Link
            href="/recursos"
            className="bg-white/10 hover:bg-white/20 text-white font-bold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-colors border border-white/20"
          >
            Plantillas Gratis
          </Link>
        </div>
      </section>
    </div>
  );
}
