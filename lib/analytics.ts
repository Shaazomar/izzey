// Meta Pixel event helper. Does nothing unless the pixel was loaded, which only happens after "Accept All".
declare global {
  interface Window {
    fbq?: (...args: any[]) => void;
  }
}

export type MetaEvent = 'Contact' | 'Lead';

export function trackMeta(event: MetaEvent, params?: Record<string, unknown>) {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return;
  try {
    window.fbq('track', event, params);
  } catch {
    /* tracking must never break the page */
  }
}
