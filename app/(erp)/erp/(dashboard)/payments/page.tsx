import React from 'react';
import { getPayments } from '@/app/actions/payments';
import PaymentsClient from './PaymentsClient';
import DataLoadError from '@/components/erp/DataLoadError';

export default async function PaymentsPage() {
  const res = await getPayments();
  if (!res.success) {
    return <DataLoadError what="payments" detail={res.error?.trim().split('\n').pop()} />;
  }
  const payments = res.success && res.data ? JSON.parse(JSON.stringify(res.data)) : [];

  return <PaymentsClient initialPayments={payments} />;
}
