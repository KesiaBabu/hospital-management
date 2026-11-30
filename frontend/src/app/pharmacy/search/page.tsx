'use client';

import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { PatientIdSearch } from '@/components/shared';

export default function PharmacySearch() {
  const router = useRouter();
  return (
    <>
      <PageHeader title="Search Patient" subtitle="Find a patient's bills by Patient ID." icon={<Search className="h-6 w-6" />} />
      <PatientIdSearch basePath="/pharmacy/search" router={router} />
    </>
  );
}
