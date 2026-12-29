import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  getAdminSessionFromRequest,
  unauthorizedAdminResponse,
} from "@/lib/admin-auth-server";
import { notifyIndexNow } from "@/lib/indexnow";
import sitemap from "@/app/sitemap";

function hasValidRevalidationSecret(request: Request): boolean {
  const configuredSecret = process.env.REVALIDATION_SECRET?.trim();
  const providedSecret = request.headers.get("x-revalidation-secret")?.trim();

  if (!configuredSecret || !providedSecret) {
    return false;
  }

  const expectedHash = crypto
    .createHash("sha256")
    .update(configuredSecret, "utf8")
    .digest();
  const providedHash = crypto
    .createHash("sha256")
    .update(providedSecret, "utf8")
    .digest();

  return crypto.timingSafeEqual(expectedHash, providedHash);
}

interface IndexNowRequestBody {
  urls?: unknown;
}

export async function POST(request: Request) {
  const session = getAdminSessionFromRequest(request);
  if (!session && !hasValidRevalidationSecret(request)) {
    return unauthorizedAdminResponse();
  }

  let body: IndexNowRequestBody = {};
  try {
    const parsed = (await request.json()) as unknown;
    if (parsed && typeof parsed === "object") {
      body = parsed as IndexNowRequestBody;
    }
  } catch {
    body = {};
  }

  let urls: string[] = [];
  if (Array.isArray(body.urls)) {
    urls = body.urls.filter((u): u is string => typeof u === "string");
  }

  if (urls.length === 0) {
    const entries = await sitemap();
    urls = entries.map((entry) => entry.url);
  }

  const result = await notifyIndexNow(urls);
  return NextResponse.json(result, {
    status: result.ok ? 200 : result.status >= 400 ? result.status : 502,
  });
}
