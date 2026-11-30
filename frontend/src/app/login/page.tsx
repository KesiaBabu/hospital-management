'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, type FormEvent } from 'react';
import AuthFrame from '@/components/AuthFrame';
import { Alert, Button, Field, Input } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { ROLE_HOME, useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';

function LoginForm() {
  const { user, loading, login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Already logged in -> straight to the right dashboard
  useEffect(() => {
    if (!loading && user && !busy) router.replace(ROLE_HOME[user.role]);
  }, [loading, user, busy, router]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { user: u, message } = await login(username, password);
      if (message) toast.info(message);
      const next = params.get('next');
      router.replace(next && next.startsWith(`/${u.role}`) ? next : ROLE_HOME[u.role]);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthFrame title="Welcome back" subtitle="Log in to your Mediport account.">
      <form onSubmit={submit} className="space-y-5">
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Username" htmlFor="username">
          <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" autoComplete="username" required autoFocus />
        </Field>
        <Field label="Password" htmlFor="password">
          <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" required />
        </Field>
        <Button type="submit" loading={busy} className="w-full" size="lg">Login</Button>
        <p className="text-center text-sm"><Link href="/forgot-password" className="font-medium text-brand-700 hover:underline">Forgot Password?</Link></p>
      </form>
    </AuthFrame>
  );
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}
