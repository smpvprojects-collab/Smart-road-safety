import { useState, FormEvent } from 'react';
import { Lock, LogOut } from 'lucide-react';
import { AuthSession, AuthStatus, VisitorQuery } from '../types';

interface TeamAccessSectionProps {
  authStatus: AuthStatus | null;
  session: AuthSession | null;
  queries: VisitorQuery[];
  onSetup: (email: string, password: string) => Promise<void>;
  onLogin: (email: string, password: string) => Promise<void>;
  onLogout: () => void;
}

const PRIVACY_POINTS = [
  {
    title: 'Road-focused capture',
    desc: 'Frames are framed to focus strictly on asphalt surfaces and damage rather than bystanders.',
  },
  {
    title: 'Location tagging',
    desc: 'GPS coordinates are attached solely to hazard reports to locate repairs and alert riders.',
  },
  {
    title: 'Controlled access',
    desc: 'Status verification, repair closure, and false-detection removal require authorized team sign-in.',
  },
  {
    title: 'Data maintenance',
    desc: 'Records stay updated as roads are patched so rider warnings remain accurate and relevant.',
  },
];

export function TeamAccessSection({
  authStatus,
  session,
  queries,
  onSetup,
  onLogin,
  onLogout,
}: TeamAccessSectionProps) {
  const [email, setEmail] = useState(authStatus?.teamEmail || 'team@alphagen.edu');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const needsSetup = authStatus !== null && !authStatus.configured;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      if (needsSetup) {
        await onSetup(email.trim(), password);
        setFeedback({ type: 'ok', text: 'Team password saved and signed in. Maintenance controls are now unlocked.' });
      } else {
        await onLogin(email.trim(), password);
        setFeedback({ type: 'ok', text: 'Signed in. Maintenance controls are unlocked above.' });
      }
      setPassword('');
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Authentication request failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="privacy" className="border-b border-plum-950/10 bg-surface py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold text-accent">Data and privacy</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-plum-950 sm:text-4xl">
              Collect only what the system needs
            </h2>
            <p className="mt-3 text-base text-plum-700">
              Clear capture boundaries and controlled maintenance access keep hazard records trustworthy and purposeful.
            </p>

            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {PRIVACY_POINTS.map((pt) => (
                <div key={pt.title} className="border-t border-plum-950/10 pt-4">
                  <h3 className="text-sm font-semibold text-plum-950">{pt.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-plum-700">{pt.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-plum-950/10 bg-canvas p-6 sm:p-8 lg:col-span-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 text-accent" aria-hidden="true" />
                <h3 className="font-display text-lg font-bold text-plum-950">
                  {session
                    ? 'Maintenance team signed in'
                    : needsSetup
                      ? 'Set up team password'
                      : 'Team authorization sign in'}
                </h3>
              </div>

              {session && (
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    setFeedback({ type: 'ok', text: 'Signed out.' });
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-plum-950/15 bg-surface px-3 py-1.5 text-xs font-semibold text-plum-900 hover:bg-surface-tint"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign out
                </button>
              )}
            </div>

            {!session ? (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <p className="text-xs leading-relaxed text-plum-700">
                  {needsSetup
                    ? 'First-run setup: choose an email and password (at least 8 characters) to lock maintenance actions to Team Alpha Gen.'
                    : 'Enter your authorized team credentials to verify hazards, mark repairs complete, remove false detections, and review visitor questions.'}
                </p>

                <div>
                  <label htmlFor="team-email" className="mb-1.5 block text-xs font-semibold text-plum-900">
                    Team email
                  </label>
                  <input
                    id="team-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full rounded-lg border border-plum-950/15 bg-surface px-3.5 py-2.5 text-sm text-plum-950 focus:border-accent"
                  />
                </div>

                <div>
                  <label htmlFor="team-password" className="mb-1.5 block text-xs font-semibold text-plum-900">
                    {needsSetup ? 'Create password (min. 8 characters)' : 'Password'}
                  </label>
                  <input
                    id="team-password"
                    type="password"
                    minLength={needsSetup ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete={needsSetup ? 'new-password' : 'current-password'}
                    className="w-full rounded-lg border border-plum-950/15 bg-surface px-3.5 py-2.5 text-sm text-plum-950 focus:border-accent"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[44px] w-full rounded-lg bg-plum-950 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-plum-900 disabled:opacity-60"
                >
                  {busy
                    ? 'Working...'
                    : needsSetup
                      ? 'Save Password & Sign In'
                      : 'Sign In as Team'}
                </button>
              </form>
            ) : (
              <div className="mt-5 space-y-5">
                <p className="text-sm text-plum-700">
                  Signed in as <strong className="font-semibold text-plum-950">{session.user.email}</strong>. Hazard verification and repair controls are active in the Live Console.
                </p>

                <div className="border-t border-plum-950/10 pt-5">
                  <h4 className="text-sm font-semibold text-plum-950">
                    Submitted visitor queries ({queries.length})
                  </h4>
                  {queries.length === 0 ? (
                    <p className="mt-2 text-xs text-plum-500">
                      No questions submitted yet. New entries from the contact form appear here automatically.
                    </p>
                  ) : (
                    <div className="mt-3 max-h-56 divide-y divide-plum-950/10 overflow-y-auto rounded-lg border border-plum-950/10 bg-surface">
                      {queries.map((q) => (
                        <div key={q.id} className="p-3.5">
                          <p className="text-xs text-plum-500">
                            <strong className="font-semibold text-plum-950">{q.name}</strong>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>{q.email}</span>
                          </p>
                          <p className="mt-1 text-sm text-plum-700">{q.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {feedback && (
              <p
                className={`mt-4 text-xs font-medium ${feedback.type === 'ok' ? 'text-emerald-700' : 'text-red-700'}`}
                role="status"
              >
                {feedback.text}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
