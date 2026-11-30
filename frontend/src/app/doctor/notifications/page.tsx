'use client';

import { Bell } from 'lucide-react';
import { Alert, ButtonLink, Card, EmptyState, PageHeader, PageLoader, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';
import type { Appointment } from '@/lib/types';

export default function Notifications() {
  const { data, loading, error } = useFetch<{ new_appointments: Appointment[]; new_appointments_count: number }>('/doctor/notifications/');
  return (
    <>
      <PageHeader title="Notifications" subtitle="Upcoming appointments that have not been consulted yet." icon={<Bell className="h-6 w-6" />} />
      {loading ? <PageLoader /> : error || !data ? <Alert kind="error">{error?.message}</Alert> : (
        <Card>
          {data.new_appointments.length === 0 ? <EmptyState icon={<Bell className="h-6 w-6" />} title="You're all caught up." hint="No new appointments right now." /> : (
            <Table>
              <THead><tr><TH>Token</TH><TH>Patient</TH><TH>Date &amp; Time</TH><TH>Action</TH></tr></THead>
              <TBody>
                {data.new_appointments.map((a) => (
                  <TR key={a.id}>
                    <TD className="font-mono font-semibold">{a.token_number}</TD>
                    <TD><div className="font-semibold text-slate-900">{a.patient.patient_name}</div><div className="font-mono text-xs">{a.patient.patient_id}</div></TD>
                    <TD className="whitespace-nowrap">{formatDateTime(a.appointment_date)}</TD>
                    <TD><ButtonLink href={`/doctor/consult/${a.id}`} size="sm">Consult</ButtonLink></TD>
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
