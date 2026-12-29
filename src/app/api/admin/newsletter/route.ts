import { NextResponse } from "next/server";
import {
  getAdminSessionFromRequest,
  unauthorizedAdminResponse,
} from "@/lib/admin-auth-server";
import {
  getNewsletterAudience,
  getNewsletterCampaigns,
  saveNewsletterCampaign,
  NewsletterCampaignRecord,
  NewsletterSendPayload,
} from "@/lib/newsletter-server";
import {
  getResendFromAddress,
  isResendConfigured,
  sendNewsletterWithResend,
} from "@/lib/newsletter-mailer";
import { getServerShippingConfig } from "@/lib/shipping-config-server";
import { normalizeNewsletterEmail } from "@/lib/newsletter-token";

export const dynamic = "force-dynamic";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface NewsletterPostBody extends Partial<NewsletterSendPayload> {
  mode?: "test" | "send";
  testEmail?: string;
}

function getBaseUrl(request: Request): string {
  const configured = (process.env.NEXT_PUBLIC_BASE_URL || "").trim();
  if (configured && configured.startsWith("http")) {
    return configured.replace(/\/+$/, "");
  }
  const host = request.headers.get("host") || "www.kamaluso.com";
  const isLocal = host.includes("localhost") || host.includes("127.0.0.1");
  return `${isLocal ? "http" : "https"}://${host}`;
}

export async function GET(request: Request) {
  if (!getAdminSessionFromRequest(request)) {
    return unauthorizedAdminResponse();
  }

  try {
    const [{ subscribers, unsubscribedCount }, campaigns] = await Promise.all([
      getNewsletterAudience(),
      getNewsletterCampaigns(),
    ]);

    return NextResponse.json(
      {
        resendConfigured: isResendConfigured(),
        fromAddress: getResendFromAddress(),
        totalSubscribers: subscribers.length,
        unsubscribedCount,
        subscribersPreview: subscribers.slice(0, 100),
        campaigns,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Error al cargar audiencia de correos";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!getAdminSessionFromRequest(request)) {
    return unauthorizedAdminResponse();
  }

  let body: NewsletterPostBody;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Payload inválido." }, { status: 400 });
    }
    body = parsed as NewsletterPostBody;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  if (!isResendConfigured()) {
    return NextResponse.json(
      {
        error:
          "Resend no está configurado todavía. Agregá RESEND_API_KEY (y opcionalmente RESEND_FROM) en las variables de entorno de Vercel o en .env.local.",
      },
      { status: 400 }
    );
  }

  const subject = String(body.subject || "").trim();
  const title = String(body.title || "").trim();
  const messageBody = String(body.body || "").trim();
  const preheader = String(body.preheader || "").trim();
  const ctaText = String(body.ctaText || "").trim();
  const ctaUrl = String(body.ctaUrl || "").trim();
  const includeShippingPromo = Boolean(body.includeShippingPromo);
  const mode = body.mode === "send" ? "send" : "test";

  if (!subject || !title || !messageBody) {
    return NextResponse.json(
      { error: "Completá asunto, título y mensaje antes de enviar." },
      { status: 400 }
    );
  }

  const payload: NewsletterSendPayload = {
    subject,
    title,
    preheader: preheader || undefined,
    body: messageBody,
    ctaText: ctaText || undefined,
    ctaUrl: ctaUrl || undefined,
    includeShippingPromo,
  };

  try {
    const shippingConfig = await getServerShippingConfig(true);
    const baseUrl = getBaseUrl(request);

    if (mode === "test") {
      const testEmail = normalizeNewsletterEmail(body.testEmail || "");
      if (!EMAIL_REGEX.test(testEmail)) {
        return NextResponse.json(
          { error: "Ingresá un correo de prueba válido." },
          { status: 400 }
        );
      }

      const result = await sendNewsletterWithResend({
        recipients: [{ email: testEmail, name: "Equipo Kamaluso", source: "customer" }],
        payload: { ...payload, subject: `[PRUEBA] ${subject}` },
        shippingConfig,
        baseUrl,
      });

      if (result.failedCount > 0) {
        return NextResponse.json(
          {
            error:
              result.errors[0] ||
              "Resend no pudo entregar el correo de prueba.",
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        mode: "test",
        sentCount: result.sentCount,
        failedCount: result.failedCount,
        testEmail,
      });
    }

    // Envío real a toda la audiencia activa
    const { subscribers } = await getNewsletterAudience();
    if (subscribers.length === 0) {
      return NextResponse.json(
        { error: "No hay suscriptores activos para enviar la campaña." },
        { status: 400 }
      );
    }

    const result = await sendNewsletterWithResend({
      recipients: subscribers,
      payload,
      shippingConfig,
      baseUrl,
    });

    const record: NewsletterCampaignRecord = {
      id: `CMP-${Date.now()}`,
      sentAt: new Date().toISOString(),
      subject,
      title,
      preheader: preheader || undefined,
      ctaText: ctaText || undefined,
      ctaUrl: ctaUrl || undefined,
      includeShippingPromo,
      totalRecipients: subscribers.length,
      sentCount: result.sentCount,
      failedCount: result.failedCount,
      errors: result.errors.length > 0 ? result.errors.slice(0, 5) : undefined,
    };

    const campaigns = await saveNewsletterCampaign(record);

    return NextResponse.json({
      ok: true,
      mode: "send",
      sentCount: result.sentCount,
      failedCount: result.failedCount,
      errors: result.errors,
      campaign: record,
      campaigns,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al enviar con Resend";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
