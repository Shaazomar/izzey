'use client';

import React from 'react';
import { trackMeta } from '@/lib/analytics';

type Props = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  /** Meta standard event fired on click (only does anything after cookie consent). */
  event?: 'Contact';
  eventParams?: Record<string, unknown>;
};

/** Anchor that reports a Meta "Contact" event for WhatsApp and phone clicks. */
export default function TrackedLink({ event = 'Contact', eventParams, onClick, ...rest }: Props) {
  return (
    <a
      {...rest}
      onClick={(e) => {
        trackMeta(event, eventParams);
        onClick?.(e);
      }}
    />
  );
}
