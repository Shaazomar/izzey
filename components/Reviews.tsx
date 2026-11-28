'use client';

import React from 'react';
import { Star } from 'lucide-react';
import { useLanguage } from '@/lib/LanguageContext';
import { BUSINESS_FACTS, REVIEWS } from '@/lib/site-config';

/**
 * Shows genuine customer reviews and the real Google rating from lib/site-config.ts.
 * Renders nothing while no real reviews are configured (no invented testimonials).
 */
export default function Reviews() {
  const { lang } = useLanguage();
  if (REVIEWS.length === 0) return null;
  const rating = BUSINESS_FACTS.googleRating;

  return (
    <section id="reviews" className="py-20 px-4 md:px-12 lg:px-20 xl:px-32 bg-brandBg relative z-10">
      <div className="max-w-7xl mx-auto">
        <h2 className="font-body font-extrabold text-3xl md:text-4xl text-slate-900 text-center mb-4">
          {lang === 'de' ? 'Das sagen unsere Kunden' : 'What our customers say'}
        </h2>
        {rating && (
          <p className="text-center text-slate-600 font-bold mb-10">
            <a href={rating.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
              Google: {rating.score.toFixed(1).replace('.', lang === 'de' ? ',' : '.')} / 5 ({rating.count} {lang === 'de' ? 'Bewertungen' : 'reviews'})
            </a>
          </p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {REVIEWS.slice(0, 5).map((r, i) => (
            <figure key={i} className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-8">
              <div className="flex gap-1 mb-4 text-yellow-400" aria-hidden="true">
                {[...Array(5)].map((_, k) => <Star key={k} className="w-5 h-5 fill-current" />)}
              </div>
              <blockquote className="text-slate-600 leading-relaxed mb-4">“{r.text}”</blockquote>
              <figcaption className="text-sm font-bold text-slate-900">{r.author} <span className="text-slate-400 font-medium">· {r.source}</span></figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
