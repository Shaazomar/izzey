import { Outfit, Plus_Jakarta_Sans, Cormorant_Garamond, IBM_Plex_Mono } from 'next/font/google';

const outfit = Outfit({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-body' });
const plusJakartaSans = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['500', '600', '700', '800'], variable: '--font-heading' });
const cormorantGaramond = Cormorant_Garamond({ subsets: ['latin'], weight: ['600', '700'], style: ['italic'], variable: '--font-drama' });
const ibmPlexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono' });

export const fontClassNames = `${outfit.variable} ${plusJakartaSans.variable} ${cormorantGaramond.variable} ${ibmPlexMono.variable}`;
