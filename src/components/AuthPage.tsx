import React, { useState } from 'react';
import { AlertCircle, KeyRound, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import type { AuthUser } from '../types/disaster';

interface AuthPageProps {
  authUser: AuthUser | null;
  onAuthSuccess: (user: AuthUser, token: string) => void;
  onLogout: () => void;
  firebaseConfigured: boolean;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  authUser,
  onAuthSuccess,
  onLogout,
  firebaseConfigured,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AuthUser['role']>('Incident Commander');
  const [organization, setOrganization] = useState('Regional Emergency Operations');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { email, password }
          : { name, email, password, role, organization };

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.message || 'Authentication request failed.');
      }
      onAuthSuccess(data.user, data.token);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoOperatorLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const resp = await fetch('/api/auth/demo', { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.message || 'Demo login failed.');
      onAuthSuccess(data.user, data.token);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  if (authUser) {
    return (
      <section
        aria-labelledby="active-session-heading"
        className="max-w-lg mx-auto bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-6 space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center">
            <ShieldCheck
              className="w-5 h-5 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
          </div>
          <div>
            <h2
              id="active-session-heading"
              className="font-display text-lg font-semibold text-slate-900 dark:text-white"
            >
              Signed In
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {firebaseConfigured
                ? 'Connected with Firebase Auth'
                : 'Active encrypted responder session'}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <div>
            <dt className="text-slate-600 dark:text-slate-400">Name</dt>
            <dd className="text-slate-900 dark:text-white font-semibold mt-0.5">
              {authUser.name}
            </dd>
          </div>
          <div>
            <dt className="text-slate-600 dark:text-slate-400">Role</dt>
            <dd className="text-orange-600 dark:text-orange-400 font-semibold mt-0.5">
              {authUser.role}
            </dd>
          </div>
          <div>
            <dt className="text-slate-600 dark:text-slate-400">Email</dt>
            <dd className="text-slate-800 dark:text-slate-200 font-mono mt-0.5 truncate">
              {authUser.email}
            </dd>
          </div>
          <div>
            <dt className="text-slate-600 dark:text-slate-400">Organization</dt>
            <dd className="text-slate-800 dark:text-slate-200 mt-0.5 truncate">
              {authUser.organization}
            </dd>
          </div>
        </dl>

        <button
          type="button"
          onClick={onLogout}
          className="w-full py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-sm font-medium text-white cursor-pointer"
        >
          Sign Out of Operator Session
        </button>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="operator-access-heading"
      className="max-w-md mx-auto bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-6 space-y-5"
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <KeyRound
            className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400"
            aria-hidden="true"
          />
          <span>
            {firebaseConfigured ? 'Firebase Auth Connected' : 'Secure Server Sign-In'}
          </span>
        </div>
        <h2
          id="operator-access-heading"
          className="font-display text-xl font-bold text-slate-900 dark:text-white"
        >
          Responder Sign In
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Sign in or register an operator account so you can review and approve field
          response plans.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Authentication mode"
        className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          onClick={() => {
            setMode('login');
            setError('');
          }}
          className={`py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
            mode === 'login'
              ? 'bg-orange-600 text-white'
              : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          onClick={() => {
            setMode('register');
            setError('');
          }}
          className={`py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
            mode === 'register'
              ? 'bg-orange-600 text-white'
              : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Register Operator
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'register' && (
          <>
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Dr. Aarav Mehta"
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="auth-role"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Command Role
                </label>
                <select
                  id="auth-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as AuthUser['role'])}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="Incident Commander">Incident Commander</option>
                  <option value="GIS Analyst">GIS Analyst</option>
                  <option value="Field Responder">Field Responder</option>
                  <option value="Relief Coordinator">Relief Coordinator</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="auth-org"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Agency / Unit
                </label>
                <input
                  id="auth-org"
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Official Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="operator@agency.gov"
            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="p-2.5 rounded-lg bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 flex items-center gap-2 text-xs text-red-900 dark:text-red-200"
          >
            <AlertCircle
              className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-sm font-semibold text-white cursor-pointer"
        >
          {mode === 'login' ? (
            <LogIn className="w-4 h-4" aria-hidden="true" />
          ) : (
            <UserPlus className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{mode === 'login' ? 'Sign In' : 'Create Responder Account'}</span>
        </button>
      </form>

      <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          disabled={loading}
          onClick={handleDemoOperatorLogin}
          className="w-full py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
        >
          Try Demo Commander Account
        </button>
      </div>
    </section>
  );
};
