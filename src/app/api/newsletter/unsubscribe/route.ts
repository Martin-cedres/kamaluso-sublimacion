import { NextResponse } from "next/server";
import { addUnsubscribedEmail } from "@/lib/newsletter-server";
import {
  normalizeNewsletterEmail,
  verifyUnsubscribeToken,
} from "@/lib/newsletter-token";

export const dynamic = "force-dynamic";

function renderHtmlPage(title: string, message: string, ok: boolean): string {
  const accent = ok ? "#059669" : "#be123c";
  const badge = ok ? "BAJA CONFIRMADA" : "ENLACE INVÁLIDO";

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${title} | Kamaluso</title>
</head>
<body style="margin:0;padding:24px;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <div style="max-width:460px;width:100%;background:#ffffff;border:1px solid #e2e8f0;border-radius:24px;padding:32px;text-align:center;box-shadow:0 10px 30px rgba(15,23,42,0.06);">
    <div style="display:inline-block;padding:4px 12px;border-radius:999px;background:${accent}18;color:${accent};font-size:11px;font-weight:800;letter-spacing:0.6px;margin-bottom:14px;">
      ${badge}
    </div>
    <h1 style="margin:0 0 12px 0;font-size:22px;font-weight:900;">${title}</h1>
    <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#475569;">${message}</p>
    <a href="https://www.kamaluso.com" style="display:inline-block;padding:12px 24px;background:#db2777;color:#ffffff;text-decoration:none;font-size:13px;font-weight:800;border-radius:12px;">
      Volver a Kamaluso
    </a>
  </div>
</body>
</html>`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = normalizeNewsletterEmail(searchParams.get("email") || "");
  const token = (searchParams.get("token") || "").trim();

  if (!email || !token || !verifyUnsubscribeToken(email, token)) {
    return new NextResponse(
      renderHtmlPage(
        "No pudimos procesar la baja",
        "El enlace de desuscripción es inválido o está incompleto. Si querés dejar de recibir novedades, respondé cualquier correo o escribinos por WhatsApp.",
        false
      ),
      {
        status: 400,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }
    );
  }

  try {
    await addUnsubscribedEmail(email);
    return new NextResponse(
      renderHtmlPage(
        "Te diste de baja correctamente",
        `El correo ${email} fue removido de nuestra lista de novedades y promociones. Seguirás recibiendo únicamente avisos de tus pedidos confirmados.`,
        true
      ),
      {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }
    );
  } catch {
    return new NextResponse(
      renderHtmlPage(
        "Error temporal",
        "Ocurrió un problema al registrar tu baja. Por favor intentá nuevamente en unos minutos.",
        false
      ),
      {
        status: 500,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }
    );
  }
}
