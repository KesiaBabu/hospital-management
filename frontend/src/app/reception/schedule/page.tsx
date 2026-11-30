'use client';

import { useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { Alert, Badge, Card, CardHeader, EmptyState, Field, Input, PageHeader, PageLoader, Select, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { formatTime, todayInputValue } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';
import type { Appointment, Department, Doctor } from '@/lib/types';

interface ScheduleData { doctors: Doctor[]; selected_doctor: Doctor | null; appointments: Appointment[]; available_slots: number | null; max_slots: number }
interface Overview { date: string; schedule: { doctor: Doctor; department: string; appointments: Appointment[] }[] }

function Appointments({ list }: { list: Appointment[] }) {
  return list.length === 0 ? <EmptyState title="No appointments on this date." /> : (
    <Table>
      <THead><tr><TH>Time</TH><TH>Token</TH><TH>Patient</TH><TH>Patient ID</TH><TH>Department</TH></tr></THead>
      <TBody>{list.map((a) => (
        <TR key={a.id}><TD className="font-semibold">{formatTime(a.appointment_date)}</TD><TD className="font-mono">{a.token_number}</TD><TD>{a.patient.patient_name}</TD><TD className="font-mono">{a.patient.patient_id}</TD><TD>{a.department.department_name}</TD></TR>
      ))}</TBody>
    </Table>
  );
}

export default function Schedule() {
  const [tab, setTab] = useState<'doctor' | 'overview'>('doctor');
  const [department, setDepartment] = useState('');
  const [doctor, setDoctor] = useState('');
  const [date, setDate] = useState(todayInputValue());
  const { data: departments } = useFetch<Department[]>('/departments/');
  const { data, loading, error } = useFetch<ScheduleData>(tab === 'doctor' ? '/schedule/' : null, { department, doctor, date });
  const { data: overview, loading: loadingOv, error: errOv } = useFetch<Overview>(tab === 'overview' ? '/schedule/overview/' : null, { date });

  const full = data?.available_slots !== null && data?.available_slots !== undefined && data.available_slots <= 0;

  return (
    <>
      <PageHeader title="Doctor's Schedule" subtitle="Check availability. Each doctor can take up to 5 appointments per day." icon={<CalendarClock className="h-6 w-6" />} />
      <div className="mb-5 inline-flex rounded-lg bg-slate-200/70 p-1 text-sm font-semibold">
        {([['doctor', 'By Doctor'], ['overview', 'All Doctors']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-md px-4 py-1.5 transition ${tab === k ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600'}`}>{l}</button>
        ))}
      </div>

      <Card className="mb-6">
        <div className="grid gap-4 p-5 sm:grid-cols-3">
          {tab === 'doctor' && (
            <>
              <Field label="Department" htmlFor="dept">
                <Select id="dept" value={department} onChange={(e) => { setDepartment(e.target.value); setDoctor(''); }}>
                  <option value="">Select a department</option>
                  {departments?.map((d) => <option key={d.id} value={d.id}>{d.department_name}</option>)}
                </Select>
              </Field>
              <Field label="Doctor" htmlFor="doc">
                <Select id="doc" value={doctor} onChange={(e) => setDoctor(e.target.value)} disabled={!department}>
                  <option value="">Select a doctor</option>
                  {data?.doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
                </Select>
              </Field>
            </>
          )}
          <Field label="Date" htmlFor="date"><Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        </div>
      </Card>

      {tab === 'doctor' ? (
        error ? <Alert kind="error">{error.message}</Alert> :
        !doctor || !date ? <Alert kind="info">Select a department, doctor and date to see the schedule.</Alert> :
        loading || !data ? <PageLoader /> : (
          <Card>
            <CardHeader title={`${data.selected_doctor?.full_name ?? 'Doctor'}'s appointments`}
              action={<Badge tone={full ? 'red' : 'green'}>{full ? 'Fully booked' : `${data.available_slots} of ${data.max_slots} slots available`}</Badge>} />
            <Appointments list={data.appointments} />
          </Card>
        )
      ) : (
        errOv ? <Alert kind="error">{errOv.message}</Alert> : loadingOv || !overview ? <PageLoader /> : (
          <div className="space-y-5">
            {overview.schedule.length === 0 && <Alert kind="info">No doctors are registered yet.</Alert>}
            {overview.schedule.map((s) => (
              <Card key={s.doctor.id}>
                <CardHeader title={s.doctor.full_name} action={<Badge tone="brand">{s.department}</Badge>} />
                <Appointments list={s.appointments} />
              </Card>
            ))}
          </div>
        )
      )}
    </>
  );
}
