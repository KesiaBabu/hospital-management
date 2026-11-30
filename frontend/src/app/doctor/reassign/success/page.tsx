import { CheckCircle2 } from 'lucide-react';
import { ButtonLink, Card } from '@/components/ui';

export default function ReassignSuccess() {
  return (
    <Card className="mx-auto max-w-md p-10 text-center">
      <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
      <h1 className="mt-4 text-xl font-bold text-slate-900">Successfully reassigned</h1>
      <p className="mt-1 text-sm text-slate-500">The patient has been referred to the selected doctor.</p>
      <div className="mt-6 flex justify-center gap-2"><ButtonLink href="/doctor/reassign">Reassign another</ButtonLink><ButtonLink href="/doctor" variant="secondary">Home</ButtonLink></div>
    </Card>
  );
}
