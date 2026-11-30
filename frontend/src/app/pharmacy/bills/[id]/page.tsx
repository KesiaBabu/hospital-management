'use client';

import { useParams } from 'next/navigation';
import { Download, Receipt } from 'lucide-react';
import { Alert, ButtonLink, Card, CardHeader, InfoItem, PageHeader, PageLoader, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { formatDateTime12, rupees } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';
import type { Bill } from '@/lib/types';

export default function BillDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: bill, loading, error } = useFetch<Bill>(`/bills/${id}/`);
  if (loading) return <PageLoader />;
  if (error || !bill) return <Alert kind="error">{error?.message ?? 'Bill not found.'}</Alert>;
  return (
    <>
      <PageHeader title={`Bill #${bill.id}`} subtitle={formatDateTime12(bill.created_at)} icon={<Receipt className="h-6 w-6" />}
        actions={<><ButtonLink href={`/api/bills/${bill.id}/download/`} download><Download className="h-4 w-4" /> Download PDF</ButtonLink><ButtonLink href="/pharmacy/billing/new" variant="secondary">New Bill</ButtonLink></>} />
      <div className="max-w-3xl space-y-6">
        <Card>
          <dl className="grid gap-5 p-5 sm:grid-cols-3">
            <InfoItem label="Patient" value={bill.patient.patient_name} />
            <InfoItem label="Patient ID" value={<span className="font-mono">{bill.patient.patient_id}</span>} />
            <InfoItem label="Date" value={formatDateTime12(bill.created_at)} />
          </dl>
        </Card>
        <Card>
          <CardHeader title="Items" />
          <Table>
            <THead><tr><TH>Medicine</TH><TH>Qty</TH><TH>Unit Price</TH><TH className="text-right">Subtotal</TH></tr></THead>
            <TBody>
              {bill.items.map((it) => (
                <TR key={it.id}><TD className="font-medium text-slate-900">{it.medicine.name}</TD><TD>{it.quantity}</TD><TD>{rupees(it.price)}</TD><TD className="text-right font-semibold">{rupees(it.subtotal)}</TD></TR>
              ))}
              <tr className="bg-slate-50"><TD colSpan={3} className="text-right font-bold text-slate-900">Total</TD><TD className="text-right text-lg font-bold text-brand-700">{rupees(bill.total_amount)}</TD></tr>
            </TBody>
          </Table>
        </Card>
      </div>
    </>
  );
}
