'use client';

import { useParams, useRouter } from 'next/navigation';
import { Pencil } from 'lucide-react';
import { Alert, PageHeader, PageLoader } from '@/components/ui';
import MedicineForm, { type MedicineValues } from '@/components/MedicineForm';
import { api } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { useFetch } from '@/lib/useFetch';
import type { Medicine } from '@/lib/types';

export default function EditMedicine() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { data, loading, error } = useFetch<Medicine>(`/medicines/${id}/`);

  const save = async (v: MedicineValues) => {
    await api(`/medicines/${id}/`, { method: 'PUT', json: { ...v } });
    toast.success('Medicine updated successfully!');
    router.push('/pharmacy/stock');
  };

  if (loading) return <PageLoader />;
  if (error || !data) return <Alert kind="error">{error?.message ?? 'Medicine not found.'}</Alert>;
  return (
    <>
      <PageHeader title={`Edit ${data.name}`} icon={<Pencil className="h-6 w-6" />} />
      <MedicineForm submitLabel="Save Changes" onSubmit={save}
        initial={{ name: data.name, description: data.description, quantity: String(data.quantity), price: data.price, expiry_date: data.expiry_date }} />
    </>
  );
}
