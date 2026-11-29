/** Payment modes, shared by forms, histories, the ledger and the printed invoice. Values match the DB enum. */
export const PAYMENT_METHODS = [
  { value: 'BANK_TRANSFER', label: 'Bank transfer', de: 'Überweisung', en: 'Bank transfer' },
  { value: 'CASH', label: 'Cash', de: 'Bar', en: 'Cash' },
  { value: 'CHEQUE', label: 'Cheque', de: 'Scheck', en: 'Cheque' },
  { value: 'UPI', label: 'UPI', de: 'UPI', en: 'UPI' },
  { value: 'CARD', label: 'Card', de: 'Karte', en: 'Card' },
  { value: 'ONLINE', label: 'Online', de: 'Online', en: 'Online' },
] as const;

export type PaymentMethodValue = (typeof PAYMENT_METHODS)[number]['value'];

export function paymentMethodLabel(value: string, language: 'de' | 'en' | 'both' | 'ui' = 'ui'): string {
  const m = PAYMENT_METHODS.find((x) => x.value === value);
  if (!m) return value;
  if (language === 'ui' || language === 'en') return language === 'en' ? m.en : m.label;
  return m.de;
}
