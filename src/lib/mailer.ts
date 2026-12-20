import nodemailer from "nodemailer";
import { Resend } from "resend";
import { resolveOrderShippingCost } from "@/types";
import { getKamalusoTrackingUrl } from "@/lib/tracking-url";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

export const ADMIN_EMAILS = [
  "kamalusosanjose@gmail.com",
  "martinfernandocedres@gmail.com",
];
export const ADMIN_EMAIL = ADMIN_EMAILS[0];

export interface MpPaymentEmailInfo {
  paymentId?: string;
  payerEmail?: string;
  payerName?: string;
  status?: string;
}

export interface SendOrderEmailsInput {
  orderId?: string;
  cart: any[];
  totalPrice: number;
  shippingCost?: number;
  finalTotal?: number;
  paymentMethodId?: string;
  paymentMethodName?: string;
  shippingMethodName?: string;
  customer?: {
    name?: string;
    phone?: string;
    email?: string;
    department?: string;
    city?: string;
    address?: string;
    observations?: string;
  };
  mpPaymentInfo?: MpPaymentEmailInfo;
}

const getTransporter = () => {
  const user = (process.env.EMAIL_SERVER_USER || "").replace(/^"|"$/g, "").trim();
  const pass = (process.env.EMAIL_SERVER_PASSWORD || "").replace(/^"|"$/g, "").trim();
  if (user && pass) {
    return nodemailer.createTransport({
      service: "gmail",
      auth: {
        user,
        pass,
      },
    });
  }
  return null;
};

