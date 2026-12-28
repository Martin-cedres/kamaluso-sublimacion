import { Product } from "@/types";
import { ensureCompleteCatalog, INITIAL_PRODUCTS } from "@/lib/products";

const DIRECT_BLOB_PRODUCTS_URL =
  "https://ek73dobkmkhaebws.public.blob.vercel-storage.com/data/products.json";

declare global {
  var __kamaluso_products_cache__:
    | {
        products: Product[];
        blobUrl: string | null;
        lastFetched: number;
      }
    | undefined;
  var __kamaluso_rate_limit_map__: Map<string, number[]> | undefined;
}

if (!globalThis.__kamaluso_rate_limit_map__) {
  globalThis.__kamaluso_rate_limit_map__ = new Map<string, number[]>();
}

export function getClientIpFromRequest(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp && realIp.trim()) {
    return realIp.trim();
  }
  return "unknown";
}

export function isIpRateLimited(
  ip: string,
  bucket: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const store = globalThis.__kamaluso_rate_limit_map__!;
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (store.get(key) || []).filter((ts) => ts > cutoff);
  if (timestamps.length >= maxRequests) {
    store.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  store.set(key, timestamps);
  return false;
}

const BLOCKED_DUMMY_PHONES = new Set([
  "099123456",
  "098123456",
  "099000000",
  "099111111",
  "12345678",
  "123456789",
  "012345678",
  "0123456789",
  "00000000",
  "000000000",
  "99999999",
  "999999999",
]);

export function isDummyPhone(phone: string): boolean {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 8) return true;
  if (BLOCKED_DUMMY_PHONES.has(digits)) return true;
  if (/^(\d)\1{7,}$/.test(digits)) return true;
  return false;
}

export function isPlaceholderAddress(address: string): boolean {
  const normalized = String(address || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  return (
    normalized === "av. 18 de julio 1234" ||
    normalized === "av 18 de julio 1234" ||
    normalized === "18 de julio 1234" ||
    normalized === "av. 18 de julio 1234 apto 201" ||
    normalized === "av 18 de julio 1234 apto 201"
  );
}

export async function loadServerCatalog(): Promise<Product[]> {
  const cache = globalThis.__kamaluso_products_cache__;
  const now = Date.now();
  if (cache && cache.products.length > 1 && now - cache.lastFetched < 300_000) {
    return cache.products;
  }

  const targetUrl = cache?.blobUrl || DIRECT_BLOB_PRODUCTS_URL;
  try {
    const res = await fetch(targetUrl, { next: { revalidate: 300, tags: ["products"] } });
    if (res.ok) {
      const cloudProducts = await res.json();
      if (Array.isArray(cloudProducts) && cloudProducts.length > 0) {
        const complete = ensureCompleteCatalog(cloudProducts);
        globalThis.__kamaluso_products_cache__ = {
          products: complete,
          blobUrl: targetUrl,
          lastFetched: now,
        };
        return complete;
      }
    }
  } catch (err) {
    console.warn("[checkout-security] Fallback a catálogo local:", err);
  }

  return ensureCompleteCatalog(cache?.products?.length ? cache.products : INITIAL_PRODUCTS);
}
