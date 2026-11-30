'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { NotebookPen } from 'lucide-react';
import { Alert, Button, Card, Field, Input, PageHeader, PageLoader } from '@/components/ui';
import ConsultFields, { EMPTY_CONSULT } from '@/components/ConsultFields';
import { api, errorMessage } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { useFetch } from '@/lib/useFetch';
import type { Reassignment } from '@/lib/types';

export default function ConsultReassigned() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { data: r, loading, error: loadError } = useFetch<Reassignment>(`/doctor/reassigned/${id}/`);
  const [v, setV] = useState(EMPTY_CONSULT);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/doctor/reassigned/${id}/consult/`, { method: 'POST', json: { ...v } });
      toast.success('Consultation saved.');
      router.push('/doctor/reassigned');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  if (loading) return <PageLoader />;
  if (loadError || !r) return <Alert kind="error">{loadError?.message ?? 'Not found.'}</Alert>;

  return (
    <>
      <PageHeader title="Consult Reassigned Patient" subtitle={`Referred by ${r.current_doctor.full_name}`} icon={<NotebookPen className="h-6 w-6" />} />
      <Card className="max-w-2xl">
        <form onSubmit={submit} className="space-y-5 p-6">
          {error && <Alert kind="error">{error}</Alert>}
          {r.reason && <Alert kind="info"><strong>Reason for reassignment:</strong> {r.reason}</Alert>}
          <Field label="Patient Name"><Input value={r.patient.patient_name} readOnly className="bg-slate-50" /></Field>
          <ConsultFields value={v} onChange={setV} />
          <Button type="submit" loading={busy}>Save Consultation</Button>
        </form>
      </Card>
    </>
  );
}
