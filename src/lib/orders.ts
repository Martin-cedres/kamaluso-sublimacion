import { Order, OrderStatus, resolveOrderShippingCost } from "@/types";

const LOCAL_ORDERS_KEY = "kamaluso_orders";
const DELETED_ORDERS_KEY = "kamaluso_deleted_order_ids";

function getDeletedOrderIds(): string[] {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem(DELETED_ORDERS_KEY);
  if (!stored) return [];
  try {
    return JSON.parse(stored) as string[];
  } catch (e) {
    return [];
  }
}

function saveDeletedOrderId(id: string): void {
  if (typeof window === "undefined") return;
  const list = getDeletedOrderIds();
  if (!list.includes(id)) {
    list.push(id);
    localStorage.setItem(DELETED_ORDERS_KEY, JSON.stringify(list));
  }
}

function removeDeletedOrderId(id: string): void {
  if (typeof window === "undefined") return;
  const list = getDeletedOrderIds().filter((dId) => dId !== id);
  localStorage.setItem(DELETED_ORDERS_KEY, JSON.stringify(list));
}

function getLocalStoredOrders(): Order[] | null {
  if (typeof window === "undefined") return null;
  const stored = localStorage.getItem(LOCAL_ORDERS_KEY);
  if (!stored) return null;
  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return null;
    const deletedIds = getDeletedOrderIds();
    return parsed.filter((o) => o && o.id && !deletedIds.includes(o.id));
  } catch (e) {
    return null;
  }
}

function saveLocalStoredOrders(orders: Order[]): void {
  if (typeof window === "undefined") return;
  const deletedIds = getDeletedOrderIds();
  const clean = orders.filter((o) => o && o.id && !deletedIds.includes(o.id));
  localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(clean));
}

function removeLocalStoredOrder(id: string): void {
  if (typeof window === "undefined") return;
  const current = getLocalStoredOrders() || [];
  const filtered = current.filter((o) => o.id !== id);
  localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(filtered));
}

function mergeOrdersWithLocal(remoteOrders: Order[], localOrders: Order[] | null): Order[] {
  const deletedIds = getDeletedOrderIds();
  const orderMap = new Map<string, Order>();

  if (Array.isArray(localOrders)) {
    localOrders.forEach((lo) => {
      if (lo && lo.id && !deletedIds.includes(lo.id)) {
        orderMap.set(lo.id, {
          ...lo,
          shippingCost: resolveOrderShippingCost(lo),
        });
      }
    });
  }

  if (Array.isArray(remoteOrders)) {
    remoteOrders.forEach((ro) => {
      if (ro && ro.id && !deletedIds.includes(ro.id)) {
        const existing = orderMap.get(ro.id);
        if (!existing) {
          orderMap.set(ro.id, {
            ...ro,
            shippingCost: resolveOrderShippingCost(ro),
          });
        } else {
          const resolvedDeliveryType =
            ro.deliveryType ||
            existing.deliveryType ||
            ro.customer?.deliveryType ||
            existing.customer?.deliveryType;

          const resolvedShippingCost = resolveOrderShippingCost({
            shippingCost: typeof ro.shippingCost === "number" ? ro.shippingCost : existing.shippingCost,
            shippingMethodName: ro.shippingMethodName || existing.shippingMethodName,
            deliveryType: resolvedDeliveryType,
          });

          orderMap.set(ro.id, {
            ...existing,
            ...ro,
            shippingCost: resolvedShippingCost,
            deliveryType: resolvedDeliveryType,
            customer: {
              ...existing.customer,
              ...ro.customer,
              deliveryType: resolvedDeliveryType,
            },
            items: Array.isArray(ro.items) ? ro.items : existing.items,
          });
        }
      }
    });
  }

  return Array.from(orderMap.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
}

export async function getAllOrders(): Promise<Order[]> {
  const localStored = getLocalStoredOrders() || [];
  const deletedIds = getDeletedOrderIds();

  try {
    const res = await fetch("/api/orders?t=" + Date.now(), { cache: "no-store" });
    if (res.ok) {
      const cloudOrders = await res.json();
      if (Array.isArray(cloudOrders)) {
        const cleanCloud = cloudOrders.filter((o: Order) => !deletedIds.includes(o.id));
        const merged = mergeOrdersWithLocal(cleanCloud, localStored);
        if (typeof window !== "undefined") {
          localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(merged));
        }
        return merged;
      }
    }
  } catch (e) {
    console.warn("Error al obtener pedidos de la API", e);
  }

  return localStored;
}

