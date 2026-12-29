import { NextResponse } from "next/server";
import {
  getAdminSessionFromRequest,
  unauthorizedAdminResponse,
} from "@/lib/admin-auth-server";
import {
  getLatestServerOrders,
  persistServerOrders,
  upsertServerOrder,
  deleteServerOrder,
} from "@/lib/server-orders";
import { syncCustomerFromOrder } from "@/lib/server-customers";
import {
  getClientIpFromRequest,
  isDummyPhone,
  isIpRateLimited,
  isPlaceholderAddress,
  loadServerCatalog,
} from "@/lib/checkout-security";
import { CartItem } from "@/types";
import { calculateShippingCost } from "@/lib/shipping-config";
import { getServerShippingConfig } from "@/lib/shipping-config-server";

const ALLOWED_WEB_PAYMENT_METHODS = new Set([
  "brou",
  "oca_blue",
  "mi_dinero",
  "prex",
  "abitab",
  "red_pagos",
  "pago_en_local",
  "pago_efectivo_local",
  "mercado_pago_online",
  "transferencia",
  "efectivo",
]);

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const cacheHeaders = {
    "Cache-Control": "no-store, no-cache, must-revalidate",
  };

  if (id && id.trim()) {
    const orders = await getLatestServerOrders();
    const found = orders.find((o) => o.id === id.trim());
    if (!found) {
      return NextResponse.json(
        { found: false, order: null },
        { headers: cacheHeaders }
      );
    }
    return NextResponse.json(
      {
        found: true,
        order: {
          id: found.id,
          totalPrice: found.totalPrice,
          shippingCost: found.shippingCost,
          finalTotal: found.finalTotal,
          shippingMethodName: found.shippingMethodName,
          paymentMethodId: found.paymentMethodId,
          status: found.status,
          deliveryType: found.deliveryType || found.customer?.deliveryType,
          createdAt: found.createdAt,
        },
      },
      { headers: cacheHeaders }
    );
  }

  if (!getAdminSessionFromRequest(request)) {
    return unauthorizedAdminResponse();
  }

  const orders = await getLatestServerOrders();
  return NextResponse.json(orders, { headers: cacheHeaders });
}

