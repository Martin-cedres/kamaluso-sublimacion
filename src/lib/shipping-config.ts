import { ShippingConfig } from "@/types";

export const DIRECT_BLOB_SHIPPING_CONFIG_URL =
  "https://ek73dobkmkhaebws.public.blob.vercel-storage.com/data/shipping-config.json";

export const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  correoFlatPrice: 250,
  correoFreeShippingEnabled: true,
  correoFreeShippingThreshold: 4000,
  cotmiHomePrice: 200,
  showPromoBar: true,
  updatedAt: "2026-12-29T03:00:00.000Z",
};

function sanitizeNonNegativeInt(value: unknown, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.round(num);
}

export function sanitizeShippingConfig(
  input: Partial<ShippingConfig> | null | undefined,
  fallback: ShippingConfig = DEFAULT_SHIPPING_CONFIG
): ShippingConfig {
  const src = input && typeof input === "object" ? input : {};

  return {
    correoFlatPrice: sanitizeNonNegativeInt(
      src.correoFlatPrice,
      fallback.correoFlatPrice
    ),
    correoFreeShippingEnabled:
      typeof src.correoFreeShippingEnabled === "boolean"
        ? src.correoFreeShippingEnabled
        : fallback.correoFreeShippingEnabled,
    correoFreeShippingThreshold: sanitizeNonNegativeInt(
      src.correoFreeShippingThreshold,
      fallback.correoFreeShippingThreshold
    ),
    cotmiHomePrice: sanitizeNonNegativeInt(
      src.cotmiHomePrice,
      fallback.cotmiHomePrice
    ),
    showPromoBar:
      typeof src.showPromoBar === "boolean"
        ? src.showPromoBar
        : fallback.showPromoBar,
    updatedAt:
      typeof src.updatedAt === "string" && src.updatedAt.trim()
        ? src.updatedAt
        : fallback.updatedAt,
  };
}

export function isCorreoShippingMethod(shippingMethodName?: string): boolean {
  return (shippingMethodName || "").toLowerCase().includes("correo");
}

export function isCotmiShippingMethod(shippingMethodName?: string): boolean {
  return (shippingMethodName || "").toLowerCase().includes("cotmi");
}

export function calculateShippingCost(params: {
  shippingMethodName?: string;
  deliveryType?: string;
  subtotal: number;
  config?: ShippingConfig | null;
}): number {
  const cfg = params.config || DEFAULT_SHIPPING_CONFIG;
  const ship = (params.shippingMethodName || "").toLowerCase();
  const mode = (params.deliveryType || "").toLowerCase();
  const subtotal = Math.max(0, Number(params.subtotal) || 0);

  if (mode === "local" || ship.includes("retiro en local")) {
    return 0;
  }

  // Correo Uruguayo: precio único tanto para Envío a Domicilio como Retiro en Agencia/Sucursal
  if (isCorreoShippingMethod(ship)) {
    if (
      cfg.correoFreeShippingEnabled &&
      cfg.correoFreeShippingThreshold >= 0 &&
      subtotal >= cfg.correoFreeShippingThreshold
    ) {
      return 0;
    }
    return Math.max(0, cfg.correoFlatPrice);
  }

  // COTMI a domicilio mantiene tarifa diferenciada editable
  const isHome = mode === "domicilio" || ship.includes("domicilio");
  if (isCotmiShippingMethod(ship) && isHome) {
    return Math.max(0, cfg.cotmiHomePrice);
  }

  return 0;
}

export interface CorreoFreeShippingProgress {
  enabled: boolean;
  qualified: boolean;
  remaining: number;
  progressPct: number;
  threshold: number;
  flatPrice: number;
}

export function getCorreoFreeShippingProgress(
  subtotal: number,
  config?: ShippingConfig | null
): CorreoFreeShippingProgress {
  const cfg = config || DEFAULT_SHIPPING_CONFIG;
  const threshold = Math.max(0, cfg.correoFreeShippingThreshold);
  const flatPrice = Math.max(0, cfg.correoFlatPrice);
  const safeSubtotal = Math.max(0, Number(subtotal) || 0);

  if (!cfg.correoFreeShippingEnabled || threshold <= 0) {
    return {
      enabled: false,
      qualified: false,
      remaining: 0,
      progressPct: 0,
      threshold,
      flatPrice,
    };
  }

  const remaining = Math.max(0, threshold - safeSubtotal);
  const qualified = safeSubtotal >= threshold;
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round((safeSubtotal / threshold) * 100))
  );

  return {
    enabled: true,
    qualified,
    remaining,
    progressPct,
    threshold,
    flatPrice,
  };
}
