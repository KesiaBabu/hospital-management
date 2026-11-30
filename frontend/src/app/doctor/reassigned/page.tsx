'use client';

import { Users } from 'lucide-react';
import { Alert, Badge, ButtonLink, Card, EmptyState, PageHeader, PageLoader, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { useFetch } from '@/lib/useFetch';
import type { Reassignment } from '@/lib/types';

export default function ReassignedPatients() {
  const { data, loading, error } = useFetch<Reassignment[]>('/doctor/reassigned/');
  return (
    <>
      <PageHeader title="Reassigned Patients" subtitle="Patients referred to you by other doctors." icon={<Users className="h-6 w-6" />} />
      {loading ? <PageLoader /> : error ? <Alert kind="error">{error.message}</Alert> : (
        <Card>
          {!data?.length ? <EmptyState icon={<Users className="h-6 w-6" />} title="No reassigned patients." /> : (
            <Table>
              <THead><tr><TH>Patient</TH><TH>From Doctor</TH><TH>Department</TH><TH>Illness</TH><TH>Reason</TH><TH>Date</TH><TH>Action</TH></tr></THead>
              <TBody>
                {data.map((r) => (
                  <TR key={r.id}>
                    <TD><div className="font-semibold text-slate-900">{r.patient.patient_name}</div><div className="font-mono text-xs">{r.patient.patient_id}</div></TD>
                    <TD>{r.current_doctor.full_name}</TD>
                    <TD>{r.department?.department_name ?? '—'}</TD>
                    <TD>{r.illness}</TD>
                    <TD>{r.reason}</TD>
                    <TD className="whitespace-nowrap">{formatDateTime(r.reassignment_date)}</TD>
                    <TD>{r.consulted ? <Badge tone="green">Consulted</Badge> : <ButtonLink href={`/doctor/reassigned/${r.id}/consult`} size="sm">Consult</ButtonLink>}</TD>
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
