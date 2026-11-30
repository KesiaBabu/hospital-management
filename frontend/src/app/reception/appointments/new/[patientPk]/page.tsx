'use client';

import { useParams } from 'next/navigation';
import AppointmentForm from '@/components/AppointmentForm';

export default function NewAppointment() {
  const { patientPk } = useParams<{ patientPk: string }>();
  return <AppointmentForm patientPk={Number(patientPk)} />;
}
