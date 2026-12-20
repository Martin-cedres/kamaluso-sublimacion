export const KAMALUSO_TRACKING_BASE_URL = (
  process.env.NEXT_PUBLIC_TRACKING_URL || 'https://seguimiento.kamaluso.com'
).replace(/\/+$/, '');

export function getKamalusoTrackingUrl(orderId?: string | null): string {
  const clean = (orderId || '').trim().replace(/^#+/, '');
  if (!clean || clean === 'KAM-000000') {
    return KAMALUSO_TRACKING_BASE_URL;
  }
  return `${KAMALUSO_TRACKING_BASE_URL}/${encodeURIComponent(clean)}`;
}
