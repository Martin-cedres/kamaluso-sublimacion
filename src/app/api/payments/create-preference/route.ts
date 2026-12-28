import { NextResponse } from "next/server";
import { MercadoPagoConfig, Preference } from "mercadopago";
import { resolveOrderShippingCost } from "@/types";
import { getLatestServerOrders } from "@/lib/server-orders";

export async function POST(req: Request) {
  try {
    const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!accessToken) {
      return NextResponse.json(
        { message: "MERCADOPAGO_ACCESS_TOKEN no configurado" },
        { status: 500 }
      );
    }

    const client = new MercadoPagoConfig({ accessToken });
    const body = await req.json();
    const { orderId } = body;

    if (!orderId || typeof orderId !== "string" || !orderId.trim()) {
      return NextResponse.json(
        { message: "Se requiere un ID de pedido válido." },
        { status: 400 }
      );
    }

    // Buscar orden real en servidor (nunca confiar en items/precios enviados por el cliente)
    const serverOrders = await getLatestServerOrders();
    const existingOrder = serverOrders.find((o) => o.id === orderId.trim());

    if (!existingOrder) {
      return NextResponse.json(
        { message: "Pedido no encontrado en el servidor." },
        { status: 404 }
      );
    }

    if (existingOrder.status === "pago_confirmado") {
      return NextResponse.json(
        { message: "Este pedido ya se encuentra pagado." },
        { status: 400 }
      );
    }

    const items = Array.isArray(existingOrder.items) ? existingOrder.items : [];
    if (items.length === 0) {
      return NextResponse.json(
        { message: "El pedido no tiene productos." },
        { status: 400 }
      );
    }

    const customer = existingOrder.customer;
    const paymentMethod = existingOrder.paymentMethodId || "mercado_pago_online";
    const paymentMethodName =
      existingOrder.paymentMethodName || "Tarjeta de Crédito / Débito (Mercado Pago)";
    const shippingMethod =
      existingOrder.deliveryType || existingOrder.customer?.deliveryType || "";
    const shippingMethodName = existingOrder.shippingMethodName || "A coordinar";

    // Mapear los ítems verificados del servidor para Mercado Pago
    const preferenceItems = items.map((item: any) => {
      const optEntries =
        item?.selectedOptions && typeof item.selectedOptions === "object"
          ? Object.entries(item.selectedOptions).filter(([, val]) => Boolean(val))
          : [];
      const optSuffix =
        optEntries.length > 0
          ? ` (${optEntries.map(([k, v]) => `${k}: ${String(v)}`).join(" · ")})`
          : "";
      return {
        id: item.product.id,
        title: `${item.product.name}${optSuffix}`,
        description: item.product.description || "Insumo de sublimación",
        quantity: item.quantity,
        unit_price: Number(item.product.price),
        currency_id: "UYU",
      };
    });

    // Subtotal calculado desde los ítems del servidor
    const subtotal =
      typeof existingOrder.totalPrice === "number" && existingOrder.totalPrice > 0
        ? existingOrder.totalPrice
        : items.reduce(
            (sum: number, item: any) => sum + Number(item.product.price) * Number(item.quantity),
            0
          );

    // Costo de envío resuelto desde la orden del servidor
    const resolvedShippingCost = resolveOrderShippingCost({
      shippingCost:
        typeof existingOrder.shippingCost === "number"
          ? existingOrder.shippingCost
          : undefined,
      shippingMethodName,
      deliveryType: existingOrder.deliveryType,
      customer,
    });

    if (resolvedShippingCost > 0) {
      preferenceItems.push({
        id: "envio-domicilio",
        title: `Costo de Envío (${shippingMethodName || "Envío a Domicilio"})`,
        description: "Envío a domicilio incluido en el pedido",
        quantity: 1,
        unit_price: resolvedShippingCost,
        currency_id: "UYU",
      });
    }

    // Recargo del 10% de Mercado Pago calculado sobre (subtotal + resolvedShippingCost)
    const surcharge =
      paymentMethod === "mercado_pago_online"
        ? parseFloat(((subtotal + resolvedShippingCost) * 0.1).toFixed(2))
        : 0;

    if (paymentMethod === "mercado_pago_online" && surcharge > 0) {
      preferenceItems.push({
        id: "recargo-mp",
        title: "Recargo comisión Mercado Pago (10%)",
        description: "Comisión por procesamiento de tarjeta",
        quantity: 1,
        unit_price: surcharge,
        currency_id: "UYU",
      });
    }

    const computedFinalTotal = parseFloat(
      (subtotal + resolvedShippingCost + surcharge).toFixed(2)
    );

    const host = req.headers.get("host") || "www.kamaluso.com";
    const isLocalhost = host.includes("localhost") || host.includes("127.0.0.1");
    const protocol = isLocalhost ? "http" : "https";
    const baseUrl = `${protocol}://${host}`;
    const validOrderId = existingOrder.id;
    const cleanEmail =
      customer?.email && customer.email.trim()
        ? customer.email.trim()
        : "cliente@kamaluso.com";

    // Respaldo compacto de ítems en metadata para reconstrucción ante contingencias
    const compactItems = items.map((item: any) => ({
      id: item.product?.id || "item",
      n: item.product?.name || "Producto",
      p: Number(item.product?.price) || 0,
      q: Number(item.quantity) || 1,
      c: item.product?.category || "agenda",
    }));

    const webhookBaseUrl = isLocalhost ? "https://www.kamaluso.com" : baseUrl;

    const preferenceData: any = {
      items: preferenceItems,
      payer: {
        name: customer?.name || "Cliente Kamaluso",
        email: cleanEmail,
        phone: {
          number: customer?.phone || "",
        },
      },
      back_urls: {
        success: `${baseUrl}/checkout/success?orderId=${encodeURIComponent(
          validOrderId
        )}&email=${encodeURIComponent(cleanEmail)}&payment=approved`,
        failure: `${baseUrl}/checkout?payment=failure&orderId=${encodeURIComponent(
          validOrderId
        )}`,
        pending: `${baseUrl}/checkout/success?orderId=${encodeURIComponent(
          validOrderId
        )}&email=${encodeURIComponent(cleanEmail)}&payment=pending`,
      },
      auto_return: "approved",
      external_reference: validOrderId,
      notification_url: `${webhookBaseUrl}/api/payments/webhook`,
      metadata: {
        order_id: validOrderId,
        customer_name: customer?.name || "",
        customer_phone: customer?.phone || "",
        customer_email: cleanEmail,
        customer_department: customer?.department || "",
        customer_city: customer?.city || "",
        customer_address: customer?.address || "",
        customer_observations: customer?.observations || "",
        shipping_method: shippingMethod || "",
        shipping_method_name:
          shippingMethodName || shippingMethod || "A coordinar",
        shipping_cost: resolvedShippingCost,
        payment_method: paymentMethod || "mercado_pago_online",
        payment_method_name:
          paymentMethodName || "Tarjeta de Crédito / Débito (Mercado Pago)",
        total_price: subtotal,
        final_total: computedFinalTotal,
        items_json: JSON.stringify(compactItems),
      },
    };

    const preference = new Preference(client);
    const result = await preference.create({ body: preferenceData });

    return NextResponse.json({ init_point: result.init_point });
  } catch (error: any) {
    console.error("Error al crear preferencia de Mercado Pago:", error);
    return NextResponse.json(
      { message: error?.message || "Error al conectar con Mercado Pago" },
      { status: 500 }
    );
  }
}
