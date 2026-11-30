'use client';

import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { PatientIdSearch } from '@/components/shared';

export default function DoctorSearch() {
  const router = useRouter();
  return (
    <>
      <PageHeader title="Search Patient" subtitle="View a patient's consultation history with you." icon={<Search className="h-6 w-6" />} />
      <PatientIdSearch basePath="/doctor/search" router={router} />
    </>
  );
}
