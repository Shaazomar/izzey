import React from 'react';
import Hero from '@/components/Hero';
import TrustBar from '@/components/TrustBar';
import Features from '@/components/Features';
import Philosophy from '@/components/Philosophy';
import Reviews from '@/components/Reviews';
import Protocol from '@/components/Protocol';
import Booking from '@/components/Booking';

export default function HomePage() {
  return (
    <>
      <Hero />
      <TrustBar />
      <Features />
      <Philosophy />
      <Reviews />
      <Protocol />
      <Booking />
    </>
  );
}