const getPaymentInstructionsHTML = (
  methodId: string,
  orderId: string,
  mpPaymentInfo?: MpPaymentEmailInfo
) => {
  const tableBaseStyle =
    "width: 100%; font-size: 13px; color: #4c0519; border-collapse: collapse; table-layout: fixed; margin: 0;";
  const labelStyle =
    "padding: 7px 4px 7px 0; width: 38%; color: #9f1239; font-weight: 700; vertical-align: top; word-break: break-word;";
  const valueStyle =
    "padding: 7px 0 7px 4px; width: 62%; color: #0f172a; vertical-align: top; word-break: break-word;";

  switch (methodId) {
    case "brou":
      return `
        <div style="background-color: #fff1f2; border: 1.5px solid #fecdd3; padding: 18px 16px; border-radius: 16px; margin-top: 18px;">
          <div style="margin-bottom: 10px;">
            <span style="background-color: #be123c; color: #ffffff; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 20px; text-transform: uppercase; letter-spacing: 0.5px; display: inline-block;">Transferencia Bancaria</span>
          </div>
          <h4 style="margin: 0 0 10px 0; color: #881337; font-size: 15px; font-weight: 900;">🏦 Datos para Transferencia BROU:</h4>
          
          <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="${tableBaseStyle}">
            <tr style="border-bottom: 1px dashed #fecdd3;">
              <td class="label-col" style="${labelStyle}">Banco:</td>
              <td class="value-col" style="${valueStyle} font-weight: 600;">BROU (Banco República)</td>
            </tr>
            <tr style="border-bottom: 1px dashed #fecdd3;">
              <td class="label-col" style="${labelStyle}">Tipo de Cuenta:</td>
              <td class="value-col" style="${valueStyle}">Caja de Ahorro en Pesos (UYU)</td>
            </tr>
            <tr style="border-bottom: 1px dashed #fecdd3; background-color: #ffe4e6;">
              <td class="label-col" style="padding: 8px 4px 8px 6px; width: 38%; color: #881337; font-weight: 800; vertical-align: middle;">N° Cuenta Actual:</td>
              <td class="value-col" style="padding: 8px 6px 8px 4px; width: 62%; font-family: monospace, Courier, monospace; font-size: 15px; font-weight: 900; color: #be123c; letter-spacing: 0.5px; vertical-align: middle; word-break: break-all;">001199848-00001</td>
            </tr>
            <tr style="border-bottom: 1px dashed #fecdd3;">
              <td class="label-col" style="${labelStyle}">N° Cuenta Anterior:</td>
              <td class="value-col" style="${valueStyle} font-family: monospace, Courier, monospace; word-break: break-all;">013.0123275</td>
            </tr>
            <tr>
              <td class="label-col" style="${labelStyle}">Titular de Cuenta:</td>
              <td class="value-col" style="${valueStyle} font-weight: 700;">Martín CEDRÉS</td>
            </tr>
          </table>

          <div style="margin-top: 12px; padding: 10px 12px; background-color: #ffffff; border-radius: 10px; border-left: 4px solid #be123c; font-size: 12px; color: #881337; line-height: 1.5;">
            📲 <strong>Paso siguiente:</strong> Realiza la transferencia y envía el comprobante a nuestro WhatsApp <strong>098 615 074</strong> con el número de pedido <strong>#${orderId}</strong> para despachar tu paquete.
          </div>
        </div>
      `;
    case "oca_blue":
      return `
        <div style="background-color: #fff1f2; border: 1.5px solid #fecdd3; padding: 18px 16px; border-radius: 16px; margin-top: 18px;">
          <div style="margin-bottom: 10px;">
            <span style="background-color: #be123c; color: #ffffff; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 20px; text-transform: uppercase; display: inline-block;">Depósito Digital</span>
          </div>
          <h4 style="margin: 0 0 10px 0; color: #881337; font-size: 15px; font-weight: 900;">💳 Datos para Depósito OCA Blue:</h4>
          <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="${tableBaseStyle}">
            <tr style="background-color: #ffe4e6; border-bottom: 1px dashed #fecdd3;">
              <td class="label-col" style="padding: 8px 4px 8px 6px; width: 38%; color: #881337; font-weight: 800; vertical-align: middle;">N° Cuenta OCA Blue:</td>
              <td class="value-col" style="padding: 8px 6px 8px 4px; width: 62%; font-family: monospace, Courier, monospace; font-size: 15px; font-weight: 900; color: #be123c; vertical-align: middle; word-break: break-all;">0216811</td>
            </tr>
            <tr>
              <td class="label-col" style="${labelStyle}">Titular:</td>
              <td class="value-col" style="${valueStyle} font-weight: 700;">Martín Cedrés</td>
            </tr>
          </table>
          <p style="margin: 10px 0 0 0; font-size: 12px; color: #881337; line-height: 1.4;">
            📲 Envía el comprobante de depósito a nuestro WhatsApp <strong>098 615 074</strong> indicando el Pedido <strong>#${orderId}</strong>.
          </p>
        </div>
      `;
    case "prex":
      return `
        <div style="background-color: #fff1f2; border: 1.5px solid #fecdd3; padding: 18px 16px; border-radius: 16px; margin-top: 18px;">
          <div style="margin-bottom: 10px;">
            <span style="background-color: #be123c; color: #ffffff; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 20px; text-transform: uppercase; display: inline-block;">Transferencia Prex</span>
          </div>
          <h4 style="margin: 0 0 10px 0; color: #881337; font-size: 15px; font-weight: 900;">💳 Datos para Transferencia Prex a Prex:</h4>
          <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="${tableBaseStyle}">
            <tr style="background-color: #ffe4e6; border-bottom: 1px dashed #fecdd3;">
              <td class="label-col" style="padding: 8px 4px 8px 6px; width: 38%; color: #881337; font-weight: 800; vertical-align: middle;">N° Cuenta Prex:</td>
              <td class="value-col" style="padding: 8px 6px 8px 4px; width: 62%; font-family: monospace, Courier, monospace; font-size: 15px; font-weight: 900; color: #be123c; vertical-align: middle; word-break: break-all;">1216437</td>
            </tr>
            <tr>
              <td class="label-col" style="${labelStyle}">Titular:</td>
              <td class="value-col" style="${valueStyle} font-weight: 700;">Katherine Silva</td>
            </tr>
          </table>
          <p style="margin: 10px 0 0 0; font-size: 12px; color: #881337; line-height: 1.4;">
            📲 Envía la captura del traspaso a nuestro WhatsApp <strong>098 615 074</strong> indicando el Pedido <strong>#${orderId}</strong>.
          </p>
        </div>
      `;
    case "mi_dinero":
      return `
        <div style="background-color: #fff1f2; border: 1.5px solid #fecdd3; padding: 18px 16px; border-radius: 16px; margin-top: 18px;">
          <div style="margin-bottom: 10px;">
            <span style="background-color: #be123c; color: #ffffff; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 20px; text-transform: uppercase; display: inline-block;">Mi Dinero</span>
          </div>
          <h4 style="margin: 0 0 10px 0; color: #881337; font-size: 15px; font-weight: 900;">💳 Datos para Transferencia Mi Dinero:</h4>
          <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="${tableBaseStyle}">
            <tr style="background-color: #ffe4e6; border-bottom: 1px dashed #fecdd3;">
              <td class="label-col" style="padding: 8px 4px 8px 6px; width: 38%; color: #881337; font-weight: 800; vertical-align: middle;">N° Cuenta Mi Dinero:</td>
              <td class="value-col" style="padding: 8px 6px 8px 4px; width: 62%; font-family: monospace, Courier, monospace; font-size: 15px; font-weight: 900; color: #be123c; vertical-align: middle; word-break: break-all;">7537707</td>
            </tr>
            <tr>
              <td class="label-col" style="${labelStyle}">Titular:</td>
              <td class="value-col" style="${valueStyle} font-weight: 700;">Martín Cedrés</td>
            </tr>
          </table>
          <p style="margin: 10px 0 0 0; font-size: 12px; color: #881337; line-height: 1.4;">
            📲 Envía el comprobante a nuestro WhatsApp <strong>098 615 074</strong> indicando el Pedido <strong>#${orderId}</strong>.
          </p>
        </div>
      `;
    case "abitab":
      return `
        <div style="background-color: #fff1f2; border: 1.5px solid #fecdd3; padding: 18px 16px; border-radius: 16px; margin-top: 18px;">
          <div style="margin-bottom: 10px;">
            <span style="background-color: #be123c; color: #ffffff; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 20px; text-transform: uppercase; display: inline-block;">Giro en Red de Cobranza</span>
          </div>
          <h4 style="margin: 0 0 10px 0; color: #881337; font-size: 15px; font-weight: 900;">📍 Instrucciones para Giro ABITAB:</h4>
          <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="${tableBaseStyle}">
            <tr style="border-bottom: 1px dashed #fecdd3;">
              <td class="label-col" style="${labelStyle}">Beneficiario:</td>
              <td class="value-col" style="${valueStyle} font-weight: 700;">Katherine SILVA</td>
            </tr>
            <tr style="background-color: #ffe4e6;">
              <td class="label-col" style="padding: 8px 4px 8px 6px; width: 38%; color: #881337; font-weight: 800; vertical-align: middle;">Cédula de Identidad:</td>
              <td class="value-col" style="padding: 8px 6px 8px 4px; width: 62%; font-family: monospace, Courier, monospace; font-size: 15px; font-weight: 900; color: #be123c; vertical-align: middle; word-break: break-all;">C.I. 4.798.217-8</td>
            </tr>
          </table>
          <p style="margin: 10px 0 0 0; font-size: 12px; color: #881337; line-height: 1.4;">
            📲 Envía la foto del ticket a nuestro WhatsApp <strong>098 615 074</strong> indicando el Pedido <strong>#${orderId}</strong>.
          </p>
        </div>
      `;
    case "red_pagos":
      return `
        <div style="background-color: #fff1f2; border: 1.5px solid #fecdd3; padding: 18px 16px; border-radius: 16px; margin-top: 18px;">
          <div style="margin-bottom: 10px;">
            <span style="background-color: #be123c; color: #ffffff; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 20px; text-transform: uppercase; display: inline-block;">Giro en Red de Cobranza</span>
          </div>
          <h4 style="margin: 0 0 10px 0; color: #881337; font-size: 15px; font-weight: 900;">📍 Instrucciones para Giro RED PAGOS:</h4>
          <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="${tableBaseStyle}">
            <tr style="border-bottom: 1px dashed #fecdd3;">
              <td class="label-col" style="${labelStyle}">Beneficiario:</td>
              <td class="value-col" style="${valueStyle} font-weight: 700;">Katherine SILVA</td>
            </tr>
            <tr style="background-color: #ffe4e6;">
              <td class="label-col" style="padding: 8px 4px 8px 6px; width: 38%; color: #881337; font-weight: 800; vertical-align: middle;">Cédula de Identidad:</td>
              <td class="value-col" style="padding: 8px 6px 8px 4px; width: 62%; font-family: monospace, Courier, monospace; font-size: 15px; font-weight: 900; color: #be123c; vertical-align: middle; word-break: break-all;">C.I. 4.798.217-8</td>
            </tr>
          </table>
          <p style="margin: 10px 0 0 0; font-size: 12px; color: #881337; line-height: 1.4;">
            📲 Envía la foto del ticket a nuestro WhatsApp <strong>098 615 074</strong> indicando el Pedido <strong>#${orderId}</strong>.
          </p>
        </div>
      `;
    case "efectivo":
      return `
        <div style="background-color: #f0fdf4; border: 1.5px solid #bbf7d0; padding: 18px 16px; border-radius: 16px; margin-top: 18px;">
          <div style="margin-bottom: 8px;">
            <span style="background-color: #16a34a; color: #ffffff; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 20px; text-transform: uppercase; display: inline-block;">Pago Presencial</span>
          </div>
          <h4 style="margin: 0 0 8px 0; color: #166534; font-size: 15px; font-weight: 900;">📍 Pago en Efectivo en Local:</h4>
          <p style="margin: 0; font-size: 13px; color: #14532d; line-height: 1.5;">
            Puedes abonar en efectivo al retirar tu pedido en nuestro taller de San José de Mayo indicando el Pedido <strong>#${orderId}</strong>.
          </p>
        </div>
      `;
    case "mercado_pago_online":
      return `
        <div style="background-color: #f0fdf4; border: 1.5px solid #bbf7d0; padding: 18px 16px; border-radius: 16px; margin-top: 18px;">
          <div style="margin-bottom: 8px;">
            <span style="background-color: #16a34a; color: #ffffff; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 20px; text-transform: uppercase; display: inline-block;">✅ Pago Acreditado • Mercado Pago</span>
          </div>
          <h4 style="margin: 0 0 8px 0; color: #166534; font-size: 15px; font-weight: 900;">💳 Pago Confirmado con Tarjeta (Mercado Pago):</h4>
          <p style="margin: 0; font-size: 13px; color: #14532d; line-height: 1.5;">
            Tu pago fue acreditado satisfactoriamente${
              mpPaymentInfo?.paymentId ? ` (Comprobante MP <strong>#${mpPaymentInfo.paymentId}</strong>)` : ""
            }. Tu pedido ya se encuentra confirmado en nuestro taller para empaque y preparación.
          </p>
        </div>
      `;
    case "otro":
    default:
      return `
        <div style="background-color: #f8fafc; border: 1.5px solid #cbd5e1; padding: 18px 16px; border-radius: 16px; margin-top: 18px;">
          <div style="margin-bottom: 8px;">
            <span style="background-color: #475569; color: #ffffff; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 20px; text-transform: uppercase; display: inline-block;">A Convenir</span>
          </div>
          <h4 style="margin: 0 0 8px 0; color: #1e293b; font-size: 15px; font-weight: 900;">🤝 Pago a Coordinar:</h4>
          <p style="margin: 0; font-size: 13px; color: #334155; line-height: 1.5;">
            Coordinaremos contigo los detalles del pago directamente a través de nuestro WhatsApp <strong>098 615 074</strong> indicando el Pedido <strong>#${orderId}</strong>.
          </p>
        </div>
      `;
  }
};

export async function sendOrderEmails(input: SendOrderEmailsInput) {
  const {
    orderId,
    cart,
    totalPrice,
    shippingCost,
    finalTotal,
    paymentMethodId,
    paymentMethodName,
    shippingMethodName,
    customer,
    mpPaymentInfo,
  } = input;

  const displayOrderId = orderId || `KAM-${Date.now().toString().slice(-6)}`;
  const transporter = getTransporter();

  if (!transporter && !resend) {
    console.warn("Ni SMTP (Nodemailer) ni RESEND_API_KEY están configurados. Notificación por correo omitida.");
    return {
      success: true,
      skipped: true,
      orderId: displayOrderId,
      message: "Email skipped: No mailer provider configured",
    };
  }

  const formattedDate = new Intl.DateTimeFormat("es-UY", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "America/Montevideo",
  }).format(new Date());

  const safeTotalPrice = Number(totalPrice ?? 0);
  const resolvedShippingCost =
    typeof shippingCost === "number" && !Number.isNaN(shippingCost)
      ? shippingCost
      : resolveOrderShippingCost({ shippingMethodName });
  const isMp = paymentMethodId === "mercado_pago_online";
  const mpSurcharge = isMp
    ? parseFloat(((safeTotalPrice + resolvedShippingCost) * 0.1).toFixed(2))
    : 0;
  const computedTotal = Number(
    finalTotal || safeTotalPrice + resolvedShippingCost + mpSurcharge
  );

  let itemsRows = "";
  let adminItemsRows = "";

  if (Array.isArray(cart)) {
    cart.forEach((item: any, index: number) => {
      const unitPrice = Number(item?.product?.price ?? item?.price ?? 0);
      const qty = Number(item?.quantity ?? 1);
      const prodName = item?.product?.name || item?.name || "Insumo Kamaluso";
      const optionsEntries =
        item?.selectedOptions && typeof item.selectedOptions === "object"
          ? Object.entries(item.selectedOptions).filter(([, val]) => Boolean(val))
          : [];
      const optionsHtml =
        optionsEntries.length > 0
          ? `<div style="margin-top: 3px; font-size: 11px; color: #be123c; font-weight: 700;">${optionsEntries
              .map(([k, v]) => `${k}: ${String(v)}`)
              .join(" · ")}</div>`
          : "";
      const itemTotal = (unitPrice * qty).toLocaleString("es-UY");
      const isEven = index % 2 === 0;

      itemsRows += `
        <tr style="background-color: ${isEven ? "#ffffff" : "#fff1f2"}; border-bottom: 1px solid #fecdd3;">
          <td class="product-td" style="padding: 12px 8px; width: 44%; font-size: 13px; color: #0f172a; line-height: 1.4; vertical-align: middle; word-break: break-word;">
            <strong style="color: #4c0519;">${prodName}</strong>
            ${optionsHtml}
          </td>
          <td class="product-td" style="padding: 12px 4px; width: 14%; font-size: 13px; color: #881337; text-align: center; font-weight: 800; vertical-align: middle;">
            ${qty}&nbsp;u.
          </td>
          <td class="product-td" style="padding: 12px 6px; width: 19%; font-size: 12px; color: #475569; text-align: right; vertical-align: middle; white-space: nowrap;">
            $${unitPrice.toLocaleString("es-UY")}
          </td>
          <td class="product-td" style="padding: 12px 8px; width: 23%; font-size: 13px; font-weight: 900; color: #be123c; text-align: right; vertical-align: middle; white-space: nowrap;">
            $${itemTotal}&nbsp;UYU
          </td>
        </tr>
      `;

      adminItemsRows += `
        <tr style="background-color: ${isEven ? "#ffffff" : "#f8fafc"}; border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 12px 10px; width: 50%; font-size: 13px; color: #0f172a; line-height: 1.4; vertical-align: middle; word-break: break-word;">
            <strong style="color: #0f172a;">${prodName}</strong>
            ${optionsHtml}
          </td>
          <td style="padding: 12px 6px; width: 20%; font-size: 13px; color: #be123c; text-align: center; font-weight: 800; vertical-align: middle;">
            ${qty}&nbsp;u.
          </td>
          <td style="padding: 12px 10px; width: 30%; font-size: 13px; font-weight: 800; color: #0f172a; text-align: right; vertical-align: middle; white-space: nowrap;">
            $${itemTotal}&nbsp;UYU
          </td>
        </tr>
      `;
    });
  }

  const isPickup =
    (shippingMethodName || "").toLowerCase().includes("local") ||
    (shippingMethodName || "").toLowerCase().includes("taller") ||
    (customer?.address || "").toLowerCase().includes("local");

  const shippingClarification = isPickup
    ? `📍 <strong>Retiro Presencial:</strong> Te avisaremos por correo o WhatsApp en cuanto tu paquete esté armado y listo para retirar en nuestro local de San José de Mayo sin costo alguno.<br/><br/>⚡ <strong>Tiempo de taller:</strong> Despacho/entrega coordinada en 48h hábiles para pedidos de hasta $2.000 UYU (mayores a consultar según volumen).`
    : resolvedShippingCost > 0
    ? `🚚 <strong>Envío a Domicilio Incluido (+$${resolvedShippingCost} UYU):</strong> El costo de envío a domicilio por <strong>${
        shippingMethodName || "Envío a Domicilio"
      }</strong> ($${resolvedShippingCost} UYU) ya está sumado e incluido en el total de tu pedido. El traslado desde nuestro taller hasta la agencia no tiene costo.<br/><br/>⚡ <strong>Tiempo de taller:</strong> Despacho coordinado en 48h hábiles desde San José de Mayo para pedidos de hasta $2.000 UYU (mayores a consultar según volumen).`
    : `🚚 <strong>Flete de Encomienda:</strong> El traslado desde nuestro taller hasta la agencia no tiene costo. El flete de <strong>${
        shippingMethodName || "DAC / Correo / COTMI"
      }</strong> no suma en la web y queda a cargo del comprador (se abona en agencia al retirar o al recibir).<br/><br/>⚡ <strong>Tiempo de taller:</strong> Despacho coordinado en 48h hábiles desde San José de Mayo para pedidos de hasta $2.000 UYU (mayores a consultar según volumen).`;

  const cityDept =
    customer?.city &&
    customer?.department &&
    customer.city.toLowerCase() === customer.department.toLowerCase()
      ? customer.department
      : [customer?.city, customer?.department].filter(Boolean).join(", ");

  const formattedAddressSummary = [customer?.address, cityDept].filter(Boolean).join(" — ");

  const paymentInstructionsHTML = getPaymentInstructionsHTML(
    paymentMethodId || "",
    displayOrderId,
    mpPaymentInfo
  );

  const waCustomerLink = `https://wa.me/59898615074?text=${encodeURIComponent(
    `Hola Kamaluso, te escribo por el pedido #${displayOrderId} a nombre de ${customer?.name || "cliente"}`
  )}`;

  const customerEmailHtml = `
    <!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
    <html xmlns="http://www.w3.org/1999/xhtml">
    <head>
      <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta http-equiv="X-UA-Compatible" content="IE=edge" />
      <meta name="x-apple-disable-message-reformatting" />
      <meta name="color-scheme" content="light" />
      <meta name="supported-color-schemes" content="light" />
      <title>Confirmación de Pedido #${displayOrderId} - Kamaluso</title>
      <style type="text/css">
        body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
        table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
        table { border-collapse: collapse !important; }
        body { height: 100% !important; margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #fce7f3; }

        @media only screen and (max-width: 620px) {
          .email-outer-table { padding: 6px 4px !important; }
          .email-card { width: 100% !important; max-width: 100% !important; border-radius: 16px !important; }
          .content-padding { padding: 18px 12px !important; }
          .header-padding { padding: 24px 12px 20px 12px !important; }
          .product-th, .product-td { padding: 10px 4px !important; font-size: 11px !important; }
          .mobile-btn { display: block !important; width: 100% !important; max-width: 100% !important; box-sizing: border-box !important; padding: 15px 10px !important; font-size: 13px !important; text-align: center !important; }
          .label-col { width: 38% !important; font-size: 12px !important; }
          .value-col { width: 62% !important; font-size: 12px !important; }
          .total-price { font-size: 21px !important; }
        }
      </style>
    </head>
    <body style="margin: 0; padding: 0; background-color: #fce7f3; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" class="email-outer-table" style="background-color: #fce7f3; width: 100%; margin: 0; padding: 20px 0;">
        <tr>
          <td align="center" style="padding: 0 8px;">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" class="email-card" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 22px; overflow: hidden; border: 2px solid #fecdd3; box-shadow: 0 10px 30px rgba(190, 18, 60, 0.12); margin: 0 auto;">
              <tr>
                <td align="center" class="header-padding" style="background: linear-gradient(135deg, #9f1239 0%, #be123c 45%, #e11d48 100%); background-color: #be123c; padding: 32px 20px 26px 20px; color: #ffffff; text-align: center;">
                  <p style="margin: 0 0 6px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #fecdd3; font-weight: 800;">Fábrica de Papelería Sublimable</p>
                  <h1 style="margin: 0; font-size: 28px; font-weight: 900; letter-spacing: -0.5px; text-shadow: 0 2px 4px rgba(0,0,0,0.15); color: #ffffff;">KAMALUSO</h1>
                  <p style="margin: 4px 0 0 0; font-size: 12px; color: #ffe4e6; font-weight: 500;">San José de Mayo, Uruguay • Envíos a todo el país</p>
                  <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin: 16px auto 0 auto;">
                    <tr>
                      <td align="center" style="background-color: #ffffff; border-radius: 25px; padding: 6px 20px; box-shadow: 0 4px 8px rgba(0,0,0,0.12);">
                        <span style="font-size: 13px; font-weight: 900; color: #be123c; letter-spacing: 0.5px;">PEDIDO #${displayOrderId}</span>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <tr>
                <td class="content-padding" style="padding: 26px 22px;">
                  <p style="font-size: 17px; color: #0f172a; margin-top: 0; margin-bottom: 6px; font-weight: 800;">
                    ¡Hola, ${customer?.name || "Cliente"}! 🎉
                  </p>
                  <p style="font-size: 14px; color: #475569; margin-top: 0; margin-bottom: 22px; line-height: 1.6;">
                    ¡Muchas gracias por elegirnos! ${
                      isMp
                        ? "Tu pago por Mercado Pago fue acreditado y tu pedido ya está registrado en nuestro taller."
                        : "Recibimos tu compra correctamente en nuestro taller."
                    } A continuación te presentamos el <strong>resumen detallado de tus insumos</strong> y los datos de entrega.
                  </p>

                  <div style="background-color: #fff1f2; border: 1.5px solid #fecdd3; border-radius: 16px; padding: 16px; margin-bottom: 22px;">
                    <h3 style="margin: 0 0 12px 0; font-size: 12px; color: #881337; text-transform: uppercase; letter-spacing: 1px; font-weight: 900;">
                      📍 DATOS DE ENTREGA Y DESTINO
                    </h3>
                    <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="font-size: 13px; color: #334155; border-collapse: collapse; table-layout: fixed; margin: 0;">
                      <tr style="border-bottom: 1px dashed #fecdd3;">
                        <td class="label-col" style="padding: 6px 4px 6px 0; width: 36%; font-weight: bold; color: #9f1239; vertical-align: top; word-break: break-word;">Destinatario:</td>
                        <td class="value-col" style="padding: 6px 0 6px 4px; width: 64%; font-weight: 700; color: #0f172a; vertical-align: top; word-break: break-word;">${customer?.name || "-"}</td>
                      </tr>
                      <tr style="border-bottom: 1px dashed #fecdd3;">
                        <td class="label-col" style="padding: 6px 4px 6px 0; width: 36%; font-weight: bold; color: #9f1239; vertical-align: top; word-break: break-word;">Teléfono:</td>
                        <td class="value-col" style="padding: 6px 0 6px 4px; width: 64%; font-weight: 600; color: #0f172a; vertical-align: top; word-break: break-word;">${customer?.phone || "-"}</td>
                      </tr>
                      <tr style="border-bottom: 1px dashed #fecdd3;">
                        <td class="label-col" style="padding: 6px 4px 6px 0; width: 36%; font-weight: bold; color: #9f1239; vertical-align: top; word-break: break-word;">Agencia / Método:</td>
                        <td class="value-col" style="padding: 6px 0 6px 4px; width: 64%; font-weight: 800; color: #be123c; vertical-align: top; word-break: break-word;">${shippingMethodName || "-"}</td>
                      </tr>
                      <tr${customer?.observations && customer.observations.trim() ? ' style="border-bottom: 1px dashed #fecdd3;"' : ""}>
                        <td class="label-col" style="padding: 6px 4px 6px 0; width: 36%; font-weight: bold; color: #9f1239; vertical-align: top; word-break: break-word;">Dirección / Destino:</td>
                        <td class="value-col" style="padding: 6px 0 6px 4px; width: 64%; font-weight: 600; color: #0f172a; vertical-align: top; word-break: break-word;">${formattedAddressSummary || "-"}</td>
                      </tr>
                      ${
                        customer?.observations && customer.observations.trim()
                          ? `
                      <tr>
                        <td class="label-col" style="padding: 6px 4px 6px 0; width: 36%; font-weight: bold; color: #9f1239; vertical-align: top; word-break: break-word;">Observaciones:</td>
                        <td class="value-col" style="padding: 6px 0 6px 4px; width: 64%; font-weight: 700; color: #be123c; vertical-align: top; word-break: break-word;">${customer.observations.trim()}</td>
                      </tr>
                      `
                          : ""
                      }
                    </table>

                    <div style="margin-top: 12px; padding: 10px 12px; background-color: #ffffff; border: 1px solid #fbcfe8; border-radius: 10px; font-size: 12px; color: #881337; line-height: 1.45;">
                      ${shippingClarification}
                    </div>
                  </div>

                  <h3 style="margin: 0 0 10px 0; font-size: 12px; color: #881337; text-transform: uppercase; letter-spacing: 1px; font-weight: 900;">
                    📦 DETALLE DE PRODUCTOS SOLICITADOS
                  </h3>
                  
                  <div style="border: 2px solid #fecdd3; border-radius: 16px; overflow: hidden; margin-bottom: 22px; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04);">
                    <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" class="product-table" style="width: 100%; border-collapse: collapse; table-layout: fixed; margin: 0;">
                      <thead>
                        <tr style="background: linear-gradient(135deg, #be123c 0%, #e11d48 100%); background-color: #be123c; color: #ffffff;">
                          <th class="product-th" style="padding: 10px 8px; width: 44%; font-size: 11px; text-transform: uppercase; font-weight: 800; letter-spacing: 0.5px; text-align: left; vertical-align: middle;">Insumo</th>
                          <th class="product-th" style="padding: 10px 4px; width: 14%; font-size: 11px; text-transform: uppercase; font-weight: 800; text-align: center; vertical-align: middle;">Cant.</th>
                          <th class="product-th" style="padding: 10px 6px; width: 19%; font-size: 11px; text-transform: uppercase; font-weight: 800; text-align: right; vertical-align: middle;">Unitario</th>
                          <th class="product-th" style="padding: 10px 8px; width: 23%; font-size: 11px; text-transform: uppercase; font-weight: 800; text-align: right; vertical-align: middle;">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${itemsRows}
                      </tbody>
                    </table>

                    <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #fff1f2; border-top: 2px solid #fecdd3; width: 100%; margin: 0;">
                      <tr>
                        <td style="padding: 14px 16px 4px 16px; font-size: 13px; color: #64748b; vertical-align: middle;" align="left">
                          Subtotal Insumos:
                        </td>
                        <td style="padding: 14px 16px 4px 16px; font-size: 13px; font-weight: 700; color: #1e293b; vertical-align: middle;" align="right">
                          $${safeTotalPrice.toLocaleString("es-UY")} UYU
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 4px 16px 4px 16px; font-size: 13px; color: #64748b; vertical-align: middle;" align="left">
                          Costo de Envío (${shippingMethodName || "Envío"}):
                        </td>
                        <td style="padding: 4px 16px 4px 16px; font-size: 13px; font-weight: 700; color: ${resolvedShippingCost > 0 ? "#be123c" : "#166534"}; vertical-align: middle;" align="right">
                          ${
                            resolvedShippingCost > 0
                              ? `+$${resolvedShippingCost.toLocaleString("es-UY")} UYU (Incluido)`
                              : isPickup
                              ? "$0 UYU (Retiro gratis en taller)"
                              : "A pagar en destino (a cargo del comprador)"
                          }
                        </td>
                      </tr>
                      ${
                        isMp
                          ? `
                        <tr>
                          <td style="padding: 4px 16px 6px 16px; font-size: 13px; color: #be123c; vertical-align: middle;" align="left">
                            Comisión Mercado Pago (+10%):
                          </td>
                          <td style="padding: 4px 16px 6px 16px; font-size: 13px; font-weight: 700; color: #be123c; vertical-align: middle;" align="right">
                            +$${mpSurcharge.toLocaleString("es-UY")} UYU
                          </td>
                        </tr>
                      `
                          : ""
                      }
                      <tr>
                        <td colspan="2" style="padding: 4px 16px;">
                          <div style="border-top: 1.5px solid #fecdd3; font-size: 0; line-height: 0; height: 1px;">&nbsp;</div>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 16px 14px 16px; font-size: 14px; font-weight: 900; text-transform: uppercase; color: #4c0519; vertical-align: middle;" align="left">
                          Total ${isMp ? "Abonado" : "a Pagar"}:
                        </td>
                        <td style="padding: 6px 16px 14px 16px; vertical-align: middle;" align="right">
                          <span class="total-price" style="font-size: 23px; font-weight: 900; color: #be123c; line-height: 1;">$${computedTotal.toLocaleString("es-UY")}</span>
                          <span style="font-size: 12px; font-weight: 800; color: #881337; margin-left: 2px;">UYU</span>
                        </td>
                      </tr>
                    </table>
                  </div>

                  <div style="margin-bottom: 22px;">
                    <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 6px;">
                      <tr>
                        <td>
                          <p style="margin: 0 0 3px 0; font-size: 13px; color: #881337;">
                            <strong>Medio de Pago Seleccionado:</strong> <span style="color: #be123c; font-weight: 700;">${paymentMethodName || "-"}</span>
                          </p>
                          <p style="margin: 0; font-size: 12px; color: #9f1239;">Fecha del Pedido: ${formattedDate}</p>
                        </td>
                      </tr>
                    </table>

                    ${paymentInstructionsHTML}
                  </div>

                  <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-top: 28px; margin-bottom: 8px;">
                    <tr>
                      <td align="center">
                        <a href="${getKamalusoTrackingUrl(displayOrderId)}" class="mobile-btn" style="background-color: #db2777; color: #ffffff; padding: 14px 26px; text-decoration: none; font-weight: 900; font-size: 14px; border-radius: 14px; display: inline-block; box-shadow: 0 4px 14px rgba(219, 39, 119, 0.30); text-align: center; letter-spacing: 0.3px; max-width: 100%; box-sizing: border-box; margin-bottom: 12px;">
                          📦 Seguir mi pedido en vivo
                        </a>
                        <br />
                        <a href="${waCustomerLink}" class="mobile-btn" style="background-color: #16a34a; color: #ffffff; padding: 16px 28px; text-decoration: none; font-weight: 900; font-size: 14px; border-radius: 14px; display: inline-block; box-shadow: 0 4px 14px rgba(22, 163, 74, 0.35); text-align: center; letter-spacing: 0.3px; max-width: 100%; box-sizing: border-box;">
                          ${isMp ? "📲 SEGUIR ESTADO POR WHATSAPP (098 615 074)" : "📲 ENVIAR COMPROBANTE POR WHATSAPP (098 615 074)"}
                        </a>
                        <p style="margin: 10px 0 0 0; font-size: 12px; color: #64748b; line-height: 1.4;">
                          Atención personalizada directa desde nuestro taller en San José de Mayo.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <tr>
                <td align="center" style="background-color: #fff1f2; padding: 20px 16px; text-align: center; border-top: 2px solid #fecdd3; font-size: 12px; color: #881337;">
                  <p style="margin: 0 0 4px 0; font-weight: 900; color: #881337; font-size: 13px;">KAMALUSO SUBLIMACIÓN URUGUAY</p>
                  <p style="margin: 0 0 6px 0; color: #9f1239; font-size: 12px; line-height: 1.4;">Fabricantes directos de tapas de 350g, agendas, cuadernos y blocks para sublimadores.</p>
                  <p style="margin: 0; font-size: 12px;">
                    <a href="https://www.kamaluso.com" style="color: #be123c; text-decoration: none; font-weight: 800;">www.kamaluso.com</a> • <a href="${getKamalusoTrackingUrl(displayOrderId)}" style="color: #be123c; text-decoration: underline; font-weight: 700;">Seguimiento del pedido</a> • WhatsApp: <strong>098 615 074</strong>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const cleanCustomerPhone = (customer?.phone || "").replace(/[^0-9]/g, "");
  const waPhoneLink = cleanCustomerPhone.startsWith("0")
    ? `598${cleanCustomerPhone.slice(1)}`
    : cleanCustomerPhone.startsWith("598")
    ? cleanCustomerPhone
    : `598${cleanCustomerPhone}`;

  const mpExtraAdminRows =
    isMp && mpPaymentInfo
      ? `
        <tr style="border-bottom: 1px dashed #fecdd3; background-color: #ecfdf5;">
          <td class="label-col" style="padding: 6px 4px 6px 6px; width: 36%; font-weight: bold; color: #065f46; vertical-align: top; word-break: break-word;">Estado Mercado Pago:</td>
          <td class="value-col" style="padding: 6px 6px 6px 4px; width: 64%; font-weight: 900; color: #047857; vertical-align: top; word-break: break-word;">
            ✅ PAGO ACREDITADO ${mpPaymentInfo.paymentId ? `(Op. #${mpPaymentInfo.paymentId})` : ""}
          </td>
        </tr>
        ${
          mpPaymentInfo.payerName || mpPaymentInfo.payerEmail
            ? `
        <tr style="border-bottom: 1px dashed #fecdd3; background-color: #ecfdf5;">
          <td class="label-col" style="padding: 6px 4px 6px 6px; width: 36%; font-weight: bold; color: #065f46; vertical-align: top; word-break: break-word;">Cuenta / Tarjeta MP:</td>
          <td class="value-col" style="padding: 6px 6px 6px 4px; width: 64%; font-weight: 800; color: #0f172a; vertical-align: top; word-break: break-word;">
            ${[mpPaymentInfo.payerName, mpPaymentInfo.payerEmail].filter(Boolean).join(" • ")}
          </td>
        </tr>
        `
            : ""
        }
      `
      : "";

  const adminEmailHtml = `
    <!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
    <html xmlns="http://www.w3.org/1999/xhtml">
    <head>
      <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta http-equiv="X-UA-Compatible" content="IE=edge" />
      <title>Nuevo Pedido #${displayOrderId}</title>
      <style type="text/css">
        body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
        table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
        table { border-collapse: collapse !important; }
        body { height: 100% !important; margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #0f172a; }

        @media only screen and (max-width: 620px) {
          .admin-outer-table { padding: 6px 4px !important; }
          .admin-card { width: 100% !important; max-width: 100% !important; border-radius: 16px !important; }
          .admin-padding { padding: 18px 12px !important; }
          .admin-btn { display: block !important; width: 100% !important; box-sizing: border-box !important; padding: 14px 10px !important; font-size: 13px !important; text-align: center !important; }
        }
      </style>
    </head>
    <body style="margin: 0; padding: 0; background-color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" class="admin-outer-table" style="background-color: #0f172a; width: 100%; margin: 0; padding: 20px 0;">
        <tr>
          <td align="center" style="padding: 0 8px;">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" class="admin-card" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.4); border: 2px solid #334155; margin: 0 auto;">
              <tr>
                <td align="center" style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); background-color: #0f172a; padding: 26px 20px; text-align: center; color: #ffffff; border-bottom: 4px solid #be123c;">
                  <p style="margin: 0 0 4px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #f472b6; font-weight: 800;">Panel de Ventas Kamaluso</p>
                  <h1 style="margin: 0; font-size: 24px; font-weight: 900; color: #ffffff;">${
                    isMp ? "💳 PAGO MP ACREDITADO" : "🛍️ NUEVO PEDIDO"
                  } #${displayOrderId}</h1>
                  <p style="margin: 6px 0 0 0; font-size: 12px; color: #94a3b8;">${formattedDate}</p>
                </td>
              </tr>

              <tr>
                <td class="admin-padding" style="padding: 24px 20px;">
                  <div style="background-color: #fff1f2; border: 1.5px solid #fecdd3; border-radius: 16px; padding: 16px; margin-bottom: 20px;">
                    <h3 style="margin: 0 0 12px 0; font-size: 12px; color: #881337; text-transform: uppercase; letter-spacing: 1px; font-weight: 900;">
                      👤 DATOS DEL CLIENTE / ENVÍO
                    </h3>
                    <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="font-size: 13px; color: #334155; border-collapse: collapse; table-layout: fixed; margin: 0;">
                      <tr style="border-bottom: 1px dashed #fecdd3;">
                        <td class="label-col" style="padding: 6px 4px 6px 0; width: 36%; font-weight: bold; color: #9f1239; vertical-align: top; word-break: break-word;">Nombre/Empresa:</td>
                        <td class="value-col" style="padding: 6px 0 6px 4px; width: 64%; font-weight: 800; color: #0f172a; vertical-align: top; word-break: break-word;">${customer?.name || "-"}</td>
                      </tr>
                      <tr style="border-bottom: 1px dashed #fecdd3;">
                        <td class="label-col" style="padding: 6px 4px 6px 0; width: 36%; font-weight: bold; color: #9f1239; vertical-align: top; word-break: break-word;">Teléfono:</td>
                        <td class="value-col" style="padding: 6px 0 6px 4px; width: 64%; vertical-align: top; word-break: break-word;">
                          <a href="tel:${customer?.phone}" style="color: #be123c; text-decoration: none; font-weight: 800;">${customer?.phone || "-"}</a>
                        </td>
                      </tr>
                      <tr style="border-bottom: 1px dashed #fecdd3;">
                        <td class="label-col" style="padding: 6px 4px 6px 0; width: 36%; font-weight: bold; color: #9f1239; vertical-align: top; word-break: break-word;">Correo:</td>
                        <td class="value-col" style="padding: 6px 0 6px 4px; width: 64%; vertical-align: top; word-break: break-all;">
                          <a href="mailto:${customer?.email}" style="color: #be123c; text-decoration: none; font-weight: 600;">${customer?.email || "-"}</a>
                        </td>
                      </tr>
                      <tr style="border-bottom: 1px dashed #fecdd3;">
                        <td class="label-col" style="padding: 6px 4px 6px 0; width: 36%; font-weight: bold; color: #9f1239; vertical-align: top; word-break: break-word;">Agencia / Método:</td>
                        <td class="value-col" style="padding: 6px 0 6px 4px; width: 64%; font-weight: 800; color: #be123c; vertical-align: top; word-break: break-word;">${shippingMethodName || "-"}</td>
                      </tr>
                      <tr style="border-bottom: 1px dashed #fecdd3;">
                        <td class="label-col" style="padding: 6px 4px 6px 0; width: 36%; font-weight: bold; color: #9f1239; vertical-align: top; word-break: break-word;">Dirección / Destino:</td>
                        <td class="value-col" style="padding: 6px 0 6px 4px; width: 64%; font-weight: 700; color: #0f172a; vertical-align: top; word-break: break-word;">${formattedAddressSummary || "-"}</td>
                      </tr>
                      <tr style="border-bottom: 1px dashed #fecdd3;">
                        <td class="label-col" style="padding: 6px 4px 6px 0; width: 36%; font-weight: bold; color: #9f1239; vertical-align: top; word-break: break-word;">Método de Pago:</td>
                        <td class="value-col" style="padding: 6px 0 6px 4px; width: 64%; font-weight: 800; color: #166534; vertical-align: top; word-break: break-word;">${paymentMethodName || "-"}</td>
                      </tr>
                      ${mpExtraAdminRows}
                      ${
                        customer?.observations && customer.observations.trim()
                          ? `
                      <tr>
                        <td class="label-col" style="padding: 6px 4px 6px 0; width: 36%; font-weight: bold; color: #9f1239; vertical-align: top; word-break: break-word;">Observaciones:</td>
                        <td class="value-col" style="padding: 6px 0 6px 4px; width: 64%; font-weight: 700; color: #be123c; vertical-align: top; word-break: break-word;">${customer.observations.trim()}</td>
                      </tr>
                      `
                          : ""
                      }
                    </table>

                    <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-top: 14px;">
                      <tr>
                        <td align="center">
                          <a href="https://wa.me/${waPhoneLink}?text=${encodeURIComponent(
                            `Hola ${customer?.name || ""}, te contactamos de Kamaluso Sublimación con respecto a tu pedido #${displayOrderId}. Seguí tu pedido aquí: ${getKamalusoTrackingUrl(displayOrderId)}`
                          )}" class="admin-btn" style="background-color: #16a34a; color: #ffffff; padding: 12px 20px; border-radius: 12px; text-decoration: none; font-size: 13px; font-weight: 800; display: inline-block; max-width: 100%; box-sizing: border-box;">
                            💬 Escribir al Cliente por WhatsApp
                          </a>
                          <p style="margin: 8px 0 0 0; font-size: 12px;">
                            <a href="${getKamalusoTrackingUrl(displayOrderId)}" style="color: #be123c; text-decoration: underline; font-weight: 700;">
                              🔗 Abrir página pública de seguimiento
                            </a>
                          </p>
                        </td>
                      </tr>
                    </table>
                  </div>

                  <h3 style="margin: 0 0 10px 0; font-size: 12px; color: #0f172a; text-transform: uppercase; letter-spacing: 1px; font-weight: 800;">
                    📦 PRODUCTOS A EMPACAR
                  </h3>
                  
                  <div style="border: 2px solid #e2e8f0; border-radius: 16px; overflow: hidden; margin-bottom: 20px;">
                    <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse; table-layout: fixed; margin: 0;">
                      <thead>
                        <tr style="background-color: #f1f5f9; text-align: left; border-bottom: 2px solid #e2e8f0;">
                          <th style="padding: 10px 10px; width: 50%; font-size: 11px; color: #475569; text-transform: uppercase; vertical-align: middle;">Insumo</th>
                          <th style="padding: 10px 6px; width: 20%; font-size: 11px; color: #475569; text-transform: uppercase; text-align: center; vertical-align: middle;">Cant.</th>
                          <th style="padding: 10px 10px; width: 30%; font-size: 11px; color: #475569; text-transform: uppercase; text-align: right; vertical-align: middle;">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${adminItemsRows}
                      </tbody>
                    </table>

                    <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #0f172a; border-top: 2px solid #334155; width: 100%; margin: 0;">
                      <tr>
                        <td style="padding: 12px 16px 4px 16px; font-size: 13px; color: #94a3b8; vertical-align: middle;" align="left">
                          Subtotal Insumos:
                        </td>
                        <td style="padding: 12px 16px 4px 16px; font-size: 13px; font-weight: 700; color: #ffffff; vertical-align: middle;" align="right">
                          $${safeTotalPrice.toLocaleString("es-UY")} UYU
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 4px 16px 4px 16px; font-size: 13px; color: #94a3b8; vertical-align: middle;" align="left">
                          Costo de Envío (${shippingMethodName || "Envío"}):
                        </td>
                        <td style="padding: 4px 16px 4px 16px; font-size: 13px; font-weight: 700; color: ${resolvedShippingCost > 0 ? "#f472b6" : "#4ade80"}; vertical-align: middle;" align="right">
                          ${
                            resolvedShippingCost > 0
                              ? `+$${resolvedShippingCost.toLocaleString("es-UY")} UYU (Incluido)`
                              : isPickup
                              ? "$0 UYU (Retiro gratis en taller)"
                              : "A pagar en destino (a cargo del comprador)"
                          }
                        </td>
                      </tr>
                      ${
                        isMp
                          ? `
                        <tr>
                          <td style="padding: 4px 16px 6px 16px; font-size: 13px; color: #f472b6; vertical-align: middle;" align="left">
                            Comisión Mercado Pago (+10%):
                          </td>
                          <td style="padding: 4px 16px 6px 16px; font-size: 13px; font-weight: 700; color: #f472b6; vertical-align: middle;" align="right">
                            +$${mpSurcharge.toLocaleString("es-UY")} UYU
                          </td>
                        </tr>
                      `
                          : ""
                      }
                      <tr>
                        <td colspan="2" style="padding: 4px 16px;">
                          <div style="border-top: 1px solid #334155; font-size: 0; line-height: 0; height: 1px;">&nbsp;</div>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 16px 14px 16px; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #ffffff; vertical-align: middle;" align="left">
                          Total ${isMp ? "Abonado" : "a Pagar"}:
                        </td>
                        <td style="padding: 6px 16px 14px 16px; vertical-align: middle;" align="right">
                          <span style="font-size: 21px; font-weight: 900; color: #f472b6;">$${computedTotal.toLocaleString("es-UY")}</span>
                          <span style="font-size: 12px; font-weight: 800; color: #e2e8f0; margin-left: 2px;">UYU</span>
                        </td>
                      </tr>
                    </table>
                  </div>
                </td>
              </tr>

              <tr>
                <td align="center" style="background-color: #f8fafc; padding: 16px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8;">
                  Kamaluso Sublimación • Sistema de Gestión de Taller
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const fromAddress = process.env.EMAIL_FROM || `Kamaluso Sublimación <${ADMIN_EMAIL}>`;

  // Construir lista de destinatarios del comprador (email del checkout + email de Mercado Pago si es distinto)
  const buyerRecipients = new Set<string>();
  if (customer?.email && customer.email.trim() && customer.email.includes("@")) {
    buyerRecipients.add(customer.email.trim().toLowerCase());
  }
  if (
    mpPaymentInfo?.payerEmail &&
    mpPaymentInfo.payerEmail.trim() &&
    mpPaymentInfo.payerEmail.includes("@") &&
    !mpPaymentInfo.payerEmail.toLowerCase().includes("@mercadolibre.com") &&
    !mpPaymentInfo.payerEmail.toLowerCase().includes("cliente@kamaluso.com")
  ) {
    buyerRecipients.add(mpPaymentInfo.payerEmail.trim().toLowerCase());
  }

  const buyerEmailList = Array.from(buyerRecipients);

  // 1. Enviar correo al COMPRADOR
  if (buyerEmailList.length > 0) {
    const customerSubject = isMp
      ? `¡Pago Confirmado • Pedido #${displayOrderId}! • Kamaluso Sublimación`
      : `¡Confirmación de Pedido #${displayOrderId}! • Kamaluso Sublimación`;

    if (transporter) {
      await transporter
        .sendMail({
          from: fromAddress,
          to: buyerEmailList.join(", "),
          replyTo: ADMIN_EMAIL,
          subject: customerSubject,
          html: customerEmailHtml,
        })
        .catch((e) => console.error("Error enviando mail al comprador (Nodemailer):", e));
    } else if (resend) {
      await resend.emails
        .send({
          from: "Kamaluso Sublimación <onboarding@resend.dev>",
          to: buyerEmailList,
          replyTo: ADMIN_EMAIL,
          subject: customerSubject,
          html: customerEmailHtml,
        })
        .catch((e) => console.error("Error enviando mail al comprador (Resend):", e));
    }
  }

  // 2. Enviar correo a la TIENDA y ADMINISTRACIÓN
  const mpPayerNote =
    isMp &&
    mpPaymentInfo?.payerName &&
    mpPaymentInfo.payerName.trim().toLowerCase() !== (customer?.name || "").trim().toLowerCase()
      ? ` (Pagó MP: ${mpPaymentInfo.payerName.trim()})`
      : "";

  const adminSubject = isMp
    ? `💳 PAGO MP ACREDITADO #${displayOrderId}: ${customer?.name || "Cliente"}${mpPayerNote} ($${computedTotal.toLocaleString("es-UY")} UYU) - ${shippingMethodName || "Envío"}`
    : `🛍️ NUEVO PEDIDO #${displayOrderId}: ${customer?.name || "Cliente"} ($${computedTotal.toLocaleString("es-UY")} UYU) - ${shippingMethodName || "Envío"}`;

  let adminRes = null;
  if (transporter) {
    adminRes = await transporter
      .sendMail({
        from: fromAddress,
        to: ADMIN_EMAILS.join(", "),
        replyTo: buyerEmailList[0] || undefined,
        subject: adminSubject,
        html: adminEmailHtml,
      })
      .catch((e) => console.error("Error enviando mail al admin (Nodemailer):", e));
  } else if (resend) {
    adminRes = await resend.emails
      .send({
        from: "Kamaluso Web <onboarding@resend.dev>",
        to: ADMIN_EMAILS,
        replyTo: buyerEmailList[0] || undefined,
        subject: adminSubject,
        html: adminEmailHtml,
      })
      .catch((e) => console.error("Error enviando mail al admin (Resend):", e));
  }

  return {
    success: true,
    skipped: false,
    orderId: displayOrderId,
    buyerRecipients: buyerEmailList,
    adminRes,
  };
}

