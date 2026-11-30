'use client';

import { ArrowRightLeft, Bell, CalendarDays, Mail, Phone, Search, Stethoscope, Users } from 'lucide-react';
import { Alert, Badge, Card, PageLoader } from '@/components/ui';
import { Tiles } from '@/components/shared';
import { useAuth } from '@/lib/auth';
import { useFetch } from '@/lib/useFetch';
import type { Department, User } from '@/lib/types';

interface Profile { doctor: User; number: string; image: string | null; department: Department | null }

export default function DoctorHome() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch<Profile>('/doctor/profile/');
  if (loading) return <PageLoader />;
  if (error || !data) return <Alert kind="error">{error?.message ?? 'Profile not found.'}</Alert>;
  const count = user?.new_appointments_count ?? 0;

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-brand-800 to-brand-500" />
        <div className="flex flex-col gap-5 px-6 pb-6 sm:flex-row sm:items-end">
          <div className="-mt-12 h-28 w-28 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-brand-100 shadow-md">
            {data.image ? <img src={data.image} alt={data.doctor.full_name} className="h-full w-full object-cover" /> : (
              <div className="flex h-full w-full items-center justify-center text-brand-700"><Stethoscope className="h-12 w-12" /></div>
            )}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-slate-900">Dr. {data.doctor.full_name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-600">
              {data.department && <Badge tone="brand">{data.department.department_name}</Badge>}
              <span className="inline-flex items-center gap-1.5"><Mail className="h-4 w-4" />{data.doctor.email}</span>
              <span className="inline-flex items-center gap-1.5"><Phone className="h-4 w-4" />{data.number}</span>
            </div>
          </div>
        </div>
      </Card>
      <Tiles items={[
        { href: '/doctor/notifications', label: 'Notifications', hint: 'Upcoming appointments waiting for consultation.', icon: <Bell className="h-6 w-6" />, badge: count },
        { href: '/doctor/appointments', label: 'Appointment List', hint: 'All of your appointments and consultations.', icon: <CalendarDays className="h-6 w-6" /> },
        { href: '/doctor/search', label: 'Search Patient', hint: 'View a patient’s history with you.', icon: <Search className="h-6 w-6" /> },
        { href: '/doctor/reassign', label: 'Reassign Patient', hint: 'Refer a patient to another doctor.', icon: <ArrowRightLeft className="h-6 w-6" /> },
        { href: '/doctor/reassigned', label: 'Reassigned Patients', hint: 'Patients referred to you by colleagues.', icon: <Users className="h-6 w-6" /> },
      ]} />
    </div>
  );
}
