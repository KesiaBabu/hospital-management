'use client';

import { ClipboardList, Clock, FilePlus2, Package, PackagePlus, Search } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { Tiles } from '@/components/shared';
import { useAuth } from '@/lib/auth';

export default function PharmacyHome() {
  const { user } = useAuth();
  return (
    <>
      <PageHeader title={`Hello, ${user?.first_name || user?.username}`} subtitle="Pharmacy dashboard – prescriptions, stock and billing." />
      <Tiles items={[
        { href: '/pharmacy/prescriptions/recent', label: 'Recent Prescriptions', hint: 'The three latest prescriptions from doctors.', icon: <Clock className="h-6 w-6" /> },
        { href: '/pharmacy/prescriptions', label: 'All Prescriptions', hint: 'Every consultation prescription on record.', icon: <ClipboardList className="h-6 w-6" /> },
        { href: '/pharmacy/stock', label: 'Stock List', hint: 'Inventory, prices, expiry and low-stock alerts.', icon: <Package className="h-6 w-6" /> },
        { href: '/pharmacy/stock/new', label: 'Add New Medicine', hint: 'Add a medicine to the inventory.', icon: <PackagePlus className="h-6 w-6" /> },
        { href: '/pharmacy/billing/new', label: 'Generate Bill', hint: 'Bill a patient; stock is reduced automatically.', icon: <FilePlus2 className="h-6 w-6" /> },
        { href: '/pharmacy/search', label: 'Search Patient', hint: 'Find a patient’s bills by Patient ID.', icon: <Search className="h-6 w-6" /> },
      ]} />
    </>
  );
}
