import { KeyRound } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { ChangePasswordForm } from '@/components/shared';

export default function ChangePassword() {
  return (<><PageHeader title="Change Password" icon={<KeyRound className="h-6 w-6" />} /><ChangePasswordForm /></>);
}
