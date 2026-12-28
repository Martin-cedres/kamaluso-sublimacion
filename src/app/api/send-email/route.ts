import { NextRequest, NextResponse } from "next/server";
import { sendOrderEmails } from "@/lib/mailer";
import { getLatestServerOrders, upsertServerOrder } from "@/lib/server-orders";
import { getAdminSessionFromRequest } from "@/lib/admin-auth-server";
import { getClientIpFromRequest, isIpRateLimited } from "@/lib/checkout-security";

export async function POST(request: NextRequest) {
  try {
    const adminSession = getAdminSessionFromRequest(request);
    const body = await request.json();
    const orderId = typeof body?.orderId === "string" ? body.orderId.trim() : "";

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: "orderId requerido" },
        { status: 400 }
      );
    }

    // Rate limit por IP para evitar spam/abuso del endpoint público
    if (!adminSession) {
      const clientIp = getClientIpFromRequest(request);
      if (isIpRateLimited(clientIp, "send-email", 5, 10 * 60 * 1000)) {
        return NextResponse.json(
          { success: false, error: "Demasiados envíos en poco tiempo." },
          { status: 429 }
        );
      }
    }

    // Buscar la orden real en el servidor (nunca enviar correos con datos arbitrarios del body)
    const serverOrders = await getLatestServerOrders();
    const existingOrder = serverOrders.find((o) => o.id === orderId);

    if (!existingOrder) {
      return NextResponse.json(
        { success: false, error: "Pedido no encontrado" },
        { status: 404 }
      );
    }

    if (!adminSession) {
      if (existingOrder.emailSent) {
        return NextResponse.json({ success: true, skipped: true });
      }
      if (existingOrder.paymentMethodId === "mercado_pago_online") {
        return NextResponse.json(
          { success: false, error: "Los correos de Mercado Pago se envían al aprobarse el pago." },
          { status: 403 }
        );
      }
    }

    const result = await sendOrderEmails({
      orderId: existingOrder.id,
      cart: existingOrder.items || [],
      totalPrice: Number(existingOrder.totalPrice) || 0,
      shippingCost:
        typeof existingOrder.shippingCost === "number"
          ? existingOrder.shippingCost
          : undefined,
      finalTotal: Number(existingOrder.finalTotal ?? existingOrder.totalPrice) || 0,
      paymentMethodId: existingOrder.paymentMethodId,
      paymentMethodName: existingOrder.paymentMethodName,
      shippingMethodName: existingOrder.shippingMethodName,
      customer: existingOrder.customer,
    });

    if (result.success && !result.skipped) {
      try {
        await upsertServerOrder({
          id: existingOrder.id,
          emailSent: true,
          emailSentAt: new Date().toISOString(),
        });
      } catch (err) {
        console.warn("Aviso al marcar emailSent en orden:", err);
      }
    }

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error general al enviar correos:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
