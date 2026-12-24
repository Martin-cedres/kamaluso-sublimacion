import fs from "fs";
import path from "path";
import { put } from "@vercel/blob";
import { SiteNoticeConfig } from "@/types";
import {
  DEFAULT_SITE_NOTICE,
  DIRECT_BLOB_SITE_NOTICE_URL,
  sanitizeSiteNotice,
} from "@/lib/site-notice";

const BLOB_SITE_NOTICE_FILENAME = "data/site-notice.json";
const LOCAL_SITE_NOTICE_PATH = path.join(
  process.cwd(),
  "data",
  "site-notice.json"
);
const CACHE_TTL_MS = 3_600_000;

interface SiteNoticeCache {
  notice: SiteNoticeConfig;
  lastFetched: number;
}

declare global {
  var __kamaluso_site_notice_cache__: SiteNoticeCache | undefined;
}

function isPlainObject(value: unknown): value is Partial<SiteNoticeConfig> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readLocalSiteNoticeFile(): SiteNoticeConfig | null {
  try {
    if (!fs.existsSync(LOCAL_SITE_NOTICE_PATH)) {
      return null;
    }
    const raw = fs.readFileSync(LOCAL_SITE_NOTICE_PATH, "utf-8");
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      return null;
    }
    return sanitizeSiteNotice(parsed);
  } catch {
    return null;
  }
}

function writeLocalSiteNoticeFile(notice: SiteNoticeConfig): void {
  try {
    const dir = path.dirname(LOCAL_SITE_NOTICE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(
      LOCAL_SITE_NOTICE_PATH,
      JSON.stringify(notice, null, 2),
      "utf-8"
    );
  } catch {
    // Normal en entornos serverless con sistema de archivos de solo lectura
  }
}

function setMemoryCache(notice: SiteNoticeConfig): void {
  globalThis.__kamaluso_site_notice_cache__ = {
    notice,
    lastFetched: Date.now(),
  };
}

export async function getServerSiteNotice(
  forceFresh = false
): Promise<SiteNoticeConfig> {
  const now = Date.now();
  const cached = globalThis.__kamaluso_site_notice_cache__;

  if (!forceFresh && cached && now - cached.lastFetched < CACHE_TTL_MS) {
    return cached.notice;
  }

  const hasBlobToken = Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
  if (!hasBlobToken) {
    const localNotice = readLocalSiteNoticeFile();
    if (localNotice) {
      setMemoryCache(localNotice);
      return localNotice;
    }
  }

  try {
    const res = forceFresh
      ? await fetch(`${DIRECT_BLOB_SITE_NOTICE_URL}?t=${now}`, {
          cache: "no-store",
        })
      : await fetch(DIRECT_BLOB_SITE_NOTICE_URL, {
          next: { revalidate: 86400, tags: ["site-notice"] },
        });

    if (res.ok) {
      const parsed: unknown = await res.json();
      if (isPlainObject(parsed)) {
        const sanitized = sanitizeSiteNotice(parsed);
        setMemoryCache(sanitized);
        return sanitized;
      }
    }
  } catch (error) {
    console.warn("Fetch de site-notice en Blob falló, usando fallback:", error);
  }

  const fallback = readLocalSiteNoticeFile() ?? DEFAULT_SITE_NOTICE;
  setMemoryCache(fallback);
  return fallback;
}

export async function saveServerSiteNotice(
  config: SiteNoticeConfig
): Promise<{ notice: SiteNoticeConfig; storage: "blob" | "local" }> {
  const sanitized = sanitizeSiteNotice(config);
  let storage: "blob" | "local" = "local";

  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    await put(BLOB_SITE_NOTICE_FILENAME, JSON.stringify(sanitized, null, 2), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
      contentType: "application/json",
    });
    storage = "blob";
  }

  writeLocalSiteNoticeFile(sanitized);
  setMemoryCache(sanitized);

  return { notice: sanitized, storage };
}
