'use client';

import { useParams } from 'next/navigation';
import { Alert, ButtonLink, PageHeader, PageLoader } from '@/components/ui';
import { ConsultationHistory, PatientCard } from '@/components/shared';
import { useFetch } from '@/lib/useFetch';
import type { Consultation, Patient } from '@/lib/types';

export default function DoctorPatientResult() {
  const { patientId } = useParams<{ patientId: string }>();
  const { data, loading, error } = useFetch<{ patient: Patient; consultations: Consultation[] }>(`/doctor/patients/${encodeURIComponent(patientId)}/history/`);
  if (loading) return <PageLoader />;
  return (
    <>
      <PageHeader title="Patient Details" actions={<ButtonLink href="/doctor/search" variant="secondary">New Search</ButtonLink>} />
      {error || !data ? (
        <Alert kind={error?.level === 'warning' ? 'warning' : 'error'}>{error?.message}</Alert>
      ) : (
        <div className="space-y-6"><PatientCard patient={data.patient} /><ConsultationHistory items={data.consultations} /></div>
      )}
    </>
  );
}
