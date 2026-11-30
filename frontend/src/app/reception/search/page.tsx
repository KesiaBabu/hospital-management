'use client';

import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { PatientIdSearch } from '@/components/shared';

export default function SearchPatient() {
  const router = useRouter();
  return (
    <>
      <PageHeader title="Search Patient" subtitle="Find a patient by their Patient ID." icon={<Search className="h-6 w-6" />} />
      <PatientIdSearch basePath="/reception/patients" router={router} />
    </>
  );
}
