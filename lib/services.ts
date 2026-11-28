import type { Lang } from './site-config';

export interface ServiceContent {
  /** Name used in cards, nav, footer and WhatsApp messages. */
  title: string;
  headline: string;
  intro: string;
  /** What is included (4-5 points). Confirm the scope with the business before launch. */
  includes: string[];
  metaDescription: string;
  /** Short card text on the home page. */
  cardText: string;
}

export interface ServiceDef {
  id: string;
  /** Dedicated page exists. */
  page: boolean;
  slug: { de: string; en: string };
  image: string;
  /** "ab € ..." starting price. null = not published yet, the page shows "individual quote" instead. */
  startingPrice: number | null;
  content: Record<Lang, ServiceContent>;
}

export const SERVICES: ServiceDef[] = [
  {
    id: 'umzug-endreinigung',
    page: true,
    slug: { de: 'umzug-endreinigung', en: 'moving-and-final-cleaning' },
    image: '/moving-boxes.png',
    startingPrice: null,
    content: {
      de: {
        title: 'Umzug + Endreinigung',
        headline: 'Umzug und Endreinigung aus einer Hand',
        intro:
          'Sie ziehen um und müssen die alte Wohnung sauber übergeben? Wir übernehmen Transport und Reinigung mit einem Team: ein Ansprechpartner, ein Angebot.',
        includes: [
          'Transport Ihres Hausrats in Berlin und Umgebung',
          'Be- und Entladen sowie Tragehilfe',
          'Endreinigung der alten Wohnung für die Übergabe',
          'Auf Wunsch Möbelmontage und -demontage',
          'Ein Ansprechpartner und ein Angebot für beides',
        ],
        metaDescription:
          'Umzug und Endreinigung aus einer Hand in Berlin: Transport, Tragehilfe und Wohnungsreinigung mit einem Team. Angebot in 15 Minuten per WhatsApp.',
        cardText: 'Transport, Tragehilfe und Endreinigung der alten Wohnung mit einem Team.',
      },
      en: {
        title: 'Moving + Final Cleaning',
        headline: 'Moving and final cleaning from one team',
        intro:
          'Moving out and need to hand over a clean apartment? We handle transport and cleaning with one team: one contact person, one quote.',
        includes: [
          'Transport of your belongings in Berlin and the surrounding area',
          'Loading and unloading, carrying help',
          'Final cleaning of the old apartment for handover',
          'Furniture assembly and disassembly on request',
          'One contact person and one quote for both',
        ],
        metaDescription:
          'Moving and final cleaning from one team in Berlin: transport, carrying help and apartment cleaning. Quote in 15 minutes on WhatsApp.',
        cardText: 'Transport, carrying help and final cleaning of the old apartment with one team.',
      },
    },
  },
  {
    id: 'wohnungsuebergabe',
    page: true,
    slug: { de: 'wohnungsuebergabe', en: 'apartment-handover' },
    image: '/hero-bg-bright.png',
    startingPrice: null,
    content: {
      de: {
        title: 'Endreinigung / Wohnungsübergabe',
        headline: 'Endreinigung für Ihre Wohnungsübergabe',
        intro:
          'Beim Auszug soll die Wohnung sauber an den Vermieter zurückgehen. Wir reinigen gründlich und bereiten die Übergabe vor.',
        includes: [
          'Gründliche Reinigung aller Zimmer, Bäder und der Küche',
          'Fenster innen sowie Rahmen und Fensterbänke',
          'Küchengeräte wie Backofen, Kühlschrank und Dunstabzug',
          'Vorbereitung auf die Wohnungsübergabe an den Vermieter',
          'Auf Wunsch Entsorgung von Sperrmüll',
        ],
        metaDescription:
          'Endreinigung und Wohnungsübergabe in Berlin: gründliche Reinigung von Zimmern, Bad, Küche und Fenstern. Angebot in 15 Minuten per WhatsApp.',
        cardText: 'Gründliche Endreinigung und Vorbereitung der Übergabe an den Vermieter.',
      },
      en: {
        title: 'Final Cleaning / Apartment Handover',
        headline: 'Final cleaning for your apartment handover',
        intro:
          'When you move out, the apartment should go back to the landlord clean. We clean thoroughly and prepare the handover.',
        includes: [
          'Thorough cleaning of all rooms, bathrooms and the kitchen',
          'Windows inside, plus frames and sills',
          'Kitchen appliances such as oven, fridge and extractor hood',
          'Preparation for the handover to the landlord',
          'Bulky waste removal on request',
        ],
        metaDescription:
          'Final cleaning and apartment handover in Berlin: thorough cleaning of rooms, bathroom, kitchen and windows. Quote in 15 minutes on WhatsApp.',
        cardText: 'Thorough final cleaning and preparation of the handover to the landlord.',
      },
    },
  },
  {
    id: 'fenster-haus-abo',
    page: true,
    slug: { de: 'fenster-haus-abo', en: 'windows-and-home-subscription' },
    image: '/hero-bg.webp',
    startingPrice: null,
    content: {
      de: {
        title: 'Fenster & Haus-Abo',
        headline: 'Fensterreinigung und regelmäßige Reinigung im Abo',
        intro:
          'Saubere Fenster und eine gepflegte Wohnung oder ein gepflegtes Haus, ohne dass Sie sich jedes Mal neu darum kümmern müssen.',
        includes: [
          'Fensterreinigung inklusive Rahmen und Fensterbänken',
          'Regelmäßige Wohnungs- oder Hausreinigung im vereinbarten Rhythmus',
          'Termine, Umfang und Rhythmus nach Absprache',
          'Feste Ansprechperson für Ihr Objekt',
          'Treppenhaus und Gemeinschaftsflächen auf Anfrage',
        ],
        metaDescription:
          'Fensterreinigung und regelmäßige Wohnungsreinigung im Abo in Berlin. Rhythmus und Umfang nach Absprache. Angebot in 15 Minuten per WhatsApp.',
        cardText: 'Fensterreinigung und regelmäßige Reinigung im vereinbarten Rhythmus.',
      },
      en: {
        title: 'Windows & Home Subscription',
        headline: 'Window cleaning and regular cleaning on subscription',
        intro:
          'Clean windows and a well-kept apartment or house without having to arrange it again every time.',
        includes: [
          'Window cleaning including frames and sills',
          'Regular apartment or house cleaning at the agreed interval',
          'Dates, scope and interval by arrangement',
          'A fixed contact person for your property',
          'Stairwell and shared areas on request',
        ],
        metaDescription:
          'Window cleaning and regular home cleaning on subscription in Berlin. Interval and scope by arrangement. Quote in 15 minutes on WhatsApp.',
        cardText: 'Window cleaning and regular cleaning at the agreed interval.',
      },
    },
  },
  {
    id: 'bueroreinigung',
    page: true,
    slug: { de: 'bueroreinigung', en: 'office-cleaning' },
    image: '/web1.png',
    startingPrice: null,
    content: {
      de: {
        title: 'Büroreinigung',
        headline: 'Büroreinigung für saubere Arbeitsplätze',
        intro:
          'Ein sauberes Büro schafft einen guten Eindruck bei Team und Kunden. Wir reinigen regelmäßig oder einmalig, nach Ihrem Bedarf.',
        includes: [
          'Reinigung von Arbeitsplätzen und Besprechungsräumen',
          'Teeküchen und Sanitärbereiche',
          'Fußböden, Glasflächen und Türen',
          'Reinigung nach Absprache auch außerhalb der Geschäftszeiten',
          'Regelmäßig oder einmalig, nach Absprache',
        ],
        metaDescription:
          'Büroreinigung in Berlin: Arbeitsplätze, Teeküchen, Sanitär, Böden und Glasflächen. Regelmäßig oder einmalig. Angebot in 15 Minuten per WhatsApp.',
        cardText: 'Reinigung von Arbeitsplätzen, Teeküchen und Sanitärbereichen, regelmäßig oder einmalig.',
      },
      en: {
        title: 'Office Cleaning',
        headline: 'Office cleaning for clean workplaces',
        intro:
          'A clean office makes a good impression on your team and customers. We clean regularly or once, as you need.',
        includes: [
          'Cleaning of workstations and meeting rooms',
          'Kitchenettes and sanitary areas',
          'Floors, glass surfaces and doors',
          'Cleaning outside business hours by arrangement',
          'Regular or one-off, by arrangement',
        ],
        metaDescription:
          'Office cleaning in Berlin: workstations, kitchenettes, sanitary areas, floors and glass. Regular or one-off. Quote in 15 minutes on WhatsApp.',
        cardText: 'Cleaning of workstations, kitchenettes and sanitary areas, regular or one-off.',
      },
    },
  },
  {
    id: 'moebelmontage',
    page: false,
    slug: { de: 'moebelmontage', en: 'furniture-assembly' },
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?q=80&w=800&auto=format&fit=crop',
    startingPrice: null,
    content: {
      de: {
        title: 'Möbelmontage',
        headline: 'Möbelmontage',
        intro: '',
        includes: [],
        metaDescription: '',
        cardText: 'Auf- und Abbau von Möbeln, einzeln oder zusammen mit Ihrem Umzug.',
      },
      en: {
        title: 'Furniture Assembly',
        headline: 'Furniture assembly',
        intro: '',
        includes: [],
        metaDescription: '',
        cardText: 'Assembly and disassembly of furniture, on its own or together with your move.',
      },
    },
  },
  {
    id: 'sperrmuell',
    page: false,
    slug: { de: 'sperrmuell', en: 'bulky-waste' },
    image: 'https://images.unsplash.com/photo-1605600659908-0ef719419d41?q=80&w=800&auto=format&fit=crop',
    startingPrice: null,
    content: {
      de: {
        title: 'Sperrmüll',
        headline: 'Sperrmüll',
        intro: '',
        includes: [],
        metaDescription: '',
        cardText: 'Abholung und Entsorgung von Sperrmüll und alten Möbeln.',
      },
      en: {
        title: 'Bulky Waste',
        headline: 'Bulky waste',
        intro: '',
        includes: [],
        metaDescription: '',
        cardText: 'Pick-up and disposal of bulky waste and old furniture.',
      },
    },
  },
];

export const SERVICE_PAGES = SERVICES.filter((s) => s.page);
export const getServiceBySlug = (slug: string) => SERVICES.find((s) => s.slug.de === slug || s.slug.en === slug);
