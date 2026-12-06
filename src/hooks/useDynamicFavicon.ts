import { useEffect } from 'react';
import { EventData } from '../types/event';

export function generateFaviconDataUrl(logoUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 64;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D context unavailable'));
        return;
      }

      // Draw a crisp Neo-Brutalist rounded badge background so any logo reads cleanly in browser tabs
      const radius = 14;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(radius, 2);
      ctx.lineTo(size - radius, 2);
      ctx.quadraticCurveTo(size - 2, 2, size - 2, radius);
      ctx.lineTo(size - 2, size - radius);
      ctx.quadraticCurveTo(size - 2, size - 2, size - radius, size - 2);
      ctx.lineTo(radius, size - 2);
      ctx.quadraticCurveTo(2, size - 2, 2, size - radius);
      ctx.lineTo(2, radius);
      ctx.quadraticCurveTo(2, 2, radius, 2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#1E1E1E';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Scale logo preserving aspect ratio inside 52x52 inner box
      const padding = 6;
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

function updateLinkTag(rel: string, href: string) {
  let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement('link');
    link.rel = rel;
    document.head.appendChild(link);
  }
  link.type = 'image/png';
  link.href = href;
}

export function useDynamicFavicon(event: EventData | null) {
  useEffect(() => {
    if (!event) return;

    document.title = `${event.eventName} ${event.eventYear} | ${event.chapterName}`;

    if (!event.logoUrl) return;

    let cancelled = false;
    generateFaviconDataUrl(event.logoUrl)
      .then((dataUrl) => {
        if (cancelled) return;
        updateLinkTag('icon', dataUrl);
        updateLinkTag('apple-touch-icon', dataUrl);
      })
      .catch(() => {
        // Keep static fallback icon from index.html if logoUrl fails CORS or load
      });

    return () => {
      cancelled = true;
    };
  }, [event]);
}
