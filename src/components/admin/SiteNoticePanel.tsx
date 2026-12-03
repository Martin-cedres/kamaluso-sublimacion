"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { SiteNoticeConfig } from "@/types";
import { DEFAULT_SITE_NOTICE } from "@/lib/site-notice";
import { DemandPopupModal } from "@/components/notice/DemandPopupModal";
import { DemandTopBar } from "@/components/notice/DemandTopBar";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Database,
  Eye,
  Info,
  Loader2,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";

export interface SiteNoticePanelProps {
  onSavedToast?: (msg: string) => void;
  onStatusChange?: (enabled: boolean) => void;
}

type NoticeStorageMode = "blob" | "local";

interface SiteNoticeApiPayload extends Partial<SiteNoticeConfig> {
  notice?: Partial<SiteNoticeConfig>;
  storage?: string;
  error?: string;
}

const COOLDOWN_OPTIONS: ReadonlyArray<{ value: number; label: string }> = [
  { value: 0, label: "Cada vez que ingresa a la página (Por defecto)" },
  { value: 12, label: "Cada 12 horas" },
  { value: 24, label: "Cada 24 horas" },
  { value: 48, label: "Cada 48 horas" },
  { value: 168, label: "Cada 7 días" },
];

function normalizeNoticeConfig(raw: Partial<SiteNoticeConfig> | undefined): SiteNoticeConfig {
  const source = raw ?? {};
  return {
    enabled: typeof source.enabled === "boolean" ? source.enabled : DEFAULT_SITE_NOTICE.enabled,
    showPopup:
      typeof source.showPopup === "boolean" ? source.showPopup : DEFAULT_SITE_NOTICE.showPopup,
    showTopBar:
      typeof source.showTopBar === "boolean" ? source.showTopBar : DEFAULT_SITE_NOTICE.showTopBar,
    badgeText:
      typeof source.badgeText === "string" ? source.badgeText : DEFAULT_SITE_NOTICE.badgeText,
    title: typeof source.title === "string" ? source.title : DEFAULT_SITE_NOTICE.title,
    message: typeof source.message === "string" ? source.message : DEFAULT_SITE_NOTICE.message,
    highlightNote:
      typeof source.highlightNote === "string"
        ? source.highlightNote
        : DEFAULT_SITE_NOTICE.highlightNote,
    primaryCtaText:
      typeof source.primaryCtaText === "string"
        ? source.primaryCtaText
        : DEFAULT_SITE_NOTICE.primaryCtaText,
    whatsappCtaText:
      typeof source.whatsappCtaText === "string"
        ? source.whatsappCtaText
        : DEFAULT_SITE_NOTICE.whatsappCtaText,
    whatsappPrefillMessage:
      typeof source.whatsappPrefillMessage === "string"
        ? source.whatsappPrefillMessage
        : DEFAULT_SITE_NOTICE.whatsappPrefillMessage,
    topBarText:
      typeof source.topBarText === "string" ? source.topBarText : DEFAULT_SITE_NOTICE.topBarText,
    cooldownHours:
      typeof source.cooldownHours === "number" && Number.isFinite(source.cooldownHours)
        ? source.cooldownHours
        : DEFAULT_SITE_NOTICE.cooldownHours,
    updatedAt:
      typeof source.updatedAt === "string" ? source.updatedAt : DEFAULT_SITE_NOTICE.updatedAt,
    version:
      typeof source.version === "number" && Number.isFinite(source.version)
        ? source.version
        : DEFAULT_SITE_NOTICE.version,
  };
}

function parseApiPayload(
  payload: SiteNoticeApiPayload | null,
  headerStorage: string | null
): { config: SiteNoticeConfig; storage: NoticeStorageMode | null } {
  const rawNotice = payload?.notice ?? payload ?? undefined;
  const config = normalizeNoticeConfig(rawNotice);
  const rawStorage = payload?.storage ?? headerStorage;
  const storage: NoticeStorageMode | null =
    rawStorage === "blob" || rawStorage === "local" ? rawStorage : null;
  return { config, storage };
}

