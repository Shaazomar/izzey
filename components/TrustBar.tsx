'use client';

import React from 'react';
import { useLanguage } from '../lib/LanguageContext';
import { MessageCircle, MapPin, Users } from 'lucide-react';

// Only facts the business can stand behind: its response promise, its service area and its offer.
// (The earlier customer/project counters were removed until they can be documented.)
export default function TrustBar() {
  const { t } = useLanguage();

  const items = [
    { icon: MessageCircle, big: t('tbBig1'), label: t('tbLabel1') },
    { icon: MapPin, big: t('tbBig2'), label: t('tbLabel2') },
    { icon: Users, big: t('tbBig3'), label: t('tbLabel3') },
  ];

  return (
    <div className="w-full bg-brandBlueDark border-y border-brandBlue/10 py-12 md:py-16 px-6 relative z-10">
      <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 md:gap-12 text-center">
        {items.map((item, idx) => (
          <div key={idx} className="flex flex-col items-center justify-center group">
            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-4 border border-white/10 group-hover:scale-110 group-hover:bg-brandBlueLight group-hover:border-brandBlueLight transition-all duration-300">
              <item.icon className="w-6 h-6 text-brandBlueLight group-hover:text-white transition-colors duration-300" />
            </div>
            <div className="font-body font-black text-3xl md:text-4xl text-white mb-2 tracking-tight">{item.big}</div>
            <div className="font-body font-bold text-xs uppercase tracking-widest text-blue-200/70 max-w-[200px] mx-auto leading-relaxed">{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
