import fs from "fs";
import path from "path";
import { put } from "@vercel/blob";
import { getLatestServerCustomers } from "@/lib/server-customers";
import { getLatestServerOrders } from "@/lib/server-orders";
import { normalizeNewsletterEmail } from "@/lib/newsletter-token";

const BLOB_UNSUBS_FILENAME = "data/newsletter-unsubscribes.json";
const DIRECT_BLOB_UNSUBS_URL =
  "https://ek73dobkmkhaebws.public.blob.vercel-storage.com/data/newsletter-unsubscribes.json";
const LOCAL_UNSUBS_PATH = path.join(
  process.cwd(),
  "data",
  "newsletter-unsubscribes.json"
);

const BLOB_CAMPAIGNS_FILENAME = "data/newsletter-campaigns.json";
const DIRECT_BLOB_CAMPAIGNS_URL =
  "https://ek73dobkmkhaebws.public.blob.vercel-storage.com/data/newsletter-campaigns.json";
const LOCAL_CAMPAIGNS_PATH = path.join(
  process.cwd(),
  "data",
  "newsletter-campaigns.json"
);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface NewsletterRecipient {
  email: string;
  name: string;
  source: "customer" | "order";
}

export interface NewsletterCampaignRecord {
  id: string;
  sentAt: string;
  subject: string;
  title: string;
  preheader?: string;
  ctaText?: string;
  ctaUrl?: string;
  includeShippingPromo: boolean;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  testOnly?: boolean;
  errors?: string[];
}

export interface NewsletterSendPayload {
  subject: string;
  title: string;
  preheader?: string;
  body: string;
  ctaText?: string;
  ctaUrl?: string;
  includeShippingPromo?: boolean;
}

function readLocalJson<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed: unknown = JSON.parse(raw);
    return parsed as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(filePath: string, data: T): void {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch {
    // Normal en entornos serverless de solo lectura
  }
}

async function readBlobOrLocalJson<T>(
  blobUrl: string,
  localPath: string,
  fallback: T
): Promise<T> {
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    try {
      const res = await fetch(`${blobUrl}?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const parsed: unknown = await res.json();
        return parsed as T;
      }
    } catch {
      // Fallback a archivo local
    }
  }
  return readLocalJson<T>(localPath, fallback);
}

async function writeBlobAndLocalJson<T>(
  blobFilename: string,
  localPath: string,
  data: T
): Promise<"blob" | "local"> {
  let storage: "blob" | "local" = "local";
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    await put(blobFilename, JSON.stringify(data, null, 2), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
      contentType: "application/json",
    });
    storage = "blob";
  }
  writeLocalJson(localPath, data);
  return storage;
}

export async function getUnsubscribedEmails(): Promise<string[]> {
  const data = await readBlobOrLocalJson<unknown>(
    DIRECT_BLOB_UNSUBS_URL,
    LOCAL_UNSUBS_PATH,
    []
  );
  if (!Array.isArray(data)) return [];
  const clean = new Set<string>();
  for (const item of data) {
    if (typeof item === "string") {
      const norm = normalizeNewsletterEmail(item);
      if (EMAIL_REGEX.test(norm)) clean.add(norm);
    }
  }
  return Array.from(clean);
}

export async function addUnsubscribedEmail(email: string): Promise<string[]> {
  const normalized = normalizeNewsletterEmail(email);
  const current = await getUnsubscribedEmails();
  if (!EMAIL_REGEX.test(normalized) || current.includes(normalized)) {
    return current;
  }
  const next = [...current, normalized].sort();
  await writeBlobAndLocalJson(BLOB_UNSUBS_FILENAME, LOCAL_UNSUBS_PATH, next);
  return next;
}

export async function getNewsletterCampaigns(): Promise<NewsletterCampaignRecord[]> {
  const data = await readBlobOrLocalJson<unknown>(
    DIRECT_BLOB_CAMPAIGNS_URL,
    LOCAL_CAMPAIGNS_PATH,
    []
  );
  if (!Array.isArray(data)) return [];
  return (data as NewsletterCampaignRecord[]).sort(
    (a, b) => new Date(b.sentAt || 0).getTime() - new Date(a.sentAt || 0).getTime()
  );
}

export async function saveNewsletterCampaign(
  record: NewsletterCampaignRecord
): Promise<NewsletterCampaignRecord[]> {
  const current = await getNewsletterCampaigns();
  const next = [record, ...current].slice(0, 100);
  await writeBlobAndLocalJson(
    BLOB_CAMPAIGNS_FILENAME,
    LOCAL_CAMPAIGNS_PATH,
    next
  );
  return next;
}

export async function getNewsletterAudience(): Promise<{
  subscribers: NewsletterRecipient[];
  unsubscribedCount: number;
}> {
  const [customers, orders, unsubList] = await Promise.all([
    getLatestServerCustomers(),
    getLatestServerOrders(),
    getUnsubscribedEmails(),
  ]);

  const unsubSet = new Set(unsubList);
  const byEmail = new Map<string, NewsletterRecipient>();

  for (const c of customers) {
    const email = normalizeNewsletterEmail(c.email || "");
    if (!EMAIL_REGEX.test(email)) continue;
    if (!byEmail.has(email)) {
      byEmail.set(email, {
        email,
        name: (c.name || "").trim(),
        source: "customer",
      });
    }
  }

  for (const o of orders) {
    const email = normalizeNewsletterEmail(o.customer?.email || "");
    if (!EMAIL_REGEX.test(email)) continue;
    const existing = byEmail.get(email);
    if (!existing) {
      byEmail.set(email, {
        email,
        name: (o.customer?.name || "").trim(),
        source: "order",
      });
    } else if (!existing.name && o.customer?.name) {
      existing.name = o.customer.name.trim();
    }
  }

  let unsubscribedCount = 0;
  const subscribers: NewsletterRecipient[] = [];

  for (const rec of byEmail.values()) {
    if (unsubSet.has(rec.email)) {
      unsubscribedCount++;
    } else {
      subscribers.push(rec);
    }
  }

  subscribers.sort((a, b) => a.email.localeCompare(b.email));

  return {
    subscribers,
    unsubscribedCount,
  };
}
