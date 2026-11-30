'use client';

import { useParams } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { Alert, ButtonLink, Card, InfoItem, PageHeader, PageLoader } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';
import type { Appointment } from '@/lib/types';

export default function AppointmentSummary() {
  const { id } = useParams<{ id: string }>();
  const { data: a, loading, error } = useFetch<Appointment>(`/appointments/${id}/`);
  if (loading) return <PageLoader />;
  if (error || !a) return <Alert kind="error">{error?.message ?? 'Appointment not found.'}</Alert>;
  return (
    <>
      <PageHeader title="Appointment Confirmed" subtitle="Patient appointment summary" icon={<CheckCircle2 className="h-6 w-6" />} />
      <Card className="max-w-2xl">
        <div className="border-b border-slate-100 bg-brand-50/60 px-6 py-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Token Number</p>
          <p className="mt-1 font-mono text-4xl font-bold tracking-widest text-brand-800">{a.token_number}</p>
        </div>
        <dl className="grid gap-5 p-6 sm:grid-cols-2">
          <InfoItem label="Patient Name" value={a.patient.patient_name} />
          <InfoItem label="Patient ID" value={<span className="font-mono">{a.patient.patient_id}</span>} />
          <InfoItem label="Department" value={a.department.department_name} />
          <InfoItem label="Doctor" value={a.doctor.full_name} />
          <InfoItem label="Appointment Date & Time" value={formatDateTime(a.appointment_date)} />
        </dl>
        <div className="flex flex-wrap gap-2 border-t border-slate-100 px-6 py-4">
          <ButtonLink href="/reception/book-appointment">Book Another</ButtonLink>
          <ButtonLink href={`/reception/patients/${a.patient.patient_id}`} variant="secondary">View Patient</ButtonLink>
          <ButtonLink href="/reception" variant="ghost">Dashboard</ButtonLink>
        </div>
      </Card>
    </>
  );
}