export async function POST(request: Request) {
  try {
    const adminSession = getAdminSessionFromRequest(request);
    const body = await request.json();

    if (Array.isArray(body)) {
      if (!adminSession) {
        return unauthorizedAdminResponse();
      }
      const { blobUrl, orders } = await persistServerOrders(body);
      return NextResponse.json({ success: true, url: blobUrl, orders });
    }

    if (body && body.id) {
      let cleanOrderBody = { ...body, skipCustomerSync: undefined, website: undefined };

      if (!adminSession) {
        // 1. Honeypot anti-bot
        if (typeof body.website === "string" && body.website.trim().length > 0) {
          console.warn("[API Orders] Bloqueado por honeypot anti-bot.");
          return NextResponse.json(
            { error: "No pudimos procesar tu pedido. Intentá nuevamente." },
            { status: 400 }
          );
        }

        // 2. Rate limiting por IP (máx 5 pedidos web cada 10 min)
        const clientIp = getClientIpFromRequest(request);
        if (isIpRateLimited(clientIp, "web-orders", 5, 10 * 60 * 1000)) {
          console.warn(`[API Orders] Rate limit excedido para IP: ${clientIp}`);
          return NextResponse.json(
            { error: "Demasiados intentos en poco tiempo. Esperá unos minutos e intentá nuevamente." },
            { status: 429 }
          );
        }

        if (
          body.skipCustomerSync ||
          (body.status && body.status !== "pendiente")
        ) {
          return unauthorizedAdminResponse();
        }
        const existingOrders = await getLatestServerOrders();
        if (existingOrders.some((o) => o.id === body.id)) {
          return unauthorizedAdminResponse();
        }

        // 3. Validación de cliente y bloqueo de datos placeholder
        const customer = body.customer || {};
        if (!customer.name || String(customer.name).trim().length < 2) {
          return NextResponse.json({ error: "Ingresá tu nombre y apellido." }, { status: 400 });
        }
        if (isDummyPhone(customer.phone)) {
          return NextResponse.json(
            { error: "Ingresá un número de teléfono real de al menos 8 dígitos." },
            { status: 400 }
          );
        }
        if (
          customer.email &&
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(customer.email).trim())
        ) {
          return NextResponse.json(
            { error: "Ingresá un correo electrónico válido." },
            { status: 400 }
          );
        }
        const deliveryType = body.deliveryType || customer.deliveryType;
        if (deliveryType !== "local" && isPlaceholderAddress(customer.address)) {
          return NextResponse.json(
            { error: "Ingresá tu dirección real de entrega." },
            { status: 400 }
          );
        }
        if (
          body.paymentMethodId &&
          !ALLOWED_WEB_PAYMENT_METHODS.has(String(body.paymentMethodId))
        ) {
          return NextResponse.json(
            { error: "Seleccioná un método de pago válido." },
            { status: 400 }
          );
        }

        // 4. Recalcular precios e importes en el servidor contra el catálogo real
        if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
          return NextResponse.json({ error: "Carrito inválido." }, { status: 400 });
        }

        const catalog = await loadServerCatalog();
        const catalogMap = new Map(catalog.map((p) => [p.id, p]));
        const verifiedItems: CartItem[] = [];

        for (const rawItem of body.items) {
          const prodId = rawItem?.product?.id;
          const qty = Math.round(Number(rawItem?.quantity));
          if (!prodId || !Number.isFinite(qty) || qty < 1 || qty > 500) {
            return NextResponse.json(
              { error: "Cantidad o producto inválido en el carrito." },
              { status: 400 }
            );
          }
          const catalogProd = catalogMap.get(String(prodId));
          if (!catalogProd) {
            return NextResponse.json(
              { error: `El producto "${rawItem?.product?.name || prodId}" no está disponible.` },
              { status: 400 }
            );
          }
          verifiedItems.push({
            ...rawItem,
            quantity: qty,
            product: {
              ...rawItem.product,
              id: catalogProd.id,
              slug: catalogProd.slug,
              name: catalogProd.name,
              price: Number(catalogProd.price),
              currency: catalogProd.currency || "UYU",
              category: catalogProd.category,
            },
          });
        }

        const serverSubtotal = Math.round(
          verifiedItems.reduce((sum, it) => sum + Number(it.product.price) * it.quantity, 0) * 100
        ) / 100;

        const shippingConfig = await getServerShippingConfig();
        const serverShippingCost = calculateShippingCost({
          shippingMethodName: body.shippingMethodName,
          deliveryType,
          subtotal: serverSubtotal,
          config: shippingConfig,
        });

        const isMp = body.paymentMethodId === "mercado_pago_online";
        const serverSurcharge = isMp
          ? Math.round((serverSubtotal + serverShippingCost) * 0.1 * 100) / 100
          : 0;
        const serverFinalTotal =
          Math.round((serverSubtotal + serverShippingCost + serverSurcharge) * 100) / 100;

        cleanOrderBody = {
          ...cleanOrderBody,
          items: verifiedItems,
          totalPrice: serverSubtotal,
          shippingCost: serverShippingCost,
          finalTotal: serverFinalTotal,
          status: "pendiente",
          discountType: "none",
          discountValue: 0,
          discountAmount: 0,
          discountReason: undefined,
          emailSent: false,
          emailSentAt: undefined,
          mpPaymentId: undefined,
          mpPayerEmail: undefined,
          mpPayerName: undefined,
        };
      }

      const skipCustomerSync = adminSession ? Boolean(body.skipCustomerSync) : false;
      const customerId =
        adminSession && typeof body.customerId === "string"
          ? body.customerId
          : undefined;
      const { order, orders, blobUrl, isNew } = await upsertServerOrder(cleanOrderBody);

      try {
        await syncCustomerFromOrder(order, isNew, {
          customerId,
          skipProfileUpdate: skipCustomerSync,
        });
      } catch (syncErr: unknown) {
        console.warn("[API Orders] Aviso al sincronizar cliente desde pedido:", syncErr);
      }

      if (!adminSession) {
        return NextResponse.json({
          success: true,
          order: { id: order.id, status: order.status },
        });
      }

      return NextResponse.json({ success: true, url: blobUrl, orders, order });
    }

    return NextResponse.json({ error: "Payload inválido" }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error al procesar pedido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!getAdminSessionFromRequest(request)) {
    return unauthorizedAdminResponse();
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID requerido" }, { status: 400 });

    const orders = await deleteServerOrder(id);
    return NextResponse.json({ success: true, orders });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error al eliminar pedido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
