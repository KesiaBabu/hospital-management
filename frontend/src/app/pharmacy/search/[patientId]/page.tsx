'use client';

import { useParams } from 'next/navigation';
import { Receipt } from 'lucide-react';
import { Alert, ButtonLink, Card, CardHeader, EmptyState, PageHeader, PageLoader, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { PatientCard } from '@/components/shared';
import { formatDateTime12, rupees } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';
import type { Bill, Patient } from '@/lib/types';

export default function PatientBills() {
  const { patientId } = useParams<{ patientId: string }>();
  const { data, loading, error } = useFetch<{ patient: Patient; bills: Bill[] }>(`/pharmacy/patients/${encodeURIComponent(patientId)}/bills/`);
  if (loading) return <PageLoader />;
  return (
    <>
      <PageHeader title="Patient Bills" actions={<ButtonLink href="/pharmacy/search" variant="secondary">New Search</ButtonLink>} />
      {error || !data ? <Alert kind="warning">{error?.status === 404 ? 'Patient ID not found.' : error?.message}</Alert> : (
        <div className="space-y-6">
          <PatientCard patient={data.patient} />
          <Card>
            <CardHeader title="Bills" icon={<Receipt className="h-5 w-5" />} />
            {data.bills.length === 0 ? <EmptyState title="No bills for this patient yet." /> : (
              <Table>
                <THead><tr><TH>Bill #</TH><TH>Date</TH><TH>Items</TH><TH>Total</TH><TH>Action</TH></tr></THead>
                <TBody>
                  {data.bills.map((b) => (
                    <TR key={b.id}>
                      <TD className="font-semibold">#{b.id}</TD>
                      <TD className="whitespace-nowrap">{formatDateTime12(b.created_at)}</TD>
                      <TD>{b.items.map((i) => `${i.medicine.name} × ${i.quantity}`).join(', ')}</TD>
                      <TD className="font-semibold">{rupees(b.total_amount)}</TD>
                      <TD><ButtonLink href={`/pharmacy/bills/${b.id}`} size="sm" variant="secondary">View</ButtonLink></TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
