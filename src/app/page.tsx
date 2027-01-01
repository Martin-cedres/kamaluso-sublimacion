import React, { Suspense } from "react";
import Link from "next/link";
import { Metadata } from "next";
import { getAllProducts, CATEGORIES } from "@/lib/products";
import { getFaqSchema, GLOBAL_FAQ_ITEMS } from "@/lib/schema";
import { ProductGrid } from "@/components/products/ProductGrid";
import { HomeSeoSection } from "@/components/home/HomeSeoSection";
import { Flame } from "lucide-react";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Kamaluso | Fábrica de Papelería Sublimable en Uruguay",
  description:
    "Fabricantes en San José con 28 modelos de papelería sublimable y stock todo el año. Kits, interiores sueltos y tapas 350gr sin mínimo. Envíos a Uruguay.",
  alternates: {
    canonical: "https://www.kamaluso.com",
  },
  keywords: [
    "Kamaluso",
    "fábrica de papelería sublimable en Uruguay",
    "mayor catálogo papelería sublimable Uruguay",
    "tapas de cartón cristal 350gr",
    "tapas sublimables de repuesto",
    "interiores impresos",
    "interiores de agendas por separado",
    "agendas 2027 para sublimar",
    "stock papelería sublimable todo el año",
    "venta mayorista papeleria sublimable",
    "insumos sublimacion uruguay",
    "san jose de mayo",
  ],
  openGraph: {
    title: "Kamaluso | Fábrica de Papelería Sublimable en Uruguay",
    description:
      "Fabricantes en San José con 28 modelos de papelería sublimable y stock todo el año. Kits completos, interiores por separado y tapas 350gr sin mínimo.",
    url: "https://www.kamaluso.com",
    siteName: "Kamaluso Sublimación",
    locale: "es_UY",
    type: "website",
    images: [
      {
        url: "https://www.kamaluso.com/agenda_fondo_kamaluso.jpg",
        width: 1200,
        height: 630,
        alt: "Kamaluso Fábrica de Insumos de Papelería Sublimable en Uruguay",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kamaluso | Fábrica de Papelería Sublimable en Uruguay",
    description:
      "Fabricantes en San José con 28 modelos de papelería sublimable y stock todo el año. Kits, interiores y tapas 350gr de repuesto sin mínimo.",
    images: ["https://www.kamaluso.com/agenda_fondo_kamaluso.jpg"],
  },
};

const jsonLdWebSite = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Kamaluso",
  "url": "https://www.kamaluso.com",
  "inLanguage": "es-UY",
  "publisher": {
    "@id": "https://www.kamaluso.com/#organization",
  },
  "potentialAction": {
    "@type": "SearchAction",
    "target": "https://www.kamaluso.com/?q={search_term_string}",
    "query-input": "required name=search_term_string",
  },
};

export default async function HomePage() {
  const products = await getAllProducts();
  const visibleHomeFaqs = GLOBAL_FAQ_ITEMS.slice(0, 4);

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdWebSite) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(getFaqSchema(visibleHomeFaqs)) }}
      />

      {/* Hero Section B2B (Server-rendered para LCP instantáneo en Google PageSpeed) */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50/70 via-white to-slate-50 pt-12 pb-6 sm:pt-16 sm:pb-8 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 text-center space-y-6 relative z-10">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-100 text-brand-700 font-bold text-xs uppercase tracking-wider">
            <Flame className="w-4 h-4 text-brand-600" />
            Fabricantes Directos en San José
          </span>

          <h1 className="text-4xl sm:text-6xl font-black text-slate-900 tracking-tight leading-tight max-w-4xl mx-auto">
            Fábrica de Insumos de Papelería <span className="text-brand-600">Sublimable</span> en Uruguay
          </h1>

          <p className="text-base sm:text-lg text-slate-700 max-w-2xl mx-auto font-normal leading-relaxed">
            Kits listos para armar, interiores de agendas y tapas 350gr de repuesto por separado. Stock todo el año ({products.length} modelos) sin mínimo de compra y envíos a los 19 departamentos.
          </p>

          <nav
            aria-label="Accesos rápidos de catálogo"
            className="flex flex-wrap items-center justify-center gap-2 pt-2"
          >
            <Link
              href="/categoria/agendas"
              className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:border-brand-300 hover:text-brand-700 transition-colors shadow-sm"
            >
              Agendas 2027
            </Link>
            <Link
              href="/categoria/libretas"
              className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:border-brand-300 hover:text-brand-700 transition-colors shadow-sm"
            >
              Libretas y Cuadernos
            </Link>
            <Link
              href="/p/pack-2-tapas"
              className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 transition-colors shadow-sm"
            >
              Tapas de Repuesto
            </Link>
            <Link
              href="/mayoristas"
              className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 transition-colors shadow-sm"
            >
              Portal Mayoristas
            </Link>
            <Link
              href="/guias"
              className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:border-brand-300 hover:text-brand-700 transition-colors shadow-sm"
            >
              Guías de Sublimación
            </Link>
          </nav>
        </div>
      </section>

      <Suspense fallback={<div className="min-h-[400px] bg-slate-50/50" />}>
        <ProductGrid initialProducts={products} />
      </Suspense>

      <HomeSeoSection />
    </div>
  );
}
