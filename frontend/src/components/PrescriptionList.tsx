'use client';

import { ClipboardList } from 'lucide-react';
import { Alert, Card, EmptyState, PageHeader, PageLoader, Table, TBody, TD, TH, THead, TR } from './ui';
import { capitalize, formatDateTime } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';
import type { Consultation } from '@/lib/types';

export default function PrescriptionList({ path, title, subtitle }: { path: string; title: string; subtitle: string }) {
  const { data, loading, error } = useFetch<Consultation[]>(path);
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} icon={<ClipboardList className="h-6 w-6" />} />
      {loading ? <PageLoader /> : error ? <Alert kind="error">{error.message}</Alert> : (
        <Card>
          {!data?.length ? <EmptyState icon={<ClipboardList className="h-6 w-6" />} title="No prescriptions found." /> : (
            <Table>
              <THead><tr><TH>Date &amp; Time</TH><TH>Patient</TH><TH>Patient ID</TH><TH>Doctor</TH><TH>Illness</TH><TH>Medicine</TH><TH>Consumption Time</TH></tr></THead>
              <TBody>
                {data.map((c) => (
                  <TR key={c.id}>
                    <TD className="whitespace-nowrap">{formatDateTime(c.timestamp)}</TD>
                    <TD className="font-semibold text-slate-900">{c.appointment.patient.patient_name}</TD>
                    <TD className="font-mono">{c.appointment.patient.patient_id}</TD>
                    <TD>{c.appointment.doctor.full_name}</TD>
                    <TD>{c.illness}</TD>
                    <TD className="font-medium">{c.medicine_name}</TD>
                    <TD>{capitalize(c.consumption_time)}</TD>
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
