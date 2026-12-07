import { useEffect } from 'react';
import { EventData } from '../types/event';

export function generateLogoBadgeDataUrl(logoUrl: string, size = 64): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D context unavailable'));
        return;
      }

      const radius = Math.round(size * 0.22);
      const borderInset = Math.max(2, Math.round(size * 0.03));
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(radius, borderInset);
      ctx.lineTo(size - radius, borderInset);
      ctx.quadraticCurveTo(size - borderInset, borderInset, size - borderInset, radius);
      ctx.lineTo(size - borderInset, size - radius);
      ctx.quadraticCurveTo(
        size - borderInset,
        size - borderInset,
        size - radius,
        size - borderInset
      );
      ctx.lineTo(radius, size - borderInset);
      ctx.quadraticCurveTo(borderInset, size - borderInset, borderInset, size - radius);
      ctx.lineTo(borderInset, radius);
      ctx.quadraticCurveTo(borderInset, borderInset, radius, borderInset);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#1E1E1E';
      ctx.lineWidth = Math.max(2, Math.round(size * 0.045));
      ctx.stroke();

      const padding = Math.round(size * 0.1);
      const maxDim = size - padding * 2;
      const naturalW = img.naturalWidth || img.width || maxDim;
      const naturalH = img.naturalHeight || img.height || maxDim;
      const scale = Math.min(maxDim / naturalW, maxDim / naturalH);
      const drawW = naturalW * scale;
      const drawH = naturalH * scale;
      const offsetX = (size - drawW) / 2;
      const offsetY = (size - drawH) / 2;

      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      try {
        resolve(canvas.toDataURL('image/png'));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Failed to load logo for favicon'));
    img.src = logoUrl;
  });
}

export function generateFaviconDataUrl(logoUrl: string): Promise<string> {
  return generateLogoBadgeDataUrl(logoUrl, 64);
}

function updateLinkTag(rel: string, href: string, type = 'image/png') {
  let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement('link');
    link.rel = rel;
    document.head.appendChild(link);
  }
  if (type) {
    link.type = type;
  }
  link.href = href;
}

export function useDynamicFavicon(event: EventData | null) {
  useEffect(() => {
    if (!event) return;

    document.title = `${event.eventName} ${event.eventYear} | ${event.chapterName}`;

    if (!event.logoUrl) return;

    let cancelled = false;
    let manifestBlobUrl: string | null = null;

    Promise.all([
      generateLogoBadgeDataUrl(event.logoUrl, 64),
      generateLogoBadgeDataUrl(event.logoUrl, 192),
    ])
      .then(([favicon64, icon192]) => {
        if (cancelled) return;
        updateLinkTag('icon', favicon64, 'image/png');
        updateLinkTag('apple-touch-icon', icon192, 'image/png');

        // Dynamically update PWA manifest blob with the Event Logo
        const manifestPayload = {
          name: `${event.eventName} ${event.eventYear} — ${event.chapterName}`,
          short_name: `${event.eventName} ${event.eventYear}`,
          description:
            event.info?.description ||
            `Event companion for ${event.chapterName} ${event.eventName} ${event.eventYear}`,
          start_url: window.location.href.split('#')[0],
          display: 'standalone',
          orientation: 'portrait-primary',
          background_color: '#F0F0F0',
          theme_color: '#1E1E1E',
          icons: [
            {
              src: icon192,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any maskable',
            },
          ],
        };
        const blob = new Blob([JSON.stringify(manifestPayload)], {
          type: 'application/manifest+json',
        });
        manifestBlobUrl = URL.createObjectURL(blob);
        updateLinkTag('manifest', manifestBlobUrl, 'application/manifest+json');
      })
      .catch(() => {
        // Keep static fallback icon & manifest from index.html if logoUrl fails CORS or load
      });

    return () => {
      cancelled = true;
      if (manifestBlobUrl) {
        URL.revokeObjectURL(manifestBlobUrl);
      }
    };
  }, [event]);
}
