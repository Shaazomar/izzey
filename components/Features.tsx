'use client';

import React, { useLayoutEffect, useRef } from 'react';
import Image from 'next/image';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from '../lib/LanguageContext';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SERVICES } from '../lib/services';
import { whatsappUrl } from '../lib/site-config';
import TrackedLink from './TrackedLink';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export default function Features() {
  const { t, lang, service } = useLanguage();
  const sectionRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    let ctx = gsap.context(() => {
      gsap.fromTo('.feature-anim-item', 
        { y: 30, opacity: 0 },
        {
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 95%',
          },
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.08,
          ease: 'power3.out'
        }
      );
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <section id="services" ref={sectionRef} className="py-24 md:py-32 px-4 md:px-12 lg:px-20 xl:px-32 max-w-7xl mx-auto w-full">
      
      {/* Header Info */}
      <div className="text-center mb-16 md:mb-20 flex flex-col items-center">
        {/* Badge */}
        <div className="feature-anim-item inline-flex items-center bg-blue-50 border border-blue-100 px-4 py-1.5 rounded-full mb-4 shadow-sm">
          <span className="font-body font-bold text-xs uppercase tracking-wider text-brandBlue">
            {t('navServices')}
          </span>
        </div>

        {/* Heading */}
        <h2 className="feature-anim-item font-body font-extrabold text-3xl md:text-4xl lg:text-5xl text-slate-900 tracking-tight mb-4 max-w-3xl">
          {t('srvSubtitleRedesign')}
        </h2>

        {/* Description */}
        <p className="feature-anim-item font-body text-base md:text-lg text-slate-600 max-w-2xl leading-relaxed">
          {t('srvDescRedesign')}
        </p>
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {SERVICES.map((srv) => (
          <div 
            key={srv.id}
            className="feature-anim-item group flex flex-col bg-white rounded-[2rem] border border-slate-100 hover:border-blue-100 hover:shadow-xl hover:shadow-brandBlue/5 transition-all duration-300 overflow-hidden p-6 text-left"
          >
            {/* Rounded Image */}
            <div className="relative h-48 w-full rounded-2xl overflow-hidden mb-6">
              <Image 
                src={srv.image}
                alt={srv.content[lang].title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
            </div>

            {/* Content */}
            <div className="flex flex-col flex-1">
              <h3 className="font-body font-extrabold text-xl text-slate-900 mb-3 leading-snug">
                {srv.content[lang].title}
              </h3>
              <p className="font-body font-medium text-slate-500 leading-relaxed text-sm mb-6 flex-1">
                {srv.content[lang].cardText}
              </p>
              
              {/* Learn More: dedicated page, or WhatsApp for services without their own page */}
              {srv.page ? (
                <Link
                  href={service(srv.slug.de)}
                  data-testid={`learn-more-${srv.id}`}
                  className="inline-flex items-center gap-1.5 font-body font-extrabold text-sm text-brandBlueLight group-hover:text-brandBlueDark transition-colors duration-200"
                >
                  <span>{t('srvLearnMore')}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              ) : (
                <TrackedLink
                  href={whatsappUrl(lang, srv.content[lang].title)}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`learn-more-${srv.id}`}
                  eventParams={{ content_name: `service_${srv.id}` }}
                  className="inline-flex items-center gap-1.5 font-body font-extrabold text-sm text-brandBlueLight group-hover:text-brandBlueDark transition-colors duration-200"
                >
                  <span>{t('srvAskWhatsApp')}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </TrackedLink>
              )}
            </div>
          </div>
        ))}
      </div>

    </section>
  );
}
