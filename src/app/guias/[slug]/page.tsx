import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ChevronRight,
  Clock,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import { GEO_GUIDES, getGuideBySlug } from "@/lib/guides";

export const revalidate = 86400;

export async function generateStaticParams() {
  return GEO_GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) return {};

  const url = `https://www.kamaluso.com/guias/${guide.slug}`;

  return {
    title: guide.metaTitle,
    description: guide.description,
    keywords: guide.keywords,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: guide.title,
      description: guide.description,
      url,
      siteName: "Kamaluso Sublimación",
      locale: "es_UY",
      type: "article",
      publishedTime: guide.datePublished,
      modifiedTime: guide.dateModified,
      images: [
        {
          url: "https://www.kamaluso.com/agenda_fondo_kamaluso.jpg",
          width: 1200,
          height: 630,
          alt: guide.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: guide.metaTitle,
      description: guide.description,
      images: ["https://www.kamaluso.com/agenda_fondo_kamaluso.jpg"],
    },
  };
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) {
    notFound();
  }

  const url = `https://www.kamaluso.com/guias/${guide.slug}`;

  const jsonLdArticle = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    image: ["https://www.kamaluso.com/agenda_fondo_kamaluso.jpg"],
    datePublished: guide.datePublished,
    dateModified: guide.dateModified,
    inLanguage: "es-UY",
    author: {
      "@id": "https://www.kamaluso.com/#organization",
    },
    publisher: {
      "@id": "https://www.kamaluso.com/#organization",
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
  };

  const jsonLdFaq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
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
      {
        "@type": "ListItem",
        position: 3,
        name: guide.badge,
        item: url,
      },
    ],
  };

  return (
    <article className="max-w-5xl mx-auto px-4 py-10 sm:py-14 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdArticle) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdFaq) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdBreadcrumbs) }}
      />

      <nav className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
        <Link href="/" className="hover:text-brand-600 transition-colors">
          Inicio
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link href="/guias" className="hover:text-brand-600 transition-colors">
          Guías
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-900 font-bold truncate max-w-xs sm:max-w-none">
          {guide.badge}
        </span>
      </nav>

      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-100 text-brand-700 font-bold uppercase tracking-wider">
            <BookOpen className="w-3.5 h-3.5" />
            {guide.badge}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
            <Clock className="w-3.5 h-3.5" />
            Lectura: {guide.readingTime}
          </span>
          <span className="text-slate-500 font-medium">
            Actualizado: {guide.dateModified}
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
          {guide.title}
        </h1>

        <p className="bg-brand-50/80 border-l-4 border-brand-600 rounded-r-2xl p-5 text-sm sm:text-base text-slate-800 leading-relaxed font-medium">
          {guide.answerFirst}
        </p>
      </header>

      <div className="space-y-8">
        {guide.sections.map((section, idx) => (
          <section
            key={idx}
            className="bg-white rounded-3xl p-6 sm:p-9 border border-slate-100 shadow-sm space-y-5"
          >
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {section.heading}
            </h2>
            <p className="text-sm sm:text-base text-slate-800 font-semibold leading-relaxed">
              {section.directAnswer}
            </p>
            {section.body.map((paragraph, pIdx) => (
              <p
                key={pIdx}
                className="text-sm sm:text-base text-slate-600 leading-relaxed"
              >
                {paragraph}
              </p>
            ))}

            {section.table && (
              <div className="pt-2 space-y-2">
                {section.table.caption && (
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {section.table.caption}
                  </p>
                )}
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-900">
                        {section.table.headers.map((header, hIdx) => (
                          <th key={hIdx} className="py-3 px-4 font-bold">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {section.table.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50/60">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`py-3 px-4 ${
                                cIdx === 0
                                  ? "font-semibold text-slate-900"
                                  : "text-slate-700"
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        ))}
      </div>

      <section className="bg-emerald-50/70 rounded-3xl p-6 sm:p-9 border border-emerald-200/80 space-y-4">
        <div className="flex items-center gap-2 text-emerald-900">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <h2 className="text-xl sm:text-2xl font-extrabold">
            {guide.checklistTitle}
          </h2>
        </div>
        <ul className="space-y-3 text-sm text-slate-700">
          {guide.checklist.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="mt-1.5 w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
              <span>
                <strong className="text-slate-900">{item.title}</strong>{" "}
                {item.detail}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white rounded-3xl p-6 sm:p-9 border border-slate-100 shadow-sm space-y-5">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-brand-600" />
          <h2 className="text-2xl font-extrabold text-slate-900">
            Preguntas frecuentes
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {guide.faqs.map((faq, idx) => (
            <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                {faq.question}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900">
          Enlaces recomendados
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {guide.relatedLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="group bg-slate-50 hover:bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-brand-200 transition-all flex items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <span className="font-bold text-sm text-slate-900 group-hover:text-brand-700 block">
                  {link.label}
                </span>
                <span className="text-xs text-slate-600 block">
                  {link.description}
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-brand-600 flex-shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-gradient-to-r from-brand-600 to-brand-700 text-white rounded-3xl p-7 sm:p-10 text-center space-y-4 shadow-md">
        <h2 className="text-2xl sm:text-3xl font-black">
          ¿Querés ver los insumos y precios actualizados?
        </h2>
        <p className="text-brand-100 text-sm sm:text-base max-w-2xl mx-auto">
          Stock permanente todo el año en San José de Mayo, venta sin mínimo y envíos diarios a los 19 departamentos por DAC, Correo Uruguayo y COTMI.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/#catalogo"
            className="bg-white text-brand-700 font-extrabold px-5 py-3 rounded-2xl hover:bg-brand-50 transition-colors text-sm inline-flex items-center gap-2"
          >
            Ver catálogo completo <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="https://wa.me/59898615074"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-5 py-3 rounded-2xl transition-colors text-sm"
          >
            Consultar por WhatsApp
          </a>
        </div>
      </section>
    </article>
  );
}
