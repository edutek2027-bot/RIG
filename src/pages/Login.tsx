import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '../data/backend';
import { useStore } from '../data/store';
import { Button, Field, Input } from '../components/ui';
import { Logo } from '../components/Icon';
import { useT } from '../i18n';

export function Login() {
  const { session } = useStore();
  const t = useT();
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
    else if (mode === 'signup') setMsg(t('login.confirm'));
    else if (mode === 'magic') setMsg(t('login.inbox'));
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
          <Field label={t('login.email')}>
            <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          {mode !== 'magic' && (
            <Field label={t('login.password')}>
              <Input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? '…' : mode === 'signin' ? t('login.signIn') : mode === 'signup' ? t('login.create') : t('login.magic')}
          </Button>
          {msg && <p className="text-center text-sm text-ink-600 dark:text-ink-300">{msg}</p>}
          <div className="flex justify-between text-sm">
            <button type="button" className="text-sage-700 dark:text-sage-300" onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}>
              {mode === 'signup' ? t('login.have') : t('login.create')}
            </button>
            <button type="button" className="text-ink-500" onClick={() => setMode(mode === 'magic' ? 'signin' : 'magic')}>
              {mode === 'magic' ? t('login.usePassword') : t('login.magicLink')}
            </button>
          </div>
        </form>
        <p className="mt-6 text-center text-xs italic text-ink-400">{t('app.tagline2')}</p>
      </div>
    </div>
  );
}
