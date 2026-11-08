import React from 'react';
import Image from 'next/image';
import { formatDate } from '@/lib/formatDate';

interface HeaderProps {
  type: 'quotation' | 'invoice';
  number: string;
  reference?: string | null;
  logoUrl?: string | null;
  dateType?: 'SINGLE_DATE' | 'CONTRACT_PERIOD';
  date: Date | string | number;
  toDate?: Date | string | number | null;
  serviceDate?: Date | string | number | null;
  validUntil?: Date | string | number | null;
  dueDate?: Date | string | number | null;
  language?: 'de' | 'en' | 'both';
}

/**
 * Date text that never clips: each date stays on one line, and a range may wrap only at the dash
 * (right-aligned), so "15.12.2026 – 14.01.2027" is always fully visible inside the info box.
 */
function DateText({ from, to }: { from: Parameters<typeof formatDate>[0]; to?: Parameters<typeof formatDate>[0] }) {
  if (!to) return <span className="whitespace-nowrap">{formatDate(from)}</span>;
  return (
    <>
      <span className="whitespace-nowrap">{formatDate(from)} –</span>{' '}
      <span className="whitespace-nowrap">{formatDate(to)}</span>
    </>
  );
}

export default function Header({
  type,
  number,
  reference,
  logoUrl,
  dateType = 'SINGLE_DATE',
  date,
  toDate,
  serviceDate,
  validUntil,
  dueDate,
  language = 'both',
}: HeaderProps) {
  const isQuote = type === 'quotation';
  const isContractPeriod = dateType === 'CONTRACT_PERIOD' && !!toDate;

  // Multilingual Headings
  const getHeading = () => {
    if (language === 'de') return isQuote ? 'ANGEBOT' : 'RECHNUNG';
    if (language === 'en') return isQuote ? 'QUOTATION' : 'INVOICE';
    return isQuote ? 'ANGEBOT / QUOTATION' : 'RECHNUNG / INVOICE';
  };

  const getNumberLabel = () => {
    if (language === 'de') return isQuote ? 'ANGEBOTS-NR.' : 'RECHNUNGS-NR.';
    if (language === 'en') return isQuote ? 'QUOTE NO.' : 'INVOICE NO.';
    return isQuote ? 'ANGEBOTS-NR. / QUOTE NO.' : 'RECHNUNGS-NR. / INV NO.';
  };

  const getDateLabel = () => {
    if (isContractPeriod) {
      if (language === 'de') return 'LEISTUNGSZEITRAUM';
      if (language === 'en') return 'CONTRACT PERIOD';
      return 'LEISTUNGSZEITRAUM / CONTRACT PERIOD';
    }
    if (language === 'de') return 'DATUM';
    if (language === 'en') return 'DATE';
    return 'DATUM / DATE';
  };

  const getServiceDateLabel = () => {
    if (language === 'de') return 'LEISTUNGSDATUM';
    if (language === 'en') return 'SERVICE DATE';
    return 'LEISTUNGSDATUM / SERVICE DATE';
  };

  const getDueDateLabel = () => {
    if (isQuote) {
      if (language === 'de') return 'GÜLTIG BIS';
      if (language === 'en') return 'VALID UNTIL';
      return 'GÜLTIG BIS / VALID UNTIL';
    } else {
      if (language === 'de') return 'FÄLLIG AM';
      if (language === 'en') return 'DUE DATE';
      return 'FÄLLIG AM / DUE DATE';
    }
  };

  return (
    <div className="flex justify-between items-start border-b-2 border-[#2E4036]/20 pb-2">
      {/* Top Left: Logo */}
      <div className="relative w-[170px] h-[50px]">
        {logoUrl && logoUrl !== '/logo.png' ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="Logo" className="absolute inset-0 w-full h-full object-contain object-left" />
        ) : (
          <Image
            src="/logo.png"
            alt="Izzey Clean & Move"
            fill
            priority
            sizes="170px"
            className="object-contain object-left"
          />
        )}
      </div>

      {/* Top Right: Heading & Quotation Info Box */}
      <div className="flex flex-col items-end text-right">
        <h1 className="font-heading font-black text-lg text-[#2E4036] tracking-wider mb-1 uppercase">
          {getHeading()}
        </h1>

        {/* Info Box */}
        <div className="border border-slate-300 rounded-xl p-2 bg-slate-50 text-[9.5px] font-mono w-[280px] shadow-2xs">
          <div className="space-y-1">
            <div className="flex justify-between items-center gap-4">
              <span className="text-slate-500 uppercase text-[8.5px] font-bold tracking-wider whitespace-nowrap">{getNumberLabel()}</span>
              <span className="font-bold text-[#2E4036] text-[11.5px] whitespace-nowrap">{number}</span>
            </div>
            {reference && (
              <div className="flex justify-between items-center border-t border-slate-200 pt-1.5 gap-4">
                <span className="text-slate-500 uppercase text-[8.5px] font-bold tracking-wider whitespace-nowrap">{language === 'de' ? 'REFERENZ' : language === 'en' ? 'REFERENCE' : 'REFERENZ / REFERENCE'}</span>
                <span className="font-bold text-slate-800 text-right">{reference}</span>
              </div>
            )}
            <div className="flex justify-between items-center border-t border-slate-200 pt-1.5 gap-4">
              <span className="text-slate-500 uppercase text-[8.5px] font-bold tracking-wider min-w-0 break-words">{getDateLabel()}</span>
              <span className="font-bold text-slate-800 text-right shrink-0 max-w-[75%]">
                <DateText from={date} to={isContractPeriod ? toDate : undefined} />
              </span>
            </div>
            {serviceDate && (
              <div className="flex justify-between items-center border-t border-slate-200 pt-1.5 gap-4">
                <span className="text-slate-500 uppercase text-[8.5px] font-bold tracking-wider min-w-0 break-words">{getServiceDateLabel()}</span>
                <span className="font-bold text-slate-800 text-right shrink-0"><DateText from={serviceDate} /></span>
              </div>
            )}
            {isQuote && validUntil && (
              <div className="flex justify-between items-center border-t border-rose-200 pt-1.5 text-rose-700 gap-4">
                <span className="uppercase text-[8.5px] font-bold tracking-wider min-w-0 break-words">{getDueDateLabel()}</span>
                <span className="font-bold text-right shrink-0"><DateText from={validUntil} /></span>
              </div>
            )}
            {!isQuote && dueDate && (
              <div className="flex justify-between items-center border-t border-rose-200 pt-1.5 text-rose-700 gap-4">
                <span className="uppercase text-[8.5px] font-bold tracking-wider min-w-0 break-words">{getDueDateLabel()}</span>
                <span className="font-bold text-right shrink-0"><DateText from={dueDate} /></span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