function formatUpdatedAt(isoDate: string): string {
  if (!isoDate) return "Sin registro";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("es-UY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

export function SiteNoticePanel({ onSavedToast, onStatusChange }: SiteNoticePanelProps) {
  const [draft, setDraft] = useState<SiteNoticeConfig>(DEFAULT_SITE_NOTICE);
  const [resetDismissals, setResetDismissals] = useState<boolean>(false);
  const [storageMode, setStorageMode] = useState<NoticeStorageMode | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [isTogglingMaster, setIsTogglingMaster] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState<boolean>(false);

  const onStatusChangeRef = useRef(onStatusChange);
  const onSavedToastRef = useRef(onSavedToast);

  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
  }, [onStatusChange]);

  useEffect(() => {
    onSavedToastRef.current = onSavedToast;
  }, [onSavedToast]);

  const loadNotice = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setActionError(null);
    try {
      const res = await fetch("/api/site-notice?fresh=1", { cache: "no-store" });
      const payload = (await res.json().catch(() => null)) as SiteNoticeApiPayload | null;
      if (!res.ok || !payload) {
        throw new Error(payload?.error || "No se pudo cargar la configuración del aviso web.");
      }
      const { config, storage } = parseApiPayload(payload, res.headers.get("x-notice-storage"));
      setDraft(config);
      setStorageMode(storage);
      onStatusChangeRef.current?.(config.enabled);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error inesperado al cargar el aviso web.";
      setLoadError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotice();
  }, [loadNotice]);

  const handleMasterToggle = async () => {
    if (isTogglingMaster || isSaving) return;

    const previousDraft = draft;
    const nextEnabled = !draft.enabled;
    const optimisticDraft: SiteNoticeConfig = { ...draft, enabled: nextEnabled };

    setActionError(null);
    setDraft(optimisticDraft);
    setIsTogglingMaster(true);

    try {
      const res = await fetch("/api/site-notice", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...optimisticDraft, resetDismissals: false }),
      });
      const payload = (await res.json().catch(() => null)) as SiteNoticeApiPayload | null;
      if (!res.ok || !payload) {
        throw new Error(payload?.error || "No se pudo cambiar el estado del aviso.");
      }

      const { config: saved, storage } = parseApiPayload(
        payload,
        res.headers.get("x-notice-storage")
      );
      setDraft(saved);
      if (storage) setStorageMode(storage);
      onStatusChangeRef.current?.(saved.enabled);
      onSavedToastRef.current?.(
        saved.enabled
          ? "🟢 Aviso web activado y visible en la tienda"
          : "⚪ Aviso web apagado (oculto en la tienda)"
      );
    } catch (err) {
      setDraft(previousDraft);
      const message =
        err instanceof Error ? err.message : "No se pudo actualizar el interruptor maestro.";
      setActionError(message);
    } finally {
      setIsTogglingMaster(false);
    }
  };

  const handleSaveAndPublish = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSaving || isTogglingMaster) return;

    setActionError(null);
    setIsSaving(true);

    try {
      const res = await fetch("/api/site-notice", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, resetDismissals }),
      });
      const payload = (await res.json().catch(() => null)) as SiteNoticeApiPayload | null;
      if (!res.ok || !payload) {
        throw new Error(payload?.error || "No se pudieron guardar los cambios del aviso.");
      }

      const { config: saved, storage } = parseApiPayload(
        payload,
        res.headers.get("x-notice-storage")
      );
      setDraft(saved);
      if (storage) setStorageMode(storage);
      setResetDismissals(false);
      onStatusChangeRef.current?.(saved.enabled);
      onSavedToastRef.current?.("✨ Aviso web actualizado y publicado");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error inesperado al guardar el aviso web.";
      setActionError(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRestoreDefaults = () => {
    setActionError(null);
    setDraft((prev) => ({
      ...prev,
      badgeText: DEFAULT_SITE_NOTICE.badgeText,
      title: DEFAULT_SITE_NOTICE.title,
      message: DEFAULT_SITE_NOTICE.message,
      highlightNote: DEFAULT_SITE_NOTICE.highlightNote,
      primaryCtaText: DEFAULT_SITE_NOTICE.primaryCtaText,
      whatsappCtaText: DEFAULT_SITE_NOTICE.whatsappCtaText,
      whatsappPrefillMessage: DEFAULT_SITE_NOTICE.whatsappPrefillMessage,
      topBarText: DEFAULT_SITE_NOTICE.topBarText,
    }));
  };

  const updateTextField = (
    field: keyof Pick<
      SiteNoticeConfig,
      | "badgeText"
      | "title"
      | "message"
      | "highlightNote"
      | "topBarText"
      | "primaryCtaText"
      | "whatsappCtaText"
      | "whatsappPrefillMessage"
    >,
    value: string
  ) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const hasCustomCooldown = !COOLDOWN_OPTIONS.some((opt) => opt.value === draft.cooldownHours);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm animate-pulse space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2.5 flex-1">
              <div className="h-5 w-44 bg-slate-200 rounded-full" />
              <div className="h-6 w-72 bg-slate-200 rounded-lg" />
              <div className="h-4 w-96 max-w-full bg-slate-100 rounded-lg" />
            </div>
            <div className="h-10 w-20 bg-slate-200 rounded-full" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col items-center justify-center py-14 gap-3 text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin text-brand-600" />
          <p className="text-sm font-semibold">Cargando configuración del aviso web...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-red-100 text-red-600 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-red-900">
              No se pudo cargar el panel del aviso web
            </h3>
            <p className="text-xs text-red-700 mt-1">{loadError}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadNotice()}
          className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Reintentar</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Error inline de acciones PUT */}
      {actionError && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-2xl text-xs font-semibold flex items-center gap-2.5 shadow-sm">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* 1. Tarjeta Principal / Interruptor Maestro (1 clic) */}
      <section
        className={`rounded-2xl border-2 p-5 sm:p-6 shadow-sm transition-colors ${
          draft.enabled
            ? "bg-emerald-50 border-emerald-200"
            : "bg-slate-100 border-slate-300"
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              {draft.enabled ? (
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold tracking-wide bg-emerald-600 text-white shadow-sm">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-200 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white" />
                  </span>
                  ACTIVO EN LA WEB
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold tracking-wide bg-slate-600 text-white shadow-sm">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  APAGADO (NO VISIBLE)
                </span>
              )}

              <span className="text-[11px] font-bold text-slate-500">
                Versión v{draft.version}
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Interruptor Maestro del Aviso Web
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              {draft.enabled
                ? "El aviso de alta demanda / fechas especiales se muestra actualmente a tus visitantes según los canales activos."
                : "El aviso está apagado. Ningún visitante verá la barra ni el popup hasta que lo enciendas."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setIsPreviewOpen(true)}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition flex items-center gap-2 cursor-pointer"
            >
              <Eye className="w-4 h-4 text-brand-600" />
              <span>Vista Previa del Popup</span>
            </button>

            <div className="flex items-center gap-3 bg-white/80 border border-slate-200 px-3.5 py-2 rounded-2xl shadow-sm">
              <span className="text-xs font-extrabold text-slate-700 select-none">
                {isTogglingMaster
                  ? "Actualizando..."
                  : draft.enabled
                    ? "Encendido"
                    : "Apagado"}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={draft.enabled}
                aria-label="Activar o desactivar aviso web"
                disabled={isTogglingMaster || isSaving}
                onClick={() => void handleMasterToggle()}
                className={`relative inline-flex h-9 w-16 shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:opacity-60 cursor-pointer ${
                  draft.enabled ? "bg-emerald-600" : "bg-slate-400"
                }`}
              >
                <span
                  className={`pointer-events-none inline-flex h-7 w-7 transform items-center justify-center rounded-full bg-white shadow-md transition-transform ${
                    draft.enabled ? "translate-x-7" : "translate-x-0.5"
                  }`}
                >
                  {isTogglingMaster && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-500" />
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Canales Visibles */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-brand-600" />
              <span>Canales Visibles</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Elige en qué formatos quieres comunicar el mensaje cuando el interruptor maestro esté encendido.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/70">
            <div>
              <p className="text-sm font-bold text-slate-800">Mostrar Popup de bienvenida</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Ventana modal centrada con mensaje destacado y frecuencia configurable.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.showPopup}
              aria-label="Mostrar Popup de bienvenida"
              onClick={() =>
                setDraft((prev) => ({ ...prev, showPopup: !prev.showPopup }))
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer ${
                draft.showPopup ? "bg-brand-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  draft.showPopup ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/70">
            <div>
              <p className="text-sm font-bold text-slate-800">Mostrar Barra superior</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Franja visible arriba del encabezado con acceso rápido al detalle del popup.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.showTopBar}
              aria-label="Mostrar Barra superior"
              onClick={() =>
                setDraft((prev) => ({ ...prev, showTopBar: !prev.showTopBar }))
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer ${
                draft.showTopBar ? "bg-brand-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  draft.showTopBar ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-sky-50 border border-sky-200 text-sky-900 px-3.5 py-2.5 rounded-xl text-xs font-semibold">
          <Info className="w-4 h-4 text-sky-600 shrink-0" />
          <span>
            Por configuración de negocio, el aviso nunca aparece en /checkout ni en /admin.
          </span>
        </div>
      </section>

      {/* 3. Vista Previa en Vivo de la Barra Superior */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-brand-600" />
            Vista previa en vivo — Barra Superior
          </span>
          {(!draft.enabled || !draft.showTopBar) && (
            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
              {!draft.enabled
                ? "Interruptor maestro apagado (simulación visual)"
                : "Barra superior desactivada"}
            </span>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm bg-slate-50">
          <DemandTopBar
            notice={draft}
            onOpenDetails={() => setIsPreviewOpen(true)}
            isPreview
          />
        </div>
      </section>

      {/* 4. Editor de Copy y Frecuencia + 5. Barra de Acciones Inferior */}
      <form
        onSubmit={(e) => void handleSaveAndPublish(e)}
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-6"
      >
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            Editor de Copy y Frecuencia
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Edita los textos del popup y la barra superior. Los cambios en textos se publican al presionar &quot;Guardar y Publicar Cambios&quot;.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {/* badgeText */}
          <div>
            <label
              htmlFor="notice-badgeText"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Etiqueta / Badge
            </label>
            <input
              id="notice-badgeText"
              type="text"
              value={draft.badgeText}
              onChange={(e) => updateTextField("badgeText", e.target.value)}
              placeholder="Ej: AVISO IMPORTANTE"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition"
            />
          </div>

          {/* title */}
          <div>
            <label
              htmlFor="notice-title"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Título del Popup
            </label>
            <input
              id="notice-title"
              type="text"
              value={draft.title}
              onChange={(e) => updateTextField("title", e.target.value)}
              placeholder="Título principal visible en el modal"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition"
            />
          </div>

          {/* message */}
          <div className="md:col-span-2">
            <label
              htmlFor="notice-message"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Mensaje principal
            </label>
            <textarea
              id="notice-message"
              rows={3}
              value={draft.message}
              onChange={(e) => updateTextField("message", e.target.value)}
              placeholder="Explica claramente los plazos o la situación actual de producción..."
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition resize-y"
            />
          </div>

          {/* highlightNote */}
          <div className="md:col-span-2">
            <label
              htmlFor="notice-highlightNote"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Recuadro destacado de coordinación
            </label>
            <textarea
              id="notice-highlightNote"
              rows={2}
              value={draft.highlightNote}
              onChange={(e) => updateTextField("highlightNote", e.target.value)}
              placeholder="Nota destacada para urgencias o coordinación previa..."
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition resize-y"
            />
          </div>

          {/* topBarText */}
          <div className="md:col-span-2">
            <label
              htmlFor="notice-topBarText"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Texto de la Barra Superior
            </label>
            <input
              id="notice-topBarText"
              type="text"
              value={draft.topBarText}
              onChange={(e) => updateTextField("topBarText", e.target.value)}
              placeholder="Texto breve y directo para la franja superior"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition"
            />
          </div>

          {/* primaryCtaText */}
          <div>
            <label
              htmlFor="notice-primaryCtaText"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Texto Botón Principal
            </label>
            <input
              id="notice-primaryCtaText"
              type="text"
              value={draft.primaryCtaText}
              onChange={(e) => updateTextField("primaryCtaText", e.target.value)}
              placeholder="Ej: Entendido, ver tienda"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition"
            />
          </div>

          {/* cooldownHours */}
          <div>
            <label
              htmlFor="notice-cooldownHours"
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>Frecuencia del Popup</span>
            </label>
            <select
              id="notice-cooldownHours"
              value={draft.cooldownHours}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  cooldownHours: Number(e.target.value),
                }))
              }
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-medium text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition"
            >
              {COOLDOWN_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              {hasCustomCooldown && (
                <option value={draft.cooldownHours}>
                  Cada {draft.cooldownHours} horas (personalizado)
                </option>
              )}
            </select>
            <p className="text-[11px] text-slate-500 mt-1.5">
              Define cuánto tiempo espera el popup antes de volver a aparecer al mismo visitante.
            </p>
          </div>
        </div>

        {/* Reset dismissals checkbox */}
        <div className="pt-2 border-t border-slate-100">
          <label className="inline-flex items-start gap-3 cursor-pointer select-none p-3 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100/80 transition w-full">
            <input
              type="checkbox"
              checked={resetDismissals}
              onChange={(e) => setResetDismissals(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <div>
              <span className="block text-sm font-bold text-slate-800">
                Volver a mostrar el popup a quienes ya lo cerraron
              </span>
              <span className="block text-xs text-slate-500 mt-0.5">
                Úsalo si cambiaste fechas o información clave y necesitas que todos los clientes vuelvan a verlo.
              </span>
            </div>
          </label>
        </div>

        {/* Barra de acciones inferior */}
        <div className="pt-4 border-t border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Última actualización:</span>
              <strong className="text-slate-700 font-semibold">
                {formatUpdatedAt(draft.updatedAt)}
              </strong>
            </span>
            {storageMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-600">
                <Database className="w-3 h-3 text-slate-500" />
                <span>Almacenamiento: {storageMode}</span>
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={handleRestoreDefaults}
              disabled={isSaving || isTogglingMaster}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-slate-500" />
              <span>Restaurar textos Opción B</span>
            </button>

            <button
              type="submit"
              disabled={isSaving || isTogglingMaster}
              className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Publicando cambios...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Guardar y Publicar Cambios</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Modal de Vista Previa */}
      <DemandPopupModal
        notice={draft}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        isPreview
      />
    </div>
  );
}

export default SiteNoticePanel;
