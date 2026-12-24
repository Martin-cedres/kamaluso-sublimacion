import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  getAdminSessionFromRequest,
  unauthorizedAdminResponse,
} from "@/lib/admin-auth-server";
import { sanitizeSiteNotice } from "@/lib/site-notice";
import {
  getServerSiteNotice,
  saveServerSiteNotice,
} from "@/lib/site-notice-server";
import { SiteNoticeConfig } from "@/types";

export const dynamic = "force-dynamic";

type UpdateSiteNoticePayload = Partial<SiteNoticeConfig> & {
  resetDismissals?: boolean;
};

function isPlainObject(value: unknown): value is UpdateSiteNoticePayload {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET(request: Request) {
  try {
    const fresh = new URL(request.url).searchParams.get("fresh") === "1";
    const notice = await getServerSiteNotice(fresh);

    return NextResponse.json(notice, {
      headers: {
        "Cache-Control": fresh
          ? "no-store"
          : "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.warn("Error en GET /api/site-notice:", error);
    const message =
      error instanceof Error ? error.message : "Error al obtener el aviso";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!getAdminSessionFromRequest(request)) {
    return unauthorizedAdminResponse();
  }

  let body: UpdateSiteNoticePayload;
  try {
    const parsed: unknown = await request.json();
    if (!isPlainObject(parsed)) {
      return NextResponse.json(
        { error: "Payload inválido para el aviso del sitio." },
        { status: 400 }
      );
    }
    body = parsed;
  } catch {
    return NextResponse.json(
      { error: "JSON inválido en el cuerpo de la solicitud." },
      { status: 400 }
    );
  }

  try {
    const current = await getServerSiteNotice(true);
    const sanitized = sanitizeSiteNotice(body, current);

    const shouldBumpVersion =
      body.resetDismissals === true || (!current.enabled && sanitized.enabled);

    const nextConfig: SiteNoticeConfig = {
      ...sanitized,
      version: shouldBumpVersion ? current.version + 1 : sanitized.version,
      updatedAt: new Date().toISOString(),
    };

    const { notice, storage } = await saveServerSiteNotice(nextConfig);

    try {
      revalidateTag("site-notice");
      revalidatePath("/", "layout");
    } catch (revalErr) {
      console.warn("Error revalidando caché de site-notice:", revalErr);
    }

    return NextResponse.json({ ok: true, notice, storage });
  } catch (error) {
    console.error("Error en PUT /api/site-notice:", error);
    const message =
      error instanceof Error ? error.message : "Error al guardar el aviso";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
