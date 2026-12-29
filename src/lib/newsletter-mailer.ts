import { Resend } from "resend";
import { ShippingConfig } from "@/types";
import {
  NewsletterRecipient,
  NewsletterSendPayload,
} from "@/lib/newsletter-server";
import { createUnsubscribeToken } from "@/lib/newsletter-token";

const RESEND_BATCH_SIZE = 50;

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export function getResendFromAddress(): string {
  const from =
    process.env.RESEND_FROM?.trim() ||
    process.env.EMAIL_FROM?.trim() ||
    "Kamaluso Sublimación <onboarding@resend.dev>";
  return from.replace(/^"|"$/g, "").trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function firstName(fullName?: string): string {
  const cleaned = (fullName || "").trim();
  if (!cleaned) return "";
  const first = cleaned.split(/\s+/)[0];
  if (!first || first.toLowerCase() === "cliente") return "";
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

export function buildNewsletterHtml(params: {
  title: string;
  preheader?: string;
  body: string;
  ctaText?: string;
  ctaUrl?: string;
  includeShippingPromo?: boolean;
  shippingConfig: ShippingConfig;
  unsubscribeUrl: string;
  recipientName?: string;
}): string {
  const greetingName = firstName(params.recipientName);
  const greetingHtml = greetingName
    ? `<p style="margin:0 0 14px 0;font-size:15px;color:#0f172a;font-weight:700;">¡Hola ${escapeHtml(greetingName)}!</p>`
    : `<p style="margin:0 0 14px 0;font-size:15px;color:#0f172a;font-weight:700;">¡Hola!</p>`;

  const bodyHtml = params.body
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map(
      (paragraph) =>
        `<p style="margin:0 0 14px 0;font-size:14.5px;line-height:1.65;color:#334155;">${escapeHtml(paragraph).replace(/\n/g, "<br/>")}</p>`
    )
    .join("");

  const shippingBlock = params.includeShippingPromo
    ? `
      <div style="margin:22px 0;padding:16px 18px;border-radius:16px;background:linear-gradient(135deg,#fff1f2 0%,#ecfdf5 100%);border:1.5px solid #fecdd3;">
        <div style="font-size:11px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;color:#be123c;margin-bottom:6px;">
          Beneficio activo · Correo Uruguayo
        </div>
        <div style="font-size:16px;font-weight:900;color:#0f172a;margin-bottom:6px;">
          Precio único $${params.shippingConfig.correoFlatPrice.toLocaleString("es-UY")} UYU${
            params.shippingConfig.correoFreeShippingEnabled
              ? ` · ¡ENVÍO GRATIS desde $${params.shippingConfig.correoFreeShippingThreshold.toLocaleString("es-UY")}!`
              : ""
          }
        </div>
        <div style="font-size:13px;color:#334155;line-height:1.5;">
          Válido tanto para <strong>envío a domicilio</strong> como para <strong>retiro en agencia</strong> en todo el país. Se calcula automáticamente en el carrito y el checkout.
        </div>
      </div>
    `
    : "";

  const ctaUrl = (params.ctaUrl || "").trim();
  const ctaText = (params.ctaText || "").trim();
  const safeCtaUrl =
    ctaUrl && (ctaUrl.startsWith("https://") || ctaUrl.startsWith("http://"))
      ? ctaUrl
      : "https://www.kamaluso.com";

  const ctaHtml = ctaText
    ? `
      <div style="margin:26px 0 8px 0;text-align:center;">
        <a href="${escapeHtml(safeCtaUrl)}" target="_blank" style="display:inline-block;padding:14px 28px;background-color:#db2777;color:#ffffff;text-decoration:none;font-size:14px;font-weight:800;border-radius:12px;letter-spacing:0.2px;">
          ${escapeHtml(ctaText)}
        </a>
      </div>
    `
    : "";

  const preheaderText = (params.preheader || params.title || "").trim();

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escapeHtml(params.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
    ${escapeHtml(preheaderText)}
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background-color:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
          <tr>
            <td style="background-color:#0f172a;padding:22px 28px;text-align:center;">
              <div style="font-size:20px;font-weight:900;color:#ffffff;letter-spacing:0.4px;">
                KAMALUSO
              </div>
              <div style="font-size:11px;font-weight:600;color:#f9a8d4;letter-spacing:1.2px;text-transform:uppercase;margin-top:3px;">
                Papelería Sublimable · San José de Mayo, Uruguay
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 26px 24px 26px;">
              <h1 style="margin:0 0 18px 0;font-size:22px;line-height:1.25;font-weight:900;color:#0f172a;">
                ${escapeHtml(params.title)}
              </h1>
              ${greetingHtml}
              ${bodyHtml}
              ${shippingBlock}
              ${ctaHtml}
              <p style="margin:24px 0 0 0;font-size:13px;color:#64748b;line-height:1.5;">
                Cualquier duda escribinos por WhatsApp o respondé este correo.<br/>
                <strong style="color:#0f172a;">Equipo Kamaluso Sublimación</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f1f5f9;padding:18px 26px;text-align:center;border-top:1px solid #e2e8f0;">
              <div style="font-size:11.5px;color:#64748b;line-height:1.55;">
                Recibís este correo porque compraste o te registraste en
                <a href="https://www.kamaluso.com" style="color:#be123c;text-decoration:none;font-weight:700;">www.kamaluso.com</a>.<br/>
                Si preferís no recibir más novedades o promociones,
                <a href="${escapeHtml(params.unsubscribeUrl)}" style="color:#475569;text-decoration:underline;font-weight:600;">date de baja aquí</a>.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendNewsletterWithResend(params: {
  recipients: NewsletterRecipient[];
  payload: NewsletterSendPayload;
  shippingConfig: ShippingConfig;
  baseUrl: string;
}): Promise<{ sentCount: number; failedCount: number; errors: string[] }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "RESEND_API_KEY no está configurada. Agregala en las variables de entorno de Vercel (y en .env.local si probás local)."
    );
  }

  const resend = new Resend(apiKey);
  const fromAddress = getResendFromAddress();
  const cleanBaseUrl = params.baseUrl.replace(/\/+$/, "");

  const messages = params.recipients.map((recipient) => {
    const token = createUnsubscribeToken(recipient.email);
    const unsubscribeUrl = `${cleanBaseUrl}/api/newsletter/unsubscribe?email=${encodeURIComponent(
      recipient.email
    )}&token=${encodeURIComponent(token)}`;

    const html = buildNewsletterHtml({
      title: params.payload.title,
      preheader: params.payload.preheader,
      body: params.payload.body,
      ctaText: params.payload.ctaText,
      ctaUrl: params.payload.ctaUrl,
      includeShippingPromo: Boolean(params.payload.includeShippingPromo),
      shippingConfig: params.shippingConfig,
      unsubscribeUrl,
      recipientName: recipient.name,
    });

    const textLines = [
      params.payload.title,
      "",
      params.payload.body,
      ...(params.payload.includeShippingPromo
        ? [
            "",
            `Correo Uruguayo: precio único $${params.shippingConfig.correoFlatPrice} UYU${
              params.shippingConfig.correoFreeShippingEnabled
                ? ` — ¡ENVÍO GRATIS desde $${params.shippingConfig.correoFreeShippingThreshold} UYU!`
                : ""
            } (Domicilio y Agencia).`,
          ]
        : []),
      ...(params.payload.ctaText && params.payload.ctaUrl
        ? ["", `${params.payload.ctaText}: ${params.payload.ctaUrl}`]
        : []),
      "",
      `Para dejar de recibir novedades: ${unsubscribeUrl}`,
    ];

    return {
      from: fromAddress,
      to: recipient.email,
      subject: params.payload.subject,
      html,
      text: textLines.join("\n"),
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
      },
    };
  });

  if (messages.length === 1) {
    const { error } = await resend.emails.send(messages[0]);
    if (error) {
      return {
        sentCount: 0,
        failedCount: 1,
        errors: [error.message || "Error al enviar con Resend"],
      };
    }
    return { sentCount: 1, failedCount: 0, errors: [] };
  }

  let sentCount = 0;
  let failedCount = 0;
  const errors: string[] = [];

  for (let i = 0; i < messages.length; i += RESEND_BATCH_SIZE) {
    const chunk = messages.slice(i, i + RESEND_BATCH_SIZE);
    try {
      const { error } = await resend.batch.send(chunk);
      if (error) {
        failedCount += chunk.length;
        errors.push(error.message || "Error en lote de Resend");
      } else {
        sentCount += chunk.length;
      }
    } catch (err) {
      failedCount += chunk.length;
      errors.push(err instanceof Error ? err.message : "Error inesperado en Resend");
    }
  }

  return { sentCount, failedCount, errors };
}
