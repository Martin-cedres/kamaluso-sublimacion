#!/usr/bin/env node
/**
 * Envía URLs de www.kamaluso.com a IndexNow (Bing, Copilot, ChatGPT Search).
 * Uso:
 *   node scripts/ping-indexnow.js
 *   node scripts/ping-indexnow.js / /mayoristas /p/pack-2-tapas
 *   node scripts/ping-indexnow.js https://www.kamaluso.com/faq
 */

const fs = require("fs");
const path = require("path");

const HOST = "www.kamaluso.com";
const SITEMAP_URL = `https://${HOST}/sitemap.xml`;
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

function resolveIndexNowKey() {
  if (process.env.INDEXNOW_KEY && /^[a-f0-9]{32}$/i.test(process.env.INDEXNOW_KEY.trim())) {
    return process.env.INDEXNOW_KEY.trim();
  }

  const publicDir = path.join(__dirname, "..", "public");
  if (!fs.existsSync(publicDir)) {
    throw new Error("No se encontró la carpeta public/.");
  }

  const candidates = fs
    .readdirSync(publicDir)
    .filter((name) => /^[a-f0-9]{32}\.txt$/i.test(name));

  if (candidates.length === 0) {
    throw new Error("No se encontró archivo de clave IndexNow (32 hex chars .txt) en public/.");
  }

  const keyFile = candidates[0];
  const content = fs.readFileSync(path.join(publicDir, keyFile), "utf8").trim();
  if (!/^[a-f0-9]{32}$/i.test(content)) {
    throw new Error(`El archivo public/${keyFile} no contiene una clave hexadecimal válida de 32 caracteres.`);
  }

  return content;
}

function normalizeUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return null;

  try {
    const parsed = trimmed.startsWith("/")
      ? new URL(trimmed, `https://${HOST}`)
      : new URL(trimmed);

    if (parsed.hostname !== HOST) return null;
    parsed.protocol = "https:";
    return parsed.toString();
  } catch {
    return null;
  }
}

async function fetchSitemapUrls() {
  const res = await fetch(SITEMAP_URL);
  if (!res.ok) {
    throw new Error(`Error al leer ${SITEMAP_URL}: HTTP ${res.status}`);
  }
  const xml = await res.text();
  const matches = [...xml.matchAll(/<loc>([^<]+)<\/loc>/gi)];
  return matches.map((m) => m[1].trim());
}

async function main() {
  const key = resolveIndexNowKey();
  const keyLocation = `https://${HOST}/${key}.txt`;
  const cliArgs = process.argv.slice(2);

  const rawUrls = cliArgs.length > 0 ? cliArgs : await fetchSitemapUrls();
  const urlList = Array.from(new Set(rawUrls.map(normalizeUrl).filter(Boolean)));

  if (urlList.length === 0) {
    throw new Error("No hay URLs válidas para enviar a IndexNow.");
  }

  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: HOST,
      key,
      keyLocation,
      urlList,
    }),
  });

  const body = await res.text().catch(() => "");
  console.log(`IndexNow -> HTTP ${res.status} | URLs enviadas: ${urlList.length}`);
  if (body) console.log(body);

  if (res.status !== 200 && res.status !== 202) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("Error IndexNow:", err.message);
  process.exit(1);
});
