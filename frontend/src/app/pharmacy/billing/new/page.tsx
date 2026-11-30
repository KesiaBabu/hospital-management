'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { FilePlus2, Plus, Trash2 } from 'lucide-react';
import { Alert, Button, Card, Field, Input, PageHeader, PageLoader, Select } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { rupees } from '@/lib/format';
import { useToast } from '@/lib/toast';
import { useFetch } from '@/lib/useFetch';
import type { Bill, Medicine, Patient } from '@/lib/types';

interface Row { key: number; medicine: string; quantity: string }

export default function CreateBill() {
  const router = useRouter();
  const toast = useToast();
  const { data: patients, loading: lp } = useFetch<Patient[]>('/patients/');
  const { data: medicines, loading: lm } = useFetch<Medicine[]>('/medicines/');
  const [patient, setPatient] = useState('');
  const [rows, setRows] = useState<Row[]>([{ key: 1, medicine: '', quantity: '1' }]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const med = (id: string) => medicines?.find((m) => String(m.id) === id);
  const total = rows.reduce((s, r) => s + (med(r.medicine) ? Number(med(r.medicine)!.price) * (Number(r.quantity) || 0) : 0), 0);
  const update = (key: number, patch: Partial<Row>) => setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const bill = await api<Bill>('/bills/', { method: 'POST', json: { patient, items: rows.map((r) => ({ medicine: r.medicine, quantity: r.quantity })) } });
      toast.success('Bill generated.');
      router.push(`/pharmacy/bills/${bill.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  if (lp || lm) return <PageLoader />;

  return (
    <>
      <PageHeader title="Generate Bill" subtitle="Select a patient and add medicines. Stock is reduced when the bill is created." icon={<FilePlus2 className="h-6 w-6" />} />
      <Card className="max-w-3xl">
        <form onSubmit={submit} className="space-y-6 p-6">
          {error && <Alert kind="error">{error}</Alert>}
          <Field label="Patient" htmlFor="patient">
            <Select id="patient" value={patient} onChange={(e) => setPatient(e.target.value)} required>
              <option value="" disabled>Select patient</option>
              {patients?.map((p) => <option key={p.id} value={p.id}>{p.patient_name} ({p.patient_id})</option>)}
            </Select>
          </Field>

          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-700">Medicines</p>
            {rows.map((r, i) => {
              const m = med(r.medicine);
              return (
                <div key={r.key} className="grid items-end gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-[1fr_7rem_6rem_auto]">
                  <Field label={i === 0 ? 'Medicine' : 'Medicine'} htmlFor={`med-${r.key}`}>
                    <Select id={`med-${r.key}`} value={r.medicine} onChange={(e) => update(r.key, { medicine: e.target.value })} required>
                      <option value="" disabled>Select medicine</option>
                      {medicines?.map((x) => <option key={x.id} value={x.id} disabled={x.quantity === 0}>{x.name} — {rupees(x.price)} (stock {x.quantity})</option>)}
                    </Select>
                  </Field>
                  <Field label="Quantity" htmlFor={`qty-${r.key}`}>
                    <Input id={`qty-${r.key}`} type="number" min={1} max={m?.quantity} value={r.quantity} onChange={(e) => update(r.key, { quantity: e.target.value })} required />
                  </Field>
                  <div className="pb-2.5 text-right text-sm font-semibold text-slate-800">{m ? rupees(Number(m.price) * (Number(r.quantity) || 0)) : '—'}</div>
                  <Button type="button" variant="ghost" size="sm" className="mb-1" disabled={rows.length === 1} onClick={() => setRows(rows.filter((x) => x.key !== r.key))} aria-label="Remove medicine"><Trash2 className="h-4 w-4 text-red-500" /></Button>
                </div>
              );
            })}
            <Button type="button" variant="secondary" size="sm" onClick={() => setRows([...rows, { key: Math.max(...rows.map((r) => r.key)) + 1, medicine: '', quantity: '1' }])}><Plus className="h-4 w-4" /> Add another medicine</Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <p className="text-lg font-bold text-slate-900">Total: <span className="text-brand-700">{rupees(total)}</span></p>
            <Button type="submit" loading={busy} size="lg">Generate Bill</Button>
          </div>
        </form>
      </Card>
    </>
  );
}
