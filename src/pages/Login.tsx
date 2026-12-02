import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '../data/backend';
import { useStore } from '../data/store';
import { Button, Field, Input } from '../components/ui';
import { Logo } from '../components/Icon';

export function Login() {
  const { session } = useStore();
  const [mode, setMode] = useState<'signin' | 'signup' | 'magic'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  if (!supabase || session) return <Navigate to="/" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    const redirect = window.location.origin + window.location.pathname;
    const { error } =
      mode === 'signin'
        ? await supabase!.auth.signInWithPassword({ email, password })
        : mode === 'signup'
          ? await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: redirect } })
          : await supabase!.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } });
    setBusy(false);
    if (error) setMsg(error.message);
    else if (mode === 'signup') setMsg('Almost there – please confirm your e-mail address via the link we sent you.');
    else if (mode === 'magic') setMsg('Check your inbox – we sent you a sign-in link.');
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-ink-50 px-4 dark:bg-ink-950">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo className="mb-4 w-14 h-14" />
          <h1 className="font-serif text-3xl font-semibold">RIG</h1>
          <p className="text-sm tracking-wide text-ink-500">Read · Inspire · Grow</p>
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink-200/70 dark:bg-ink-900 dark:ring-ink-800">
          <Field label="E-mail">
            <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          {mode !== 'magic' && (
            <Field label="Password">
              <Input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? '…' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send magic link'}
          </Button>
          {msg && <p className="text-center text-sm text-ink-600 dark:text-ink-300">{msg}</p>}
          <div className="flex justify-between text-sm">
            <button type="button" className="text-sage-700 dark:text-sage-300" onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}>
              {mode === 'signup' ? 'I have an account' : 'Create account'}
            </button>
            <button type="button" className="text-ink-500" onClick={() => setMode(mode === 'magic' ? 'signin' : 'magic')}>
              {mode === 'magic' ? 'Use password' : 'Magic link'}
            </button>
          </div>
        </form>
        <p className="mt-6 text-center text-xs italic text-ink-400">No pressure. Just curiosity, reflection and growth.</p>
      </div>
    </div>
  );
}
