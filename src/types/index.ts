export interface InteriorOption {
  id: string;
  label: string;
  image: string;
  inStock?: boolean;
}

export const INTERIOR_OPTION_KEY = "Diseño interior";

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  comparativePrice?: number;
  currency: string;
  category: string;
  images: string[];
  inStock: boolean;
  badge?: string;
  catalogVersion?: number;
  hasPromoKit?: boolean;
  promoKitSlug?: string;
  interiorOptions?: InteriorOption[];
  variants?: {
    name: string;
    options: string[];
  }[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedOptions?: Record<string, string>;
  selectedImage?: string;
}

export function getCartItemKey(
  productId: string,
  selectedOptions?: Record<string, string>
): string {
  if (!selectedOptions) return productId;
  const entries = Object.entries(selectedOptions)
    .filter(([, val]) => Boolean(val && val.trim()))
    .sort(([a], [b]) => a.localeCompare(b));
  if (entries.length === 0) return productId;
  return `${productId}::${entries.map(([k, v]) => `${k}=${v.trim()}`).join("|")}`;
}

export function formatSelectedOptions(
  selectedOptions?: Record<string, string>
): string {
  if (!selectedOptions) return "";
  return Object.entries(selectedOptions)
    .filter(([, val]) => Boolean(val && val.trim()))
    .map(([k, v]) => `${k}: ${v.trim()}`)
    .join(" · ");
}

export function hasActiveInteriorOptions(
  product?: Pick<Product, "interiorOptions"> | null
): boolean {
  if (!product?.interiorOptions || product.interiorOptions.length === 0) {
    return false;
  }
  return product.interiorOptions.some(
    (opt) => Boolean(opt.label && opt.label.trim())
  );
}

export type OrderStatus = "pendiente" | "pago_confirmado" | "en_preparacion" | "despachado" | "cancelado";

export interface OrderCustomer {
  name: string;
  phone: string;
  email?: string;
  department: string;
  city: string;
  address: string;
  notes?: string;
  observations?: string;
  deliveryType?: "agencia" | "domicilio" | "local";
}

export interface Order {
  id: string;
  createdAt: string;
  customerId?: string;
  customer: OrderCustomer;
  items: CartItem[];
  totalPrice: number;
  discountType?: "none" | "percent" | "fixed";
  discountValue?: number;
  discountAmount?: number;
  discountReason?: string;
  finalTotal: number;
  paymentMethodId: string;
  paymentMethodName: string;
  shippingMethodName: string;
  shippingCost?: number;
  status: OrderStatus;
  notes?: string;
  observations?: string;
  deliveryType?: "agencia" | "domicilio" | "local";
  mpPaymentId?: string;
  mpPayerEmail?: string;
  mpPayerName?: string;
  emailSent?: boolean;
  emailSentAt?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  department: string;
  city: string;
  address: string;
  deliveryType?: "domicilio" | "agencia" | "local";
  shippingCompany?: string;
  observations?: string;
  rutInfo?: string;
  shippingMethodName?: string;
  paymentMethodId?: string;
  internalNotes?: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt?: string;
  createdAt: string;
  updatedAt: string;
}

export function resolveOrderShippingCost(
  order?: {
    shippingCost?: number;
    shippingMethodName?: string;
    deliveryType?: string;
    customer?: { deliveryType?: string };
  } | null
): number {
  if (!order) return 0;
  if (typeof order.shippingCost === "number" && !Number.isNaN(order.shippingCost)) {
    return order.shippingCost;
  }
  const ship = (order.shippingMethodName || "").toLowerCase();
  if ((ship.includes("correo") || ship.includes("cotmi")) && ship.includes("domicilio")) {
    return 200;
  }
  return 0;
}

export interface ShippingConfig {
  correoFlatPrice: number;
  correoFreeShippingEnabled: boolean;
  correoFreeShippingThreshold: number;
  cotmiHomePrice: number;
  showPromoBar: boolean;
  updatedAt: string;
}

export interface SiteNoticeConfig {
  enabled: boolean;
  showPopup: boolean;
  showTopBar: boolean;
  badgeText: string;
  title: string;
  message: string;
  highlightNote: string;
  primaryCtaText: string;
  whatsappCtaText: string;
  whatsappPrefillMessage: string;
  topBarText: string;
  cooldownHours: number;
  updatedAt: string;
  version: number;
}

