'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { PlusCircle } from 'lucide-react';
import { Alert, Button, Card, Field, Input, PageHeader, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useToast } from '@/lib/toast';

export default function AddDepartment() {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/departments/', { method: 'POST', json: { department_name: name, description } });
      toast.success('Department added.');
      router.push('/reception/departments');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Add Department" icon={<PlusCircle className="h-6 w-6" />} />
      <Card className="max-w-xl">
        <form onSubmit={submit} className="space-y-5 p-6">
          {error && <Alert kind="error">{error}</Alert>}
          <Field label="Department Name" htmlFor="name"><Input id="name" value={name} onChange={(e) => setName(e.target.value)} required /></Field>
          <Field label="Description" htmlFor="desc"><Textarea id="desc" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} required /></Field>
          <Button type="submit" loading={busy}>Add Department</Button>
        </form>
      </Card>
    </>
  );
}
