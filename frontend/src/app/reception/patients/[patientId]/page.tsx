'use client';

import { useParams } from 'next/navigation';
import { useState } from 'react';
import { CalendarClock, XCircle } from 'lucide-react';
import { Alert, Button, ButtonLink, Card, CardHeader, ConfirmDialog, EmptyState, PageHeader, PageLoader, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { ConsultationHistory, PatientCard } from '@/components/shared';
import { api, errorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { useToast } from '@/lib/toast';
import { useFetch } from '@/lib/useFetch';
import type { Appointment, Consultation, Patient } from '@/lib/types';

interface Result { patient: Patient; upcoming_appointments: Appointment[]; consultations: Consultation[] }

export default function PatientResult() {
  const { patientId } = useParams<{ patientId: string }>();
  const { data, loading, error, reload } = useFetch<Result>(`/patients/lookup/${encodeURIComponent(patientId)}/`);
  const toast = useToast();
  const [cancelId, setCancelId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const cancel = async () => {
    if (cancelId === null) return;
    setBusy(true);
    try {
      await api(`/appointments/${cancelId}/cancel/`, { method: 'POST' });
      toast.success('Appointment cancelled successfully.');
      setCancelId(null);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
      setCancelId(null);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <PageLoader />;
  if (error || !data) {
    return (
      <>
        <PageHeader title="Patient Details" />
        <Alert kind="warning">{error?.status === 404 ? 'No patient found with the specified ID.' : error?.message}</Alert>
        <div className="mt-4"><ButtonLink href="/reception/search" variant="secondary">Search again</ButtonLink></div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Patient Details" actions={<ButtonLink href="/reception/search" variant="secondary">New Search</ButtonLink>} />
      <div className="space-y-6">
        <PatientCard patient={data.patient} />

        <Card>
          <CardHeader title="Upcoming Appointments" icon={<CalendarClock className="h-5 w-5" />} />
          {data.upcoming_appointments.length === 0 ? (
            <EmptyState title="No upcoming appointments." />
          ) : (
            <Table>
              <THead><tr><TH>Token</TH><TH>Department</TH><TH>Doctor</TH><TH>Date &amp; Time</TH><TH>Action</TH></tr></THead>
              <TBody>
                {data.upcoming_appointments.map((a) => (
                  <TR key={a.id}>
                    <TD className="font-mono font-semibold">{a.token_number}</TD>
                    <TD>{a.department.department_name}</TD>
                    <TD>{a.doctor.full_name}</TD>
                    <TD className="whitespace-nowrap">{formatDateTime(a.appointment_date)}</TD>
                    <TD><Button size="sm" variant="danger" onClick={() => setCancelId(a.id)}><XCircle className="h-3.5 w-3.5" /> Cancel</Button></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>

        <ConsultationHistory items={data.consultations} download />
      </div>

      <ConfirmDialog open={cancelId !== null} danger loading={busy} title="Cancel appointment?" message="Are you sure you want to cancel this appointment? This cannot be undone." confirmLabel="Cancel Appointment" onConfirm={cancel} onCancel={() => setCancelId(null)} />
    </>
  );
}
