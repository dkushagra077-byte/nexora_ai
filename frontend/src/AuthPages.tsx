import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from './services';
import { FeatureHelpButton } from './FeatureHelp';
import { guides } from './guides';

export default function AuthPage({ mode, recovery }: { mode: 'login' | 'register' | 'reset' | 'update'; recovery: boolean }) {
  const title = { login: 'Welcome back', register: 'Create your account', reset: 'Reset your password', update: 'Set a new password' }[mode];
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth) return;
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('email') ?? '');
    const password = String(fields.get('password') ?? '');
    setBusy(true);
    setMessage('');
    try {
      if (mode === 'login') {
        const { error } = await auth.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate('/overview');
      } else if (mode === 'register') {
        const { data, error } = await auth.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + '/overview' } });
        if (error) throw error;
        if (data.session) navigate('/overview');
        else setMessage('Check your email for the confirmation link.');
      } else if (mode === 'reset') {
        const { error } = await auth.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/update-password' });
        if (error) throw error;
        setMessage('If the address has an account, you’ll receive a reset link.');
      } else if (recovery) {
        const { error } = await auth.auth.updateUser({ password });
        if (error) throw error;
        navigate('/overview');
      }
    } catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  }
  async function google() {
    if (!auth) return;
    const { error } = await auth.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/overview' } });
    if (error) setMessage(error.message);
  }
  return <section className="panel auth-panel"><div className="feature-heading"><h1>{title}</h1><FeatureHelpButton guide={guides[mode]}/></div>
    {!auth ? <p>Account access requires a configured Supabase project. You can still explore the sample workspace.</p>
      : mode === 'update' && !recovery ? <p>Open the password reset link from your email to continue.</p>
      : <form onSubmit={submit}>
        {mode !== 'update' && <label>Email<input type="email" name="email" autoComplete="email" required/></label>}
        {mode !== 'reset' && <label>Password<input type="password" name="password" minLength={mode === 'login' ? undefined : 8}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required/></label>}
        <button className="primary" disabled={busy}>{busy ? 'Please wait…' : title}</button>
      </form>}
    {auth && (mode === 'login' || mode === 'register') && <button className="subtle" onClick={google}>Continue with Google</button>}
    {message && <p role="status">{message}</p>}
    <div className="actions auth-links">
      {mode !== 'login' && <Link to="/login">Sign in</Link>}
      {mode === 'login' && <><Link to="/register">Create account</Link><Link to="/reset-password">Forgot password?</Link></>}
      <Link to="/overview">Sample workspace</Link>
    </div>
  </section>;
}
