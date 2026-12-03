import { SiteNoticeConfig } from "@/types";
import { KAMALUSO_WHATSAPP } from "@/lib/whatsapp";

export const DIRECT_BLOB_SITE_NOTICE_URL =
  "https://ek73dobkmkhaebws.public.blob.vercel-storage.com/data/site-notice.json";

export const DEFAULT_SITE_NOTICE: SiteNoticeConfig = {
  enabled: true,
  showPopup: true,
  showTopBar: true,
  badgeText: "Alta Demanda en Taller",
  title: "¡Gracias por elegir Papelería Sublimable Kamaluso!",
  message:
    "Por la increíble demanda que estamos teniendo, nuestro taller se encuentra a tope de producción. Seguimos recibiendo pedidos con normalidad, pero con una demora mayor a la habitual y por estricto orden de llegada.",
  highlightNote:
    "¿Necesitás tus insumos para una fecha puntual? Consultanos por WhatsApp antes de realizar tu pedido para coordinar tiempos.",
  primaryCtaText: "Ver catálogo y reservar mi pedido",
  whatsappCtaText: "Consultar demora actual por WhatsApp",
  whatsappPrefillMessage:
    "¡Hola Kamaluso! Vi el aviso de alta demanda en la web y quisiera consultar la demora aproximada antes de realizar mi pedido.",
  topBarText:
    "Alta demanda en taller · Seguimos tomando pedidos por orden de llegada con mayor demora habitual.",
  cooldownHours: 0,
  updatedAt: "2026-12-03T14:30:00.000Z",
  version: 1,
};

function cleanText(value: unknown, fallback: string): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length > 0) {
      return trimmed;
    }
  }
  return fallback;
}

function clampCooldownHours(value: unknown, fallback: number): number {
  const safeFallback =
    typeof fallback === "number" && Number.isFinite(fallback)
      ? Math.min(720, Math.max(0, fallback))
      : DEFAULT_SITE_NOTICE.cooldownHours;

  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.min(720, Math.max(0, value));
  }
  return safeFallback;
}

function normalizeVersion(value: unknown, fallback: number): number {
  const safeFallback =
    typeof fallback === "number" && Number.isFinite(fallback) && fallback >= 1
      ? Math.floor(fallback)
      : 1;

  if (typeof value === "number" && Number.isFinite(value) && value >= 1) {
    return Math.floor(value);
  }
  return safeFallback;
}

export function sanitizeSiteNotice(
  input: Partial<SiteNoticeConfig> | null | undefined,
  base: SiteNoticeConfig = DEFAULT_SITE_NOTICE
): SiteNoticeConfig {
  const source = input ?? {};

  return {
    enabled:
      typeof source.enabled === "boolean" ? source.enabled : base.enabled,
    showPopup:
      typeof source.showPopup === "boolean" ? source.showPopup : base.showPopup,
    showTopBar:
      typeof source.showTopBar === "boolean"
        ? source.showTopBar
        : base.showTopBar,
    badgeText: cleanText(source.badgeText, base.badgeText),
    title: cleanText(source.title, base.title),
    message: cleanText(source.message, base.message),
    highlightNote: cleanText(source.highlightNote, base.highlightNote),
    primaryCtaText: cleanText(source.primaryCtaText, base.primaryCtaText),
    whatsappCtaText: cleanText(source.whatsappCtaText, base.whatsappCtaText),
    whatsappPrefillMessage: cleanText(
      source.whatsappPrefillMessage,
      base.whatsappPrefillMessage
    ),
    topBarText: cleanText(source.topBarText, base.topBarText),
    cooldownHours: clampCooldownHours(
      source.cooldownHours,
      base.cooldownHours
    ),
    updatedAt: cleanText(source.updatedAt, base.updatedAt),
    version: normalizeVersion(source.version, base.version),
  };
}

export function buildNoticeWhatsAppUrl(prefillMessage: string): string {
  const trimmed =
    typeof prefillMessage === "string" ? prefillMessage.trim() : "";
  const msg =
    trimmed.length > 0 ? trimmed : DEFAULT_SITE_NOTICE.whatsappPrefillMessage;
  return `https://wa.me/${KAMALUSO_WHATSAPP}?text=${encodeURIComponent(msg)}`;
}
