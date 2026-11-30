'use client';

import { Building2, CalendarClock, CalendarPlus, PlusCircle, Search, UserPlus } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { Tiles } from '@/components/shared';
import { useAuth } from '@/lib/auth';

export default function ReceptionHome() {
  const { user } = useAuth();
  return (
    <>
      <PageHeader title={`Hello, ${user?.first_name || user?.username}`} subtitle="Reception dashboard – what would you like to do?" />
      <Tiles items={[
        { href: '/reception/register-patient', label: 'Register Patient', hint: 'Create a new patient record and book their first visit.', icon: <UserPlus className="h-6 w-6" /> },
        { href: '/reception/book-appointment', label: 'Book Appointment', hint: 'Book an appointment for an existing patient ID.', icon: <CalendarPlus className="h-6 w-6" /> },
        { href: '/reception/search', label: 'Search Patients', hint: 'Look up history, upcoming visits and consultation PDFs.', icon: <Search className="h-6 w-6" /> },
        { href: '/reception/schedule', label: "Doctor's Schedule", hint: 'Check availability by department, doctor and date.', icon: <CalendarClock className="h-6 w-6" /> },
        { href: '/reception/departments', label: 'Departments', hint: 'View and manage hospital departments.', icon: <Building2 className="h-6 w-6" /> },
        { href: '/reception/departments/new', label: 'Add Department', hint: 'Create a new department.', icon: <PlusCircle className="h-6 w-6" /> },
      ]} />
    </>
  );
}
