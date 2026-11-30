'use client';

import { useState, type FormEvent } from 'react';
import { Alert, Button, Card, Field, Input, Textarea } from './ui';
import { errorMessage } from '@/lib/api';

export interface MedicineValues { name: string; description: string; quantity: string; price: string; expiry_date: string }
export const EMPTY_MEDICINE: MedicineValues = { name: '', description: '', quantity: '', price: '', expiry_date: '' };

export default function MedicineForm({ initial = EMPTY_MEDICINE, submitLabel, onSubmit }: { initial?: MedicineValues; submitLabel: string; onSubmit: (v: MedicineValues) => Promise<void> }) {
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof MedicineValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSubmit(v);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Card className="max-w-2xl">
      <form onSubmit={submit} className="space-y-5 p-6">
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Medicine Name" htmlFor="name"><Input id="name" value={v.name} onChange={set('name')} required /></Field>
        <Field label="Description" htmlFor="description"><Textarea id="description" rows={3} value={v.description} onChange={set('description')} /></Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Quantity" htmlFor="quantity"><Input id="quantity" type="number" min={0} step={1} value={v.quantity} onChange={set('quantity')} required /></Field>
          <Field label="Price (₹)" htmlFor="price"><Input id="price" type="number" min={0} step="0.01" value={v.price} onChange={set('price')} required /></Field>
          <Field label="Expiry Date" htmlFor="expiry_date"><Input id="expiry_date" type="date" value={v.expiry_date} onChange={set('expiry_date')} required /></Field>
        </div>
        <Button type="submit" loading={busy}>{submitLabel}</Button>
      </form>
    </Card>
  );
}
