"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ShippingConfig } from "@/types";
import { DEFAULT_SHIPPING_CONFIG } from "@/lib/shipping-config";
import {
  Mail,
  Send,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Users,
  Sparkles,
  FlaskConical,
  History,
  UserX,
} from "lucide-react";

interface CampaignRecord {
  id: string;
  sentAt: string;
  subject: string;
  title: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  includeShippingPromo: boolean;
}

interface NewsletterOverview {
  resendConfigured: boolean;
  fromAddress: string;
  totalSubscribers: number;
  unsubscribedCount: number;
  campaigns: CampaignRecord[];
}

interface NewsletterPanelProps {
  shippingConfig?: ShippingConfig;
  onSavedToast?: (msg: string) => void;
}

export default function NewsletterPanel({
  shippingConfig = DEFAULT_SHIPPING_CONFIG,
  onSavedToast,
}: NewsletterPanelProps) {
  const [overview, setOverview] = useState<NewsletterOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [preheader, setPreheader] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [ctaText, setCtaText] = useState("Ver catálogo Kamaluso");
  const [ctaUrl, setCtaUrl] = useState("https://www.kamaluso.com/#catalogo");
  const [includeShippingPromo, setIncludeShippingPromo] = useState(true);

  const [testEmail, setTestEmail] = useState("kamalusosanjose@gmail.com");
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [isSendingCampaign, setIsSendingCampaign] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/newsletter", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as NewsletterOverview;
        setOverview(data);
      }
    } catch {
      setFeedback({
        type: "error",
        text: "No se pudo cargar la lista de destinatarios.",
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const applyTemplate = (kind: "shipping" | "backtoschool" | "promo") => {
    const flat = shippingConfig.correoFlatPrice.toLocaleString("es-UY");
    const threshold = shippingConfig.correoFreeShippingThreshold.toLocaleString("es-UY");
    setConfirmSend(false);
    setFeedback(null);

    if (kind === "shipping") {
      setSubject(`Nuevo envío único $${flat} y ENVÍO GRATIS desde $${threshold} 🚚`);
      setPreheader(`Aplica a domicilio y retiro en agencia por Correo Uruguayo.`);
      setTitle(`¡Ahora tenés ENVÍO GRATIS por Correo Uruguayo!`);
      setBody(
        `Queremos contarte una muy buena noticia para tus próximos pedidos en Kamaluso.\n\nActualizamos la tarifa de Correo Uruguayo a $${flat} precio único a todo el país, válido tanto para envío a domicilio como para retiro en sucursal.\n\nY si tu compra llega a $${threshold} o más, el envío por Correo Uruguayo te sale ¡TOTALMENTE GRATIS! Se calcula automáticamente en tu carrito y checkout.`
      );
      setCtaText("Aprovechar envío gratis");
      setCtaUrl("https://www.kamaluso.com/#catalogo");
      setIncludeShippingPromo(true);
      return;
    }

    if (kind === "backtoschool") {
      setSubject("Stock activo todo el año: Kits, Libretas y Agendas Docentes 📚");
      setPreheader("Reponé tu taller rápido desde San José de Mayo.");
      setTitle("Stock permanente para tu taller de sublimación");
      setBody(
        `En Kamaluso seguimos con stock activo de libretas 15x21, agendas docentes, planners perpetuos, cartulina sublimable y kits x10 listos para estampar.\n\nRecordá que podés hacer tu pedido directo en la web sin mínimo de compra y ver tu envío calculado al instante.`
      );
      setCtaText("Explorar catálogo");
      setCtaUrl("https://www.kamaluso.com/#catalogo");
      setIncludeShippingPromo(true);
      return;
    }

    setSubject("Novedades en Kamaluso Sublimación ✨");
    setPreheader("Enterate de los últimos ingresos y promociones.");
    setTitle("Novedades para vos");
    setBody(
      `Escribí acá tu anuncio, nuevo producto o promoción especial para tus clientes registrados.\n\nPodés mandar una prueba a tu propio correo antes de enviarlo a toda la lista.`
    );
    setCtaText("Visitar la tienda");
    setCtaUrl("https://www.kamaluso.com");
    setIncludeShippingPromo(true);
  };

  useEffect(() => {
    if (!subject && !title && !body) {
      applyTemplate("shipping");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shippingConfig.correoFlatPrice, shippingConfig.correoFreeShippingThreshold]);

  const handleSendTest = async () => {
    setIsSendingTest(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "test",
          testEmail,
          subject,
          preheader,
          title,
          body,
          ctaText,
          ctaUrl,
          includeShippingPromo,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Error al enviar correo de prueba.");
      }
      const msg = `Prueba enviada a ${data.testEmail}.`;
      setFeedback({ type: "ok", text: msg });
      onSavedToast?.(msg);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "No se pudo enviar la prueba.",
      });
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleSendCampaign = async () => {
    setIsSendingCampaign(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "send",
          subject,
          preheader,
          title,
          body,
          ctaText,
          ctaUrl,
          includeShippingPromo,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Error al enviar la campaña.");
      }
      const msg = `Campaña enviada: ${data.sentCount} entregados${
        data.failedCount > 0 ? `, ${data.failedCount} fallidos` : ""
      }.`;
      setFeedback({ type: "ok", text: msg });
      onSavedToast?.(msg);
      setConfirmSend(false);
      if (Array.isArray(data.campaigns)) {
        setOverview((prev) =>
          prev ? { ...prev, campaigns: data.campaigns } : prev
        );
      } else {
        loadOverview();
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : "No se pudo enviar la campaña.",
      });
    } finally {
      setIsSendingCampaign(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 flex items-center justify-center gap-3 text-slate-500 text-sm font-semibold">
        <Loader2 className="w-5 h-5 animate-spin text-pink-600" />
        <span>Cargando módulo de correos (Resend)...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Estado Resend + KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-sky-100 text-sky-700">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-500">
              Suscriptores activos
            </div>
            <div className="text-2xl font-black text-slate-900">
              {overview?.totalSubscribers ?? 0}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-slate-100 text-slate-600">
            <UserX className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-500">
              Dados de baja
            </div>
            <div className="text-2xl font-black text-slate-900">
              {overview?.unsubscribedCount ?? 0}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-pink-100 text-pink-700">
            <History className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-500">
              Campañas enviadas
            </div>
            <div className="text-2xl font-black text-slate-900">
              {overview?.campaigns?.length ?? 0}
            </div>
          </div>
        </div>
      </div>

      {/* Aviso de configuración Resend */}
      {overview && !overview.resendConfigured ? (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-1.5">
          <div className="font-black flex items-center gap-2 text-amber-900 text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>Falta configurar Resend en las variables de entorno</span>
          </div>
          <p className="leading-relaxed">
            Para habilitar los envíos desde este panel, agregá en <strong>Vercel → Settings → Environment Variables</strong> (y en <code className="bg-amber-100 px-1 rounded">.env.local</code> si probás local):
          </p>
          <ul className="list-disc pl-5 space-y-0.5 font-mono text-[11px]">
            <li>RESEND_API_KEY=re_xxxxxxxxx</li>
            <li>RESEND_FROM=Kamaluso &lt;novedades@tudominioverificado.com&gt; (opcional)</li>
          </ul>
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>Resend conectado y listo para enviar campañas.</span>
          </div>
          <span className="font-mono text-[11px] text-emerald-800">
            Remitente: {overview?.fromAddress}
          </span>
        </div>
      )}

      {/* Editor de campaña */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Mail className="w-5 h-5 text-pink-600" />
              <span>Enviar Novedades / Promos por Resend</span>
            </h2>
            <p className="text-xs text-slate-500">
              Se envía solo a clientes con email válido que no se hayan dado de baja. Cada correo incluye link automático de desuscripción.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applyTemplate("shipping")}
              className="px-2.5 py-1.5 text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition"
            >
              Plantilla: Envío Gratis
            </button>
            <button
              type="button"
              onClick={() => applyTemplate("backtoschool")}
              className="px-2.5 py-1.5 text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200 hover:bg-sky-100 rounded-lg transition"
            >
              Plantilla: Stock / Clases
            </button>
            <button
              type="button"
              onClick={() => applyTemplate("promo")}
              className="px-2.5 py-1.5 text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 rounded-lg transition"
            >
              Plantilla: Libre
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
              feedback.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {feedback.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-extrabold text-slate-700 mb-1">
              Asunto del correo <span className="text-pink-600">*</span>
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Ej. Nuevo envío gratis por Correo Uruguayo"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1">
              Título principal (dentro del email) <span className="text-pink-600">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-pink-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1">
              Preheader (texto corto de vista previa)
            </label>
            <input
              type="text"
              value={preheader}
              onChange={(e) => setPreheader(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-900 focus:ring-2 focus:ring-pink-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-extrabold text-slate-700 mb-1">
              Mensaje <span className="text-pink-600">*</span>
            </label>
            <textarea
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-900 focus:ring-2 focus:ring-pink-500 focus:outline-none leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1">
              Texto del botón (CTA)
            </label>
            <input
              type="text"
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-pink-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1">
              Enlace del botón
            </label>
            <input
              type="url"
              value={ctaUrl}
              onChange={(e) => setCtaUrl(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:ring-2 focus:ring-pink-500 focus:outline-none"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 cursor-pointer text-xs font-bold text-emerald-950">
          <input
            type="checkbox"
            checked={includeShippingPromo}
            onChange={(e) => setIncludeShippingPromo(e.target.checked)}
            className="w-4 h-4 accent-emerald-600"
          />
          <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>
            Incluir bloque destacado de Correo Uruguayo (${shippingConfig.correoFlatPrice.toLocaleString("es-UY")}
            {shippingConfig.correoFreeShippingEnabled
              ? ` · Gratis desde $${shippingConfig.correoFreeShippingThreshold.toLocaleString("es-UY")}`
              : ""}
            )
          </span>
        </label>

        {/* Envío de prueba y envío masivo */}
        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="tu@correo.com"
              className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSendTest}
              disabled={isSendingTest || !overview?.resendConfigured}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 transition disabled:opacity-40 whitespace-nowrap"
            >
              {isSendingTest ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FlaskConical className="w-3.5 h-3.5" />
              )}
              <span>Enviar prueba</span>
            </button>
          </div>

          <div className="flex items-center justify-end gap-2">
            {confirmSend ? (
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <span className="text-xs font-bold text-slate-700">
                  ¿Confirmar envío a {overview?.totalSubscribers ?? 0} clientes?
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmSend(false)}
                  className="px-3 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSendCampaign}
                  disabled={isSendingCampaign}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-md flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSendingCampaign ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Sí, enviar ahora</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmSend(true)}
                disabled={
                  !overview?.resendConfigured ||
                  (overview?.totalSubscribers ?? 0) === 0 ||
                  isSendingCampaign
                }
                className="w-full sm:w-auto px-6 py-2.5 bg-pink-600 hover:bg-pink-700 text-white text-xs sm:text-sm font-black rounded-xl shadow-md shadow-pink-600/20 flex items-center justify-center gap-2 transition disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
                <span>
                  Enviar campaña a {overview?.totalSubscribers ?? 0} clientes
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Historial de campañas */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
          <History className="w-4 h-4 text-slate-600" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
            Historial de campañas enviadas
          </h3>
        </div>
        {!overview?.campaigns || overview.campaigns.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            Todavía no se enviaron campañas masivas.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-[11px] uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Fecha</th>
                  <th className="px-4 py-2.5">Asunto</th>
                  <th className="px-4 py-2.5 text-right">Entregados</th>
                  <th className="px-4 py-2.5 text-right">Fallidos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overview.campaigns.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">
                      {new Date(c.sentAt).toLocaleString("es-UY")}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-slate-800">
                      {c.subject}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-700">
                      {c.sentCount}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-rose-600">
                      {c.failedCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
