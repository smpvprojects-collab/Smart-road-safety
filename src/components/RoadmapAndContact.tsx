import { useState, FormEvent } from 'react';

interface RoadmapAndContactProps {
  onSubmitQuery: (payload: { name: string; email: string; message: string }) => Promise<void>;
}

const RISKS = [
  {
    risk: 'Detection accuracy',
    challenge: 'Poor weather, glare, or low night lighting',
    mitigation: 'Test across varied conditions and review false detections manually.',
  },
  {
    risk: 'GPS precision',
    challenge: 'Location drift or wrong-lane pin placement',
    mitigation: 'Calibrate GPS hardware and validate coordinates on test stretches.',
  },
  {
    risk: 'Connectivity',
    challenge: 'Weak mobile upload signal along corridors',
    mitigation: 'Cache reports locally and batch-sync once signal returns.',
  },
  {
    risk: 'Rider distraction',
    challenge: 'Too many or poorly timed audio alerts',
    mitigation: 'Use concise spoken warnings and tune proximity trigger distance.',
  },
];

const PHASES = [
  {
    phase: 'Phase 01',
    title: 'Prototype',
    desc: 'Train the pothole detection model and assemble the compact vehicle-mounted capture kit.',
  },
  {
    phase: 'Phase 02',
    title: 'Field testing',
    desc: 'Measure detection accuracy and GPS error across wet, dry, and low-light roads.',
  },
  {
    phase: 'Phase 03',
    title: 'App launch',
    desc: 'Roll out the shared map view, linked photo records, offline sync, and voice warnings.',
  },
  {
    phase: 'Phase 04',
    title: 'Expansion',
    desc: 'Pilot municipal maintenance workflows and expand to cracks, waterlogging, and buses.',
  },
];

export function RoadmapAndContact({ onSubmitQuery }: RoadmapAndContactProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSending(true);
    try {
      await onSubmitQuery({
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      setName('');
      setEmail('');
      setMessage('');
      setFeedback({ type: 'ok', text: 'Your question has been saved for Team Alpha Gen.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to send your query right now.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <section id="roadmap" className="border-b border-plum-950/10 bg-canvas py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-accent">Risks and limitations</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-plum-950 sm:text-4xl">
              Plan for real-world conditions
            </h2>
            <p className="mt-3 text-base text-plum-700">
              Performance varies with weather, lighting, connectivity, and vehicle vibration.
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl border border-plum-950/10 bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-b border-plum-950/10 bg-canvas text-xs font-semibold text-plum-700">
                  <tr>
                    <th className="px-6 py-4">Risk area</th>
                    <th className="px-6 py-4">Field challenge</th>
                    <th className="px-6 py-4">Planned mitigation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-plum-950/10">
                  {RISKS.map((row) => (
                    <tr key={row.risk}>
                      <td className="px-6 py-4 font-semibold text-plum-950">{row.risk}</td>
                      <td className="px-6 py-4 text-plum-700">{row.challenge}</td>
                      <td className="px-6 py-4 text-plum-900">{row.mitigation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-16 border-t border-plum-950/10 pt-14">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-accent">Development roadmap</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-plum-950 sm:text-3xl">
                Build, test, launch, and expand
              </h2>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {PHASES.map((item) => (
                <div key={item.phase} className="rounded-xl border border-plum-950/10 bg-surface p-6">
                  <p className="font-mono text-xs font-medium text-accent tabular-nums">{item.phase}</p>
                  <h3 className="mt-2 font-display text-lg font-semibold text-plum-950">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-plum-700">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="contact" className="bg-surface py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid items-center gap-10 rounded-3xl bg-plum-950 p-8 text-white sm:p-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-medium text-white/70">Smart Road Safety System</p>
              <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
                Safer roads start with earlier awareness.
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-white/80">
                A connected approach to detecting potholes, mapping hazards with photo evidence, and warning riders aloud before impact.
              </p>
              <p className="mt-6 text-sm text-white/75">
                <strong className="font-semibold text-white">Team Alpha Gen</strong>
                <span aria-hidden="true" className="mx-2">·</span>
                <span>GIET Polytechnic, Rajahmundry</span>
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm lg:col-span-6"
            >
              <h3 className="font-display text-lg font-semibold text-white">Questions about the project?</h3>
              <p className="mt-1 text-xs text-white/75">
                Submissions are stored for review by Team Alpha Gen inside the Team Access panel.
              </p>

              <div className="mt-5 space-y-3.5">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  aria-label="Your name"
                  required
                  className="w-full rounded-lg border border-white/20 bg-white px-3.5 py-2.5 text-sm text-plum-950 placeholder:text-plum-500/70"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email"
                  aria-label="Your email"
                  required
                  className="w-full rounded-lg border border-white/20 bg-white px-3.5 py-2.5 text-sm text-plum-950 placeholder:text-plum-500/70"
                />
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ask about our prototype, testing results, or roadmap..."
                  aria-label="Your question"
                  required
                  className="w-full rounded-lg border border-white/20 bg-white px-3.5 py-2.5 text-sm text-plum-950 placeholder:text-plum-500/70"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="min-h-[44px] w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-plum-950 transition-colors hover:bg-accent-soft disabled:opacity-70"
                >
                  {sending ? 'Sending...' : 'Send Query'}
                </button>
                {feedback && (
                  <p
                    className={`text-xs font-medium ${
                      feedback.type === 'ok' ? 'text-emerald-300' : 'text-red-300'
                    }`}
                    role="status"
                  >
                    {feedback.text}
                  </p>
                )}
              </div>
            </form>
          </div>
        </div>
      </section>

      <footer className="border-t border-plum-950/10 bg-canvas py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-plum-500">
          <p>Smart Road Safety System · Team Alpha Gen · GIET Polytechnic, Rajahmundry</p>
          <div className="flex items-center gap-5">
            <a href="#overview" className="hover:text-plum-950">Overview</a>
            <a href="#console" className="hover:text-plum-950">Live Console</a>
            <a href="#privacy" className="hover:text-plum-950">Team Access</a>
          </div>
        </div>
      </footer>
    </>
  );
}
