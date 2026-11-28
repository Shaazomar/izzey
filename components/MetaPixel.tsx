'use client';

import { useEffect } from 'react';
import { useConsent } from '@/lib/consent';
import { META_PIXEL_ID } from '@/lib/site-config';

/**
 * Loads the Meta Pixel only after the visitor clicked "Accept All" (stored choice is honoured on later visits).
 * "Reject Optional" or no decision = no script, no request to Meta, no cookies.
 */
export default function MetaPixel() {
  const { consent } = useConsent();

  useEffect(() => {
    if (consent !== 'all' || !META_PIXEL_ID) return;
    if (typeof window.fbq === 'function') return; // already loaded

    // Standard Meta Pixel bootstrap, executed only here.
    const w = window as any;
    const n: any = (w.fbq = function (...args: any[]) {
      n.callMethod ? n.callMethod.apply(n, args) : n.queue.push(args);
    });
    if (!w._fbq) w._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);

    w.fbq('init', META_PIXEL_ID);
    w.fbq('track', 'PageView');
  }, [consent]);

  return null;
}