export async function saveOrder(
  orderData: Partial<Order>,
  options?: { skipCustomerSync?: boolean; customerId?: string; strict?: boolean; website?: string }
): Promise<Order> {
  const id = orderData.id || `KAM-${Date.now().toString().slice(-6)}`;
  removeDeletedOrderId(id);
  const createdAt = orderData.createdAt || new Date().toISOString();

  const observations =
    orderData.observations ||
    orderData.customer?.observations ||
    orderData.notes ||
    orderData.customer?.notes ||
    "";

  const deliveryType = orderData.deliveryType || orderData.customer?.deliveryType;
  const shippingCost = resolveOrderShippingCost(orderData);
  const customerId = options?.customerId || orderData.customerId;

  const fullOrder: Order = {
    id,
    createdAt,
    customerId,
    customer: {
      name: orderData.customer?.name || "Cliente",
      phone: orderData.customer?.phone || "",
      email: orderData.customer?.email || "",
      department: orderData.customer?.department || "",
      city: orderData.customer?.city || "",
      address: orderData.customer?.address || "",
      observations,
      notes: observations,
      deliveryType,
    },
    items: orderData.items || [],
    totalPrice: orderData.totalPrice || 0,
    discountType: orderData.discountType || "none",
    discountValue:
      typeof orderData.discountValue === "number" ? orderData.discountValue : 0,
    discountAmount:
      typeof orderData.discountAmount === "number" ? orderData.discountAmount : 0,
    discountReason: orderData.discountReason?.trim() || undefined,
    finalTotal:
      typeof orderData.finalTotal === "number"
        ? orderData.finalTotal
        : orderData.totalPrice || 0,
    paymentMethodId: orderData.paymentMethodId || "brou",
    paymentMethodName: orderData.paymentMethodName || "Transferencia Bancaria BROU",
    shippingMethodName: orderData.shippingMethodName || "Agencia COTMI - Retiro en Agencia",
    shippingCost,
    status: orderData.status || "pendiente",
    observations,
    notes: observations,
    deliveryType,
    mpPaymentId: orderData.mpPaymentId,
    mpPayerEmail: orderData.mpPayerEmail,
    mpPayerName: orderData.mpPayerName,
    emailSent: orderData.emailSent,
    emailSentAt: orderData.emailSentAt,
  };

  // 1. Guardar localmente de inmediato (optimista y no destructivo)
  let localOrders = getLocalStoredOrders() || [];
  const idx = localOrders.findIndex((o) => o.id === fullOrder.id);
  if (idx >= 0) {
    localOrders[idx] = fullOrder;
  } else {
    localOrders = [fullOrder, ...localOrders];
  }
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(localOrders));
  }

  // 2. API Cloud / Supabase Server / Local backend
  const maxAttempts = options?.strict ? 2 : 1;
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fullOrder,
          skipCustomerSync: options?.skipCustomerSync,
          ...(options?.website !== undefined ? { website: options.website } : {}),
        }),
      });
      if (res.ok) {
        const resData = await res.json();
        if (resData.orders && Array.isArray(resData.orders)) {
          saveLocalStoredOrders(resData.orders);
        }
        lastError = null;
        break;
      }
      const errBody = await res.json().catch(() => ({}));
      lastError = new Error(errBody?.error || `Error del servidor (${res.status})`);
      if (res.status >= 400 && res.status < 500) {
        break;
      }
    } catch (e) {
      lastError = e;
      console.error("Error al guardar pedido en API cloud", e);
    }

    if (attempt < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }

  if (lastError && options?.strict) {
    throw lastError instanceof Error
      ? lastError
      : new Error("No pudimos registrar tu pedido en el servidor.");
  }

  return fullOrder;
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<boolean> {
  let localOrders = getLocalStoredOrders() || [];
  const idx = localOrders.findIndex((o) => o.id === id);
  if (idx >= 0) {
    localOrders[idx].status = status;
    if (typeof window !== "undefined") {
      localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(localOrders));
    }

    // Re-guardar mediante saveOrder para sincronizar con la nube y el backend
    await saveOrder(localOrders[idx]);
  }
  return true;
}

export async function deleteOrder(id: string): Promise<boolean> {
  saveDeletedOrderId(id);
  removeLocalStoredOrder(id);

  try {
    const res = await fetch(`/api/orders?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      if (data.orders && Array.isArray(data.orders)) {
        saveLocalStoredOrders(data.orders);
      }
    }
  } catch (e) {
    console.error("Error al eliminar pedido de API cloud", e);
  }

  return true;
}
