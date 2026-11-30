'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { CalendarPlus } from 'lucide-react';
import { Alert, Button, Card, Field, Input, PageHeader, PageLoader, Select } from './ui';
import { PatientCard } from './shared';
import { api, errorMessage } from '@/lib/api';
import { nowInputValue } from '@/lib/format';
import { useToast } from '@/lib/toast';
import { useFetch } from '@/lib/useFetch';
import type { Appointment, Department, Doctor, Patient } from '@/lib/types';

/**
 * - with `patientPk`: appointment_form flow (right after registration, no daily limit - as original)
 * - without:         book_appointment flow (enter Patient ID, max 5 per doctor per day)
 */
export default function AppointmentForm({ patientPk }: { patientPk?: number }) {
  const router = useRouter();
  const toast = useToast();
  const { data: patient, loading: loadingPatient, error: patientError } = useFetch<Patient>(patientPk ? `/patients/${patientPk}/` : null);
  const { data: departments } = useFetch<Department[]>('/departments/');
  const [patientId, setPatientId] = useState('');
  const [department, setDepartment] = useState('');
  const [doctor, setDoctor] = useState('');
  const [when, setWhen] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { data: doctors, loading: loadingDoctors } = useFetch<Doctor[]>(department ? '/doctors/' : null, { department });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = { department, doctor, appointment_date: when };
      const res = patientPk
        ? await api<{ appointment: Appointment; email_sent: boolean }>(`/patients/${patientPk}/appointments/`, { method: 'POST', json: body })
        : await api<{ appointment: Appointment; email_sent: boolean }>('/appointments/book/', { method: 'POST', json: { ...body, patient_id: patientId } });
      toast.success(`Appointment booked. Token number: ${res.appointment.token_number}`);
      if (!res.email_sent) toast.warning('The confirmation e-mail could not be sent (check the server e-mail settings).');
      router.push(`/reception/appointments/${res.appointment.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  if (patientPk && loadingPatient) return <PageLoader />;
  if (patientPk && patientError) return <Alert kind="error">{patientError.message}</Alert>;

  return (
    <>
      <PageHeader title={patientPk ? 'Schedule Appointment' : 'Book Appointment'} subtitle={patientPk ? 'Choose a department, doctor and time for the new patient.' : 'Book a visit for an existing patient.'} icon={<CalendarPlus className="h-6 w-6" />} />
      <div className="max-w-2xl space-y-5">
        {patient && <PatientCard patient={patient} />}
        <Card>
          <form onSubmit={submit} className="space-y-5 p-6">
            {error && <Alert kind="error">{error}</Alert>}
            {!patientPk && (
              <Field label="Patient ID" htmlFor="patient_id">
                <Input id="patient_id" value={patientId} onChange={(e) => setPatientId(e.target.value)} placeholder="e.g. A1B2C3D4" required className="font-mono tracking-wider" />
              </Field>
            )}
            <Field label="Department" htmlFor="department">
              <Select id="department" value={department} onChange={(e) => { setDepartment(e.target.value); setDoctor(''); }} required>
                <option value="" disabled>Select a department</option>
                {departments?.map((d) => <option key={d.id} value={d.id}>{d.department_name}</option>)}
              </Select>
            </Field>
            <Field label="Doctor" htmlFor="doctor" hint={department && !loadingDoctors && doctors?.length === 0 ? 'No doctors are registered in this department.' : undefined}>
              <Select id="doctor" value={doctor} onChange={(e) => setDoctor(e.target.value)} required disabled={!department}>
                <option value="" disabled>{!department ? 'Select a department first' : loadingDoctors ? 'Loading…' : 'Select a doctor'}</option>
                {doctors?.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
              </Select>
            </Field>
            <Field label="Appointment Date & Time" htmlFor="when">
              <Input id="when" type="datetime-local" value={when} min={nowInputValue()} onChange={(e) => setWhen(e.target.value)} required />
            </Field>
            <Button type="submit" loading={busy}>Book Appointment</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
