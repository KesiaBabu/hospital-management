'use client';

import { useState } from 'react';
import { Building2, Plus, Trash2 } from 'lucide-react';
import { ButtonLink, Button, Alert, Card, ConfirmDialog, EmptyState, PageHeader, PageLoader, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { useFetch } from '@/lib/useFetch';
import type { Department } from '@/lib/types';

export default function Departments() {
  const { data, loading, error, reload } = useFetch<Department[]>('/departments/');
  const toast = useToast();
  const [target, setTarget] = useState<Department | null>(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await api(`/departments/${target.id}/`, { method: 'DELETE' });
      toast.success('Department deleted.');
      setTarget(null);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Departments" subtitle="Hospital departments and their descriptions." icon={<Building2 className="h-6 w-6" />}
        actions={<ButtonLink href="/reception/departments/new"><Plus className="h-4 w-4" /> Add Department</ButtonLink>} />
      {loading ? <PageLoader /> : error ? <Alert kind="error">{error.message}</Alert> : (
        <Card>
          {!data?.length ? <EmptyState icon={<Building2 className="h-6 w-6" />} title="No departments yet." hint="Create the first department to start registering doctors." /> : (
            <Table>
              <THead><tr><TH>#</TH><TH>Department</TH><TH>Description</TH><TH>Action</TH></tr></THead>
              <TBody>
                {data.map((d, i) => (
                  <TR key={d.id}>
                    <TD>{i + 1}</TD>
                    <TD className="font-semibold text-slate-900">{d.department_name}</TD>
                    <TD>{d.description}</TD>
                    <TD><Button size="sm" variant="danger" onClick={() => setTarget(d)}><Trash2 className="h-3.5 w-3.5" /> Delete</Button></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>
      )}
      <ConfirmDialog open={!!target} danger loading={busy} title="Delete department?" confirmLabel="Delete"
        message={<>Delete <strong>{target?.department_name}</strong>? Doctors and appointments linked to this department are removed with it.</>}
        onConfirm={remove} onCancel={() => setTarget(null)} />
    </>
  );
}
