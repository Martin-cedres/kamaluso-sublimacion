import fs from "fs";
import path from "path";
import { put } from "@vercel/blob";
import { ShippingConfig } from "@/types";
import {
  DEFAULT_SHIPPING_CONFIG,
  DIRECT_BLOB_SHIPPING_CONFIG_URL,
  sanitizeShippingConfig,
} from "@/lib/shipping-config";

const BLOB_SHIPPING_CONFIG_FILENAME = "data/shipping-config.json";
const LOCAL_SHIPPING_CONFIG_PATH = path.join(
  process.cwd(),
  "data",
  "shipping-config.json"
);
const CACHE_TTL_MS = 3_600_000;

interface ShippingConfigCache {
  config: ShippingConfig;
  lastFetched: number;
}

declare global {
  var __kamaluso_shipping_config_cache__: ShippingConfigCache | undefined;
}

function isPlainObject(value: unknown): value is Partial<ShippingConfig> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readLocalShippingConfigFile(): ShippingConfig | null {
  try {
    if (!fs.existsSync(LOCAL_SHIPPING_CONFIG_PATH)) {
      return null;
    }
    const raw = fs.readFileSync(LOCAL_SHIPPING_CONFIG_PATH, "utf-8");
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      return null;
    }
    return sanitizeShippingConfig(parsed);
  } catch {
    return null;
  }
}

function writeLocalShippingConfigFile(config: ShippingConfig): void {
  try {
    const dir = path.dirname(LOCAL_SHIPPING_CONFIG_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(
      LOCAL_SHIPPING_CONFIG_PATH,
      JSON.stringify(config, null, 2),
      "utf-8"
    );
  } catch {
    // Normal en entornos serverless con sistema de archivos de solo lectura
  }
}

function setMemoryCache(config: ShippingConfig): void {
  globalThis.__kamaluso_shipping_config_cache__ = {
    config,
    lastFetched: Date.now(),
  };
}

export async function getServerShippingConfig(
  forceFresh = false
): Promise<ShippingConfig> {
  const now = Date.now();
  const cached = globalThis.__kamaluso_shipping_config_cache__;

  if (!forceFresh && cached && now - cached.lastFetched < CACHE_TTL_MS) {
    return cached.config;
  }

  const hasBlobToken = Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
  if (!hasBlobToken) {
    const localConfig = readLocalShippingConfigFile();
    if (localConfig) {
      setMemoryCache(localConfig);
      return localConfig;
    }
  }

  try {
    const res = forceFresh
      ? await fetch(`${DIRECT_BLOB_SHIPPING_CONFIG_URL}?t=${now}`, {
          cache: "no-store",
        })
      : await fetch(DIRECT_BLOB_SHIPPING_CONFIG_URL, {
          next: { revalidate: 86400, tags: ["shipping-config"] },
        });

    if (res.ok) {
      const parsed: unknown = await res.json();
      if (isPlainObject(parsed)) {
        const sanitized = sanitizeShippingConfig(parsed);
        setMemoryCache(sanitized);
        return sanitized;
      }
    }
  } catch (error) {
    console.warn(
      "Fetch de shipping-config en Blob falló, usando fallback:",
      error
    );
  }

  const fallback = readLocalShippingConfigFile() ?? DEFAULT_SHIPPING_CONFIG;
  setMemoryCache(fallback);
  return fallback;
}

export async function saveServerShippingConfig(
  config: ShippingConfig
): Promise<{ config: ShippingConfig; storage: "blob" | "local" }> {
  const sanitized = sanitizeShippingConfig({
    ...config,
    updatedAt: new Date().toISOString(),
  });
  let storage: "blob" | "local" = "local";

  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    await put(
      BLOB_SHIPPING_CONFIG_FILENAME,
      JSON.stringify(sanitized, null, 2),
      {
        access: "public",
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: 60,
        contentType: "application/json",
      }
    );
    storage = "blob";
  }

  writeLocalShippingConfigFile(sanitized);
  setMemoryCache(sanitized);

  return { config: sanitized, storage };
}
