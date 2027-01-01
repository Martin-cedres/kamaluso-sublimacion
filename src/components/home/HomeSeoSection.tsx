import React from "react";
import Link from "next/link";
import {
  Layers,
  Award,
  Flame,
  Truck,
  HelpCircle,
  ChevronRight,
  ArrowRight,
  Clock,
} from "lucide-react";
import { GLOBAL_FAQ_ITEMS } from "@/lib/schema";

export function HomeSeoSection() {
  // Tomamos las 4 dudas más críticas para compra B2B en paridad con el Schema global
  const topFaqs = GLOBAL_FAQ_ITEMS.slice(0, 4);

  return (
    <section className="py-10 max-w-7xl mx-auto px-4 text-slate-800 space-y-8">
      {/* 1. Autoridad B2B & Pilares de Fabricante */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-100 shadow-sm space-y-6">
        <div className="max-w-3xl space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-600 bg-brand-50 px-3 py-1 rounded-full border border-brand-100 inline-block">
            Líderes en Papelería Sublimable en Uruguay
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Fabricantes directos de insumos para sublimación y talleres
          </h2>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            En <strong>Kamaluso</strong> somos fabricantes directos con <strong>el mayor catálogo de papelería sublimable en Uruguay (28 modelos especializados)</strong> y stock continuo todo el año. Abastecemos a emprendedores y talleres con kits completos listos para estampar y armar, interiores de agendas por separado y tapas de 350g con polímero virgen (incluyendo repuestos sueltos para cero desperdicio).
          </p>
        </div>

        {/* 3 Pilares compactos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center font-bold">
              <Layers className="w-5 h-5 text-brand-600" />
            </div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900">Kits Completos o Interiores por Separado</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Posibilidad de llevar el kit listo para armar (tapas + hojas + espiral) o solo interiores de agendas y tapas por separado según la necesidad de tu taller.
            </p>
          </div>

          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <Award className="w-5 h-5 text-emerald-600" />
            </div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900">Tapas 350gr + Repuestos por Separado</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Polímero virgen de alta transferencia térmica y venta de tapas sublimables sueltas de repuesto para que si te equivocás al estampar nunca tengas que desechar la agenda completa.
            </p>
          </div>

          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <Flame className="w-5 h-5 text-purple-600" />
            </div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900">El Mayor Catálogo y Stock Todo el Año</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              28 formatos y modelos especializados en papelería sublimable con stock continuo los 365 días del año y venta por mayor y menor sin mínimo de compra.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Tablas HTML SSR Citables (Comparativa & Ficha Técnica) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-4">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-600">
              Comparativa Objetiva
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Kamaluso vs. Mayoristas Generalistas
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-900">
                  <th className="py-2.5 pr-3 font-bold">Criterio</th>
                  <th className="py-2.5 px-3 font-bold text-brand-700 bg-brand-50/50 rounded-tl-xl">
                    Kamaluso (Fábrica en San José)
                  </th>
                  <th className="py-2.5 pl-3 font-bold text-slate-600">
                    Mayoristas Generalistas / Importadores
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">Especialización y Catálogo</td>
                  <td className="py-2.5 px-3 bg-brand-50/30 font-medium">
                    100% papelería sublimable (28 modelos especializados)
                  </td>
                  <td className="py-2.5 pl-3 text-slate-600">
                    Multi-rubro con surtido acotado
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">Stock Anual</td>
                  <td className="py-2.5 px-3 bg-brand-50/30 font-medium">
                    Permanente los 365 días del año
                  </td>
                  <td className="py-2.5 pl-3 text-slate-600">
                    Quiebres estacionales y demoras de importación
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">Modalidad de Compra</td>
                  <td className="py-2.5 px-3 bg-brand-50/30 font-medium">
                    Venta modular: kits, interiores sueltos o tapas
                  </td>
                  <td className="py-2.5 pl-3 text-slate-600">
                    Habitualmente solo kits cerrados
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">Respaldo Anti-Merma</td>
                  <td className="py-2.5 px-3 bg-brand-50/30 font-medium">
                    <Link
                      href="/p/pack-2-tapas"
                      className="text-brand-700 underline decoration-brand-300 hover:text-brand-800"
                    >
                      Pack 2 Tapas de Repuesto por separado
                    </Link>
                  </td>
                  <td className="py-2.5 pl-3 text-slate-600">
                    Pérdida del kit completo ante error de prensa
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">Mínimo de Compra</td>
                  <td className="py-2.5 px-3 bg-brand-50/30 font-medium">
                    Sin mínimo (desde 1 unidad hasta packs mayoristas)
                  </td>
                  <td className="py-2.5 pl-3 text-slate-600">
                    Mínimos de facturación o bultos cerrados
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-4">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-700">
              Ficha Técnica de Sublimación
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Parámetros de Taller Verificados
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-900">
                  <th className="py-2.5 pr-3 font-bold">Parámetro</th>
                  <th className="py-2.5 pl-3 font-bold text-slate-900">
                    Especificación Verificada Kamaluso
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">Material de Tapa</td>
                  <td className="py-2.5 pl-3">Cartón Cristal 350gr con polímero virgen</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">Temperatura</td>
                  <td className="py-2.5 pl-3">170 ºC – 180 ºC (prensa térmica plana)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">Tiempo de Prensado</td>
                  <td className="py-2.5 pl-3">120 segundos constantes</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">Presión</td>
                  <td className="py-2.5 pl-3">Media a Alta uniforme</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">Enfriado</td>
                  <td className="py-2.5 pl-3">Bajo peso plano frío (60–120 segundos)</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">Formatos Disponibles</td>
                  <td className="py-2.5 pl-3">15x21 cm (A5), 17x22 cm, 21x30 cm (A4), 10x15 cm</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 3. Banner Logístico y Cobertura Nacional */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-400 bg-brand-950/80 px-2.5 py-0.5 rounded-full border border-brand-800">
              Logística Nacional
            </span>
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-400" /> Despachos en 48 horas hábiles
            </span>
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-white">
            Envíos diarios a Montevideo y todo el interior
          </h3>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Desde nuestro taller en <strong>San José de Mayo</strong> realizamos envíos a todo Uruguay mediante <strong>Correo Uruguayo ($U 250 tarifa única domicilio o agencia · gratis desde $U 4.000), DAC (Grupo Agencia) y Agencia COTMI</strong> con embalaje reforzado anti-golpes.
          </p>
        </div>

        <Link
          href="/contacto"
          className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-bold px-5 py-3 rounded-2xl text-xs sm:text-sm transition-all shadow-sm flex-shrink-0"
        >
          Consultar envíos <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {/* 3. Recursos de Taller & Preguntas Frecuentes (Dúo Equilibrado) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Acceso a Guía Técnica de Estampado */}
        <div className="bg-gradient-to-br from-amber-500/10 via-amber-50/50 to-white p-6 sm:p-8 rounded-3xl border border-amber-200/80 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-amber-800 bg-amber-100 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              <Flame className="w-3.5 h-3.5 text-amber-600" /> Parámetros de Taller
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
              ¿Cómo estampar las tapas sublimables de 350gr?
            </h3>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              Prensa térmica plana a <strong>170ºC – 180ºC durante 120 segundos</strong> a presión media/alta y enfriado inmediato bajo peso plano para un acabado perfecto sin curvaturas.
            </p>
          </div>
          <Link
            href="/guia-sublimacion-papeleria"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-900 bg-amber-200/80 hover:bg-amber-300/80 px-4 py-2.5 rounded-xl transition-colors w-fit"
          >
            Ver Guía Completa de Sublimación <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Dudas Habituales Compactas */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-slate-700 bg-slate-100 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              <HelpCircle className="w-3.5 h-3.5 text-brand-600" /> Dudas Habituales
            </div>
            <div className="space-y-2">
              {topFaqs.map((faq, idx) => (
                <details
                  key={idx}
                  className="group rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-xs sm:text-sm transition-colors open:bg-white open:border-slate-200"
                >
                  <summary className="font-bold text-slate-900 cursor-pointer list-none flex items-center justify-between gap-2">
                    <span>{faq.question}</span>
                    <span className="text-slate-400 group-open:rotate-90 transition-transform font-mono text-xs">
                      ›
                    </span>
                  </summary>
                  <p className="pt-2 text-slate-600 text-xs leading-relaxed border-t border-slate-100 mt-2">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
          <div className="pt-2">
            <Link
              href="/faq"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-brand-600 hover:text-brand-700 transition-colors"
            >
              Ver todas las preguntas en el FAQ <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
