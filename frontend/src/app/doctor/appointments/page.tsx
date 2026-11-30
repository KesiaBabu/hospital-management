'use client';

import { CalendarDays } from 'lucide-react';
import { Alert, Badge, ButtonLink, Card, EmptyState, PageHeader, PageLoader, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';
import type { Appointment } from '@/lib/types';

export default function AppointmentList() {
  const { data, loading, error } = useFetch<Appointment[]>('/doctor/appointments/');
  return (
    <>
      <PageHeader title="Appointment List" subtitle="Your appointments, newest first." icon={<CalendarDays className="h-6 w-6" />} />
      {loading ? <PageLoader /> : error ? <Alert kind="error">{error.message}</Alert> : (
        <Card>
          {!data?.length ? <EmptyState icon={<CalendarDays className="h-6 w-6" />} title="No appointments yet." /> : (
            <Table>
              <THead><tr><TH>Token</TH><TH>Patient</TH><TH>Patient ID</TH><TH>Date &amp; Time</TH><TH>Status</TH><TH>Action</TH></tr></THead>
              <TBody>
                {data.map((a) => (
                  <TR key={a.id}>
                    <TD className="font-mono font-semibold">{a.token_number}</TD>
                    <TD>{a.patient.patient_name}</TD>
                    <TD className="font-mono">{a.patient.patient_id}</TD>
                    <TD className="whitespace-nowrap">{formatDateTime(a.appointment_date)}</TD>
                    <TD>{a.consulted ? <Badge tone="green">Consulted</Badge> : <Badge tone="amber">Pending</Badge>}</TD>
                    <TD>{a.consulted ? <span className="text-slate-400">—</span> : <ButtonLink href={`/doctor/consult/${a.id}`} size="sm">Consult</ButtonLink>}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>
      )}
    </>
  );
}
