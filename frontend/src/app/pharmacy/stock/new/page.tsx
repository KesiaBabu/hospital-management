'use client';

import { useRouter } from 'next/navigation';
import { PackagePlus } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import MedicineForm, { type MedicineValues } from '@/components/MedicineForm';
import { api } from '@/lib/api';
import { useToast } from '@/lib/toast';

export default function AddMedicine() {
  const router = useRouter();
  const toast = useToast();
  const save = async (v: MedicineValues) => {
    await api('/medicines/', { method: 'POST', json: { ...v } });
    toast.success('Medicine added successfully.');
    router.push('/pharmacy/stock');
  };
  return (<><PageHeader title="Add New Medicine" icon={<PackagePlus className="h-6 w-6" />} /><MedicineForm submitLabel="Add Medicine" onSubmit={save} /></>);
}
