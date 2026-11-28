import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const runtime = 'nodejs';

const WEB3FORMS_URL = process.env.WEB3FORMS_URL || 'https://api.web3forms.com/submit';

// German labels stored in Enquiry.service (what the form sends) plus the old keys, so a cached older page still works.
const ALLOWED_SERVICES = new Set([
  'Umzug',
  'Umzug + Endreinigung',
  'Endreinigung / Wohnungsübergabe',
  'Fensterreinigung',
  'Regelmäßige Wohnungsreinigung',
  'Büroreinigung',
  'Möbelmontage',
  'Sperrmüll',
  'Sonstiges',
  'cleaning',
  'moving',
  'property',
  'mixed',
]);

const MSG = {
  de: {
    required: 'Bitte füllen Sie alle Pflichtfelder aus.',
    email: 'Bitte geben Sie eine gültige E-Mail-Adresse an.',
    consent: 'Bitte bestätigen Sie die Datenschutz-Einwilligung.',
    service: 'Bitte wählen Sie eine Leistung aus.',
    bot: 'Anfrage abgelehnt.',
    server: 'Ihre Anfrage konnte nicht gesendet werden.',
  },
  en: {
    required: 'Please fill in all required fields.',
    email: 'Please enter a valid email address.',
    consent: 'Please confirm the privacy consent.',
    service: 'Please choose a service.',
    bot: 'Request rejected.',
    server: 'Your request could not be sent.',
  },
};

const text = (v: FormDataEntryValue | null, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/**
 * Sends the notification email through Web3Forms. It is awaited (with a timeout): on serverless hosts a
 * request that is not awaited can be cut off when the response is returned, so the mail would never leave.
 * A failed notification never fails the booking: the enquiry is already stored and visible in the ERP.
 */
async function notifyByEmail(fields: Record<string, string>): Promise<boolean> {
  const accessKey = process.env.WEB3FORMS_ACCESS_KEY || process.env.VITE_WEB3FORMS_ACCESS_KEY;
  if (!accessKey || accessKey === 'YOUR_WEB3FORMS_KEY_HERE') {
    console.warn('Booking email not sent: WEB3FORMS_ACCESS_KEY is not configured.');
    return false;
  }
  try {
    const out = new FormData();
    out.append('access_key', accessKey);
    out.append('subject', `Neue Angebotsanfrage (WEB): ${fields.service} von ${fields.name}`);
    out.append('from_name', 'Izzey Website');
    out.append('replyto', fields.email);
    for (const [k, v] of Object.entries(fields)) out.append(k, v);
    const res = await fetch(WEB3FORMS_URL, {
      method: 'POST',
      body: out,
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    const body: any = await res.json().catch(() => ({}));
    if (!res.ok || body?.success === false) {
      console.error('Booking email provider rejected the message:', res.status, body?.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Booking email could not be sent:', err);
    return false;
  }
}

export async function POST(request: Request) {
  let lang: 'de' | 'en' = 'de';
  try {
    const formData = await request.formData();
    lang = formData.get('lang') === 'en' ? 'en' : 'de';
    const m = MSG[lang];

    // Honeypot check: reject bots immediately
    if (formData.get('botcheck')) {
      return NextResponse.json({ success: false, message: m.bot }, { status: 400 });
    }

    const name = text(formData.get('name'), 120);
    const email = text(formData.get('email'), 200).toLowerCase();
    const phone = text(formData.get('phone'), 40);
    const address = text(formData.get('address'), 250);
    const service = text(formData.get('services'), 100);
    const date = text(formData.get('date'), 10);
    const time = text(formData.get('time'), 5);
    const propertySize = text(formData.get('propertySize'), 60);

    if (!name || !email || !phone || !address || !service || !date || !time) {
      return NextResponse.json({ success: false, message: m.required }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json({ success: false, message: m.email }, { status: 400 });
    }
    if (!ALLOWED_SERVICES.has(service)) {
      return NextResponse.json({ success: false, message: m.service }, { status: 400 });
    }
    // Privacy consent is mandatory and its time is stored with the enquiry.
    if (formData.get('consent') !== 'yes') {
      return NextResponse.json({ success: false, message: m.consent }, { status: 400 });
    }

    const enquiry = await prisma.enquiry.create({
      data: {
        name,
        email,
        phone,
        address,
        service,
        date,
        time,
        propertySize: propertySize || null,
        consentAt: new Date(),
        language: lang,
        status: 'PENDING',
      },
      select: { id: true },
    });

    const notified = await notifyByEmail({
      name,
      email,
      phone,
      address,
      service,
      property_size: propertySize || '-',
      date,
      time,
      language: lang,
      source: 'WEB',
      enquiry_id: enquiry.id,
    });

    return NextResponse.json({ success: true, data: { id: enquiry.id }, notified });
  } catch (error: any) {
    console.error('Booking submission error:', error);
    return NextResponse.json({ success: false, message: MSG[lang].server }, { status: 500 });
  }
}
