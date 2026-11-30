'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import AuthFrame from '@/components/AuthFrame';
import { Alert, Button, Field, Input } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useToast } from '@/lib/toast';

export default function ForgotPassword() {
  const router = useRouter();
  const toast = useToast();
  const [f, setF] = useState({ username_or_email: '', new_password: '', confirm_password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/auth/forgot-password/', { method: 'POST', json: f });
      toast.success('Password reset successfully. Please login.');
      router.replace('/login');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthFrame title="Reset Password" subtitle="Enter your username or email and choose a new password.">
      <form onSubmit={submit} className="space-y-5">
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Username or Email" htmlFor="u"><Input id="u" value={f.username_or_email} onChange={set('username_or_email')} required autoFocus /></Field>
        <Field label="New Password" htmlFor="p1"><Input id="p1" type="password" value={f.new_password} onChange={set('new_password')} required autoComplete="new-password" /></Field>
        <Field label="Confirm Password" htmlFor="p2"><Input id="p2" type="password" value={f.confirm_password} onChange={set('confirm_password')} required autoComplete="new-password" /></Field>
        <Button type="submit" loading={busy} className="w-full" size="lg">Reset Password</Button>
        <p className="text-center text-sm"><Link href="/login" className="font-medium text-brand-700 hover:underline">Back to Login</Link></p>
      </form>
    </AuthFrame>
  );
}
