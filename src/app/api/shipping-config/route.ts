import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  getAdminSessionFromRequest,
  unauthorizedAdminResponse,
} from "@/lib/admin-auth-server";
import { sanitizeShippingConfig } from "@/lib/shipping-config";
import {
  getServerShippingConfig,
  saveServerShippingConfig,
} from "@/lib/shipping-config-server";
import { ShippingConfig } from "@/types";

export const dynamic = "force-dynamic";

function isPlainObject(value: unknown): value is Partial<ShippingConfig> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET(request: Request) {
  try {
    const fresh = new URL(request.url).searchParams.get("fresh") === "1";
    const config = await getServerShippingConfig(fresh);

    return NextResponse.json(config, {
      headers: {
        "Cache-Control": fresh
          ? "no-store"
          : "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.warn("Error en GET /api/shipping-config:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Error al obtener configuración de envíos";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!getAdminSessionFromRequest(request)) {
    return unauthorizedAdminResponse();
  }

  let body: Partial<ShippingConfig>;
  try {
    const parsed: unknown = await request.json();
    if (!isPlainObject(parsed)) {
      return NextResponse.json(
        { error: "Payload inválido para configuración de envíos." },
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
    const current = await getServerShippingConfig(true);
    const nextConfig = sanitizeShippingConfig(
      {
        ...body,
        updatedAt: new Date().toISOString(),
      },
      current
    );

    const { config, storage } = await saveServerShippingConfig(nextConfig);

    try {
      revalidateTag("shipping-config");
      revalidatePath("/", "layout");
    } catch (revalErr) {
      console.warn("Error revalidando caché de shipping-config:", revalErr);
    }

    return NextResponse.json({ ok: true, config, storage });
  } catch (error) {
    console.error("Error en PUT /api/shipping-config:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Error al guardar configuración de envíos";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
