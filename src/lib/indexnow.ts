export const INDEXNOW_HOST = "www.kamaluso.com";
export const INDEXNOW_KEY =
  process.env.INDEXNOW_KEY?.trim() || "470a09e23649eadd4f26c7c5447c2673";
export const INDEXNOW_KEY_LOCATION = `https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`;
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_URLS_PER_BATCH = 10000;

export interface IndexNowResult {
  ok: boolean;
  status: number;
  submittedCount: number;
  error?: string;
}

function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const url = trimmed.startsWith("/")
      ? new URL(trimmed, `https://${INDEXNOW_HOST}`)
      : new URL(trimmed);

    if (url.hostname !== INDEXNOW_HOST) {
      return null;
    }

    url.protocol = "https:";
    return url.toString();
  } catch {
    return null;
  }
}

export async function notifyIndexNow(urls: string[]): Promise<IndexNowResult> {
  const uniqueUrls = Array.from(
    new Set(
      urls
        .map((item) => (typeof item === "string" ? normalizeUrl(item) : null))
        .filter((u): u is string => u !== null)
    )
  );

  if (uniqueUrls.length === 0) {
    return {
      ok: false,
      status: 400,
      submittedCount: 0,
      error: "No se recibieron URLs válidas para el host www.kamaluso.com.",
    };
  }

  let submittedCount = 0;
  let lastStatus = 200;

  for (let i = 0; i < uniqueUrls.length; i += MAX_URLS_PER_BATCH) {
    const batch = uniqueUrls.slice(i, i + MAX_URLS_PER_BATCH);

    try {
      const response = await fetch(INDEXNOW_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({
          host: INDEXNOW_HOST,
          key: INDEXNOW_KEY,
          keyLocation: INDEXNOW_KEY_LOCATION,
          urlList: batch,
        }),
      });

      lastStatus = response.status;

      if (response.status !== 200 && response.status !== 202) {
        const bodyText = await response.text().catch(() => "");
        return {
          ok: false,
          status: response.status,
          submittedCount,
          error: bodyText || `IndexNow devolvió HTTP ${response.status}`,
        };
      }

      submittedCount += batch.length;
    } catch (error) {
      return {
        ok: false,
        status: 502,
        submittedCount,
        error: error instanceof Error ? error.message : "Error de red al contactar IndexNow.",
      };
    }
  }

  return {
    ok: true,
    status: lastStatus,
    submittedCount,
  };
}
