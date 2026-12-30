import { useState, FormEvent } from 'react';
import { ValidationEntry } from '../types';

interface ValidationSectionProps {
  entries: ValidationEntry[];
  loading: boolean;
  onAddValidation: (payload: Omit<ValidationEntry, 'id' | 'createdAt'>) => Promise<void>;
}

const CHECK_AREAS = [
  { title: 'Detection', desc: 'Compare AI predictions with manually reviewed road photos.' },
  { title: 'Location', desc: 'Verify GPS coordinates against the physical pothole position.' },
  { title: 'Upload', desc: 'Confirm reports sync reliably after weak-signal gaps.' },
  { title: 'App display', desc: 'Check that corridor pins and linked images render accurately.' },
  { title: 'Voice', desc: 'Validate that warnings remain clear, timely, and non-distracting.' },
];

export function ValidationSection({ entries, loading, onAddValidation }: ValidationSectionProps) {
  const [testLocation, setTestLocation] = useState('');
  const [gpsErrorMeters, setGpsErrorMeters] = useState('2.5');
  const [voiceClarityRating, setVoiceClarityRating] = useState('5');
  const [aiMatchedManual, setAiMatchedManual] = useState(true);
  const [uploadSynced, setUploadSynced] = useState(true);
  const [riderFeedback, setRiderFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus(null);
    if (!testLocation.trim()) {
      setStatus({ type: 'err', text: 'Enter the test road or junction name.' });
      return;
    }

    setSubmitting(true);
    try {
      await onAddValidation({
        testLocation: testLocation.trim(),
        gpsErrorMeters: Math.max(0, Number(gpsErrorMeters) || 0),
        voiceClarityRating: Math.min(5, Math.max(1, Number(voiceClarityRating) || 5)),
        aiMatchedManual,
        uploadSynced,
        riderFeedback: riderFeedback.trim() || 'No additional remarks.',
      });
      setTestLocation('');
      setRiderFeedback('');
      setStatus({ type: 'ok', text: 'Field validation run recorded.' });
    } catch (err) {
      setStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save validation run.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="validation" className="border-b border-plum-950/10 bg-canvas py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-accent">Evidence and validation</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-plum-950 sm:text-4xl">
            Test the complete journey
          </h2>
          <p className="mt-3 text-base text-plum-700">
            Field testing validates every link from frame detection and GPS accuracy to offline upload recovery and rider audio clarity.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CHECK_AREAS.map((area) => (
            <div key={area.title} className="rounded-xl border border-plum-950/10 bg-surface p-5">
              <h3 className="text-sm font-semibold text-plum-950">{area.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-plum-700">{area.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid items-start gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-plum-950/10 bg-surface p-6 sm:p-8 lg:col-span-5"
          >
            <h3 className="font-display text-lg font-bold text-plum-950">Log field test evidence</h3>
            <p className="mt-1 text-xs text-plum-500">Entries persist in the backend database.</p>

            <div className="mt-5 grid gap-4">
              <div>
                <label htmlFor="val-location" className="mb-1.5 block text-xs font-semibold text-plum-900">
                  Test road or stretch
                </label>
                <input
                  id="val-location"
                  type="text"
                  value={testLocation}
                  onChange={(e) => setTestLocation(e.target.value)}
                  placeholder="e.g., Morampudi Junction Stretch"
                  required
                  className="w-full rounded-lg border border-plum-950/15 bg-canvas px-3.5 py-2.5 text-sm text-plum-950 focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="val-gps-err" className="mb-1.5 block text-xs font-semibold text-plum-900">
                    GPS error (meters)
                  </label>
                  <input
                    id="val-gps-err"
                    type="number"
                    step="0.1"
                    min="0"
                    value={gpsErrorMeters}
                    onChange={(e) => setGpsErrorMeters(e.target.value)}
                    required
                    className="w-full rounded-lg border border-plum-950/15 bg-canvas px-3.5 py-2.5 font-mono text-sm text-plum-950 tabular-nums focus:border-accent"
                  />
                </div>
                <div>
                  <label htmlFor="val-voice" className="mb-1.5 block text-xs font-semibold text-plum-900">
                    Voice clarity (1–5)
                  </label>
                  <input
                    id="val-voice"
                    type="number"
                    min="1"
                    max="5"
                    value={voiceClarityRating}
                    onChange={(e) => setVoiceClarityRating(e.target.value)}
                    required
                    className="w-full rounded-lg border border-plum-950/15 bg-canvas px-3.5 py-2.5 font-mono text-sm text-plum-950 tabular-nums focus:border-accent"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-plum-900">
                  <input
                    type="checkbox"
                    checked={aiMatchedManual}
                    onChange={(e) => setAiMatchedManual(e.target.checked)}
                    className="h-4 w-4 rounded accent-accent"
                  />
                  AI matched manual check
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-plum-900">
                  <input
                    type="checkbox"
                    checked={uploadSynced}
                    onChange={(e) => setUploadSynced(e.target.checked)}
                    className="h-4 w-4 rounded accent-accent"
                  />
                  Upload synced cleanly
                </label>
              </div>

              <div>
                <label htmlFor="val-feedback" className="mb-1.5 block text-xs font-semibold text-plum-900">
                  Rider feedback
                </label>
                <textarea
                  id="val-feedback"
                  rows={2}
                  value={riderFeedback}
                  onChange={(e) => setRiderFeedback(e.target.value)}
                  placeholder="Alert timing, visibility, or false detections..."
                  className="w-full rounded-lg border border-plum-950/15 bg-canvas px-3.5 py-2.5 text-sm text-plum-950 focus:border-accent"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
              >
                {submitting ? 'Saving...' : 'Record Validation Run'}
              </button>

              {status && (
                <p
                  className={`text-xs font-medium ${status.type === 'ok' ? 'text-emerald-700' : 'text-red-700'}`}
                  role="status"
                >
                  {status.text}
                </p>
              )}
            </div>
          </form>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-plum-950/10 bg-surface">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="border-b border-plum-950/10 bg-canvas text-xs font-semibold text-plum-700">
                    <tr>
                      <th className="px-5 py-3.5">Test stretch &amp; feedback</th>
                      <th className="px-4 py-3.5 text-right">GPS error</th>
                      <th className="px-4 py-3.5 text-right">Voice</th>
                      <th className="px-5 py-3.5 text-right">Checks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-plum-950/10">
                    {loading ? (
                      <tr>
                        <td colSpan={4} className="px-5 py-8 text-center text-sm text-plum-500">
                          Loading field validation logs...
                        </td>
                      </tr>
                    ) : entries.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-5 py-8 text-center text-sm text-plum-500">
                          No validation runs logged yet. Record your first test run to start tracking accuracy.
                        </td>
                      </tr>
                    ) : (
                      entries.map((v) => (
                        <tr key={v.id} className="align-top transition-colors hover:bg-canvas/50">
                          <td className="px-5 py-4">
                            <p className="font-medium text-plum-950">{v.testLocation}</p>
                            <p className="mt-1 text-xs leading-relaxed text-plum-700">{v.riderFeedback}</p>
                          </td>
                          <td className="px-4 py-4 text-right font-mono text-xs text-plum-900 tabular-nums whitespace-nowrap">
                            {v.gpsErrorMeters.toFixed(1)} m
                          </td>
                          <td className="px-4 py-4 text-right font-mono text-xs text-plum-900 tabular-nums whitespace-nowrap">
                            {v.voiceClarityRating}/5
                          </td>
                          <td className="px-5 py-4 text-right text-xs text-plum-700 whitespace-nowrap">
                            <span>{v.aiMatchedManual ? 'AI matched' : 'AI mismatch'}</span>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>{v.uploadSynced ? 'Synced' : 'Pending'}</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
