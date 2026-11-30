'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { Alert, Button, Card, Field, PageHeader, Select, Textarea } from '@/components/ui';
import ConsultFields, { EMPTY_CONSULT } from '@/components/ConsultFields';
import { api, errorMessage } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { useFetch } from '@/lib/useFetch';
import type { Department, Doctor, Patient } from '@/lib/types';

export default function ReassignPatient() {
  const router = useRouter();
  const toast = useToast();
  const { data: departments } = useFetch<Department[]>('/departments/');
  const { data: patients } = useFetch<Patient[]>('/doctor/reassign/patients/');
  const [department, setDepartment] = useState('');
  const [newDoctor, setNewDoctor] = useState('');
  const [patient, setPatient] = useState('');
  const [reason, setReason] = useState('');
  const [c, setC] = useState(EMPTY_CONSULT);
  const { data: doctors } = useFetch<Doctor[]>(department ? '/doctors/' : null, { department });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/doctor/reassign/', { method: 'POST', json: { patient, new_doctor: newDoctor, department, reason, ...c } });
      toast.success('Patient reassigned successfully!');
      router.push('/doctor/reassign/success');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Reassign Patient" subtitle="Refer one of your patients to another doctor." icon={<ArrowRightLeft className="h-6 w-6" />} />
      <Card className="max-w-2xl">
        <form onSubmit={submit} className="space-y-5 p-6">
          {error && <Alert kind="error">{error}</Alert>}
          <Field label="Department" htmlFor="department">
            <Select id="department" value={department} onChange={(e) => { setDepartment(e.target.value); setNewDoctor(''); }} required>
              <option value="" disabled>Select Department</option>
              {departments?.map((d) => <option key={d.id} value={d.id}>{d.department_name}</option>)}
            </Select>
          </Field>
          <Field label="New Doctor" htmlFor="new_doctor">
            <Select id="new_doctor" value={newDoctor} onChange={(e) => setNewDoctor(e.target.value)} required disabled={!department}>
              <option value="" disabled>Select Doctor</option>
              {doctors?.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
            </Select>
          </Field>
          <Field label="Select Patient" htmlFor="patient" hint={patients && patients.length === 0 ? 'You have no patients yet.' : undefined}>
            <Select id="patient" value={patient} onChange={(e) => setPatient(e.target.value)} required>
              <option value="" disabled>Select Patient</option>
              {patients?.map((p) => <option key={p.id} value={p.id}>{p.patient_name} ({p.patient_id})</option>)}
            </Select>
          </Field>
          <ConsultFields value={c} onChange={setC} capitalised />
          <Field label="Reason for Reassignment" htmlFor="reason"><Textarea id="reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} required /></Field>
          <Button type="submit" loading={busy}>Reassign Patient</Button>
        </form>
      </Card>
    </>
  );
}