export async function sendCustomerOtpEmail(
  email: string,
  code: string,
  customerName?: string
): Promise<{ success: boolean; skipped?: boolean; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const transporter = getTransporter();

  if (!transporter && !resend) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[Customer OTP DEV] Código para ${cleanEmail}: ${code}`);
      return { success: true, skipped: true };
    }
    return {
      success: false,
      error: "El servicio de correo no está configurado en el servidor.",
    };
  }

  const greetingName = customerName?.trim() || "Cliente";
  const fromAddress = process.env.EMAIL_FROM || `Kamaluso Sublimación <${ADMIN_EMAIL}>`;
  const subject = `Tu código de acceso Kamaluso: ${code}`;

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Código de acceso Kamaluso</title>
    </head>
    <body style="margin:0;padding:24px 12px;background-color:#fce7f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
      <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;background-color:#ffffff;border-radius:20px;overflow:hidden;border:2px solid #fecdd3;box-shadow:0 10px 25px rgba(190,18,60,0.1);">
        <tr>
          <td align="center" style="background:linear-gradient(135deg,#9f1239 0%,#be123c 50%,#e11d48 100%);background-color:#be123c;padding:24px 20px;color:#ffffff;">
            <p style="margin:0 0 4px 0;font-size:10px;text-transform:uppercase;letter-spacing:2px;color:#fecdd3;font-weight:800;">Kamaluso Papelería Sublimable</p>
            <h1 style="margin:0;font-size:22px;font-weight:900;color:#ffffff;">Tu código de acceso</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:26px 22px;color:#0f172a;">
            <p style="margin:0 0 10px 0;font-size:15px;font-weight:800;">¡Hola, ${greetingName}!</p>
            <p style="margin:0 0 18px 0;font-size:13px;color:#475569;line-height:1.55;">
              Ingresá este código de 6 dígitos en la web de Kamaluso para ver tu historial de pedidos, repetir compras anteriores y autocompletar tus datos de envío:
            </p>
            <div style="background-color:#fff1f2;border:2px dashed #fda4af;border-radius:16px;padding:18px;text-align:center;margin-bottom:18px;">
              <span style="font-family:monospace,Courier,monospace;font-size:32px;font-weight:900;letter-spacing:8px;color:#be123c;">${code}</span>
            </div>
            <p style="margin:0 0 8px 0;font-size:12px;color:#64748b;line-height:1.5;">
              ⏳ Este código vence en <strong>15 minutos</strong>. Una vez verificado, tu sesión quedará guardada en tu dispositivo por <strong>6 meses</strong>.
            </p>
            <p style="margin:0;font-size:11px;color:#94a3b8;line-height:1.4;">
              Si no solicitaste este ingreso, podés ignorar este correo de forma segura.
            </p>
          </td>
        </tr>
        <tr>
          <td align="center" style="background-color:#fff1f2;padding:14px;border-top:1px solid #fecdd3;font-size:11px;color:#881337;font-weight:700;">
            www.kamaluso.com • San José de Mayo, Uruguay
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  try {
    if (transporter) {
      await transporter.sendMail({
        from: fromAddress,
        to: cleanEmail,
        replyTo: ADMIN_EMAIL,
        subject,
        html,
      });
      return { success: true };
    }

    if (resend) {
      await resend.emails.send({
        from: "Kamaluso Sublimación <onboarding@resend.dev>",
        to: [cleanEmail],
        replyTo: ADMIN_EMAIL,
        subject,
        html,
      });
      return { success: true };
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error enviando código por correo";
    console.error("[Mailer OTP] Error:", msg);
    return { success: false, error: msg };
  }

  return { success: false, error: "No hay proveedor de correo disponible" };
}
