import { useState, useRef, FormEvent } from 'react';
import {
  Volume2,
  MapPin,
  LocateFixed,
  Sparkles,
  UploadCloud,
  RefreshCw,
  Search,
  CheckCircle2,
  Wrench,
  Trash2,
} from 'lucide-react';
import { HazardRecord, HazardSeverity, HazardStatus, OfflineHazardDraft } from '../types';
import { SafeImage } from './SafeImage';

interface LiveConsoleProps {
  hazards: HazardRecord[];
  loading: boolean;
  error: string | null;
  selectedId: string | null;
  onSelectHazard: (id: string) => void;
  statusFilter: string;
  severityFilter: string;
  searchQuery: string;
  onStatusFilterChange: (val: string) => void;
  onSeverityFilterChange: (val: string) => void;
  onSearchQueryChange: (val: string) => void;
  offlineQueue: OfflineHazardDraft[];
  onQueueOffline: (draft: OfflineHazardDraft) => void;
  onSyncOffline: () => Promise<void>;
  onCreateHazard: (formData: FormData) => Promise<void>;
  onUpdateStatus: (id: string, status: HazardStatus) => Promise<void>;
  onDeleteHazard: (id: string) => Promise<void>;
  isAuthorized: boolean;
}

const STATUS_LABEL_STYLE: Record<HazardStatus, string> = {
  open: 'text-red-700',
  verified: 'text-accent',
  repaired: 'text-emerald-700',
};

const PIN_BG_STYLE: Record<HazardStatus, string> = {
  open: 'bg-red-600 text-white',
  verified: 'bg-accent text-white',
  repaired: 'bg-emerald-700 text-white',
};

const PIN_POSITIONS = [
  { top: '24%', left: '53%' },
  { top: '44%', left: '46%' },
  { top: '63%', left: '55%' },
  { top: '79%', left: '44%' },
  { top: '34%', left: '42%' },
  { top: '71%', left: '58%' },
];

export function LiveConsole({
  hazards,
  loading,
  error,
  selectedId,
  onSelectHazard,
  statusFilter,
  severityFilter,
  searchQuery,
  onStatusFilterChange,
  onSeverityFilterChange,
  onSearchQueryChange,
  offlineQueue,
  onQueueOffline,
  onSyncOffline,
  onCreateHazard,
  onUpdateStatus,
  onDeleteHazard,
  isAuthorized,
}: LiveConsoleProps) {
  const [offlineMode, setOfflineMode] = useState(false);
  const [roadName, setRoadName] = useState('');
  const [lat, setLat] = useState('17.0041');
  const [lng, setLng] = useState('81.7982');
  const [severity, setSeverity] = useState<HazardSeverity>('medium');
  const [aiConfidence, setAiConfidence] = useState('0.91');
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedHazard = hazards.find((h) => h.id === selectedId) || hazards[0] || null;

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setFeedback({ type: 'err', text: 'Geolocation is unavailable in this browser; keeping Rajahmundry coordinates.' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        setFeedback({ type: 'ok', text: 'Updated coordinates from device GPS.' });
      },
      () => {
        setFeedback({ type: 'err', text: 'Location permission declined; keeping default test coordinates.' });
      },
      { timeout: 6000 },
    );
  };

  const handleSimulateConfidence = () => {
    const score = (0.78 + Math.random() * 0.2).toFixed(2);
    setAiConfidence(score);
  };

  const handlePlayVoiceAlert = () => {
    const message = selectedHazard
      ? `Warning. ${selectedHazard.severity} severity pothole reported on ${selectedHazard.roadName}.`
      : 'Warning. Pothole reported ahead. Slow down and check the lane surface.';

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.rate = 0.98;
      window.speechSynthesis.speak(utterance);
      setVoiceFeedback(`Spoken: "${message}"`);
    } else {
      setVoiceFeedback(`Audio preview unavailable in this browser. Alert text: "${message}"`);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    const parsedConf = Number(aiConfidence);

    if (!roadName.trim()) {
      setFeedback({ type: 'err', text: 'Enter the road or street name.' });
      return;
    }
    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
      setFeedback({ type: 'err', text: 'Enter valid numeric latitude and longitude values.' });
      return;
    }

    if (offlineMode) {
      onQueueOffline({
        tempId: `draft-${Date.now()}`,
        roadName: roadName.trim(),
        lat: Number(parsedLat.toFixed(6)),
        lng: Number(parsedLng.toFixed(6)),
        severity,
        aiConfidence: Number.isFinite(parsedConf) ? Math.min(0.99, Math.max(0.5, parsedConf)) : 0.88,
        notes: notes.trim(),
        createdAt: new Date().toISOString(),
      });
      setFeedback({
        type: 'ok',
        text: 'Weak signal mode active: report cached locally. Sync when back online.',
      });
      setRoadName('');
      setNotes('');
      setPhotoFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('roadName', roadName.trim());
    formData.append('lat', String(parsedLat));
    formData.append('lng', String(parsedLng));
    formData.append('severity', severity);
    formData.append('aiConfidence', String(parsedConf));
    formData.append('notes', notes.trim());
    if (photoFile) {
      formData.append('photo', photoFile);
    }

    setSubmitting(true);
    try {
      await onCreateHazard(formData);
      setFeedback({ type: 'ok', text: 'Hazard report saved to the database.' });
      setRoadName('');
      setNotes('');
      setPhotoFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save hazard report.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setFeedback(null);
    try {
      await onSyncOffline();
      setOfflineMode(false);
      setFeedback({ type: 'ok', text: 'Cached reports synced to the server.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not sync cached reports.',
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleAdminAction = async (id: string, action: 'verified' | 'repaired' | 'delete') => {
    setBusyId(id);
    setFeedback(null);
    try {
      if (action === 'delete') {
        await onDeleteHazard(id);
      } else {
        await onUpdateStatus(id, action);
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Action failed. Check team sign-in.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section id="console" className="border-b border-plum-950/10 bg-surface py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-accent">Live application console</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-plum-950 sm:text-4xl">
              Map preview, photo upload &amp; offline sync
            </h2>
            <p className="mt-3 text-base text-plum-700">
              Select a corridor pin to hear a voice warning, submit a new detection with road imagery, or simulate weak signal caching.
            </p>
          </div>
          {offlineQueue.length > 0 && (
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-plum-950 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-plum-900 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
              Sync cached reports ({offlineQueue.length})
            </button>
          )}
        </div>

        <div className="mt-10 grid items-start gap-8 lg:grid-cols-12">
          {/* Interactive Mobile App Preview */}
          <div className="lg:col-span-5">
            <div className="mx-auto max-w-md overflow-hidden rounded-[2rem] border border-plum-950/15 bg-plum-950 p-3 shadow-sm">
              <div className="overflow-hidden rounded-[1.4rem] bg-surface">
                <div className="flex items-center justify-between bg-plum-900 px-5 py-3.5 text-xs font-semibold text-white">
                  <span>RoadGuard Map</span>
                  <span className="font-mono font-normal text-white/80">
                    {offlineMode ? 'Offline cache' : 'Connected'}
                  </span>
                </div>

                <div className="road-grid-bg relative h-56 overflow-hidden border-b border-plum-950/10">
                  <div
                    className="absolute left-1/2 top-[-12%] h-[125%] w-16 -translate-x-1/2 rotate-[8deg] border-x-2 border-white/85 bg-slate-700"
                    aria-hidden="true"
                  >
                    <div className="mx-auto h-full w-0.5 bg-[repeating-linear-gradient(to_bottom,#facc15_0_12px,transparent_12px_24px)]" />
                  </div>

                  {hazards.slice(0, 6).map((item, idx) => {
                    const pos = PIN_POSITIONS[idx % PIN_POSITIONS.length];
                    const isSelected = selectedHazard?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectHazard(item.id)}
                        style={{ top: pos.top, left: pos.left }}
                        className={`absolute flex -translate-x-1/2 -translate-y-full items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold shadow-sm transition-transform ${
                          PIN_BG_STYLE[item.status]
                        } ${isSelected ? 'z-10 scale-110 ring-2 ring-amber-300' : 'hover:scale-105'}`}
                        aria-label={`Select hazard ${idx + 1}: ${item.roadName}`}
                      >
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        <span className="font-mono tabular-nums">{idx + 1}</span>
                      </button>
                    );
                  })}

                  {hazards.length === 0 && (
                    <div className="absolute inset-0 flex items-center justify-center bg-surface/65 p-4 text-center text-xs font-medium text-plum-700">
                      No pins match the current filters.
                    </div>
                  )}
                </div>

                <div className="space-y-4 p-5">
                  {selectedHazard ? (
                    <>
                      <div className="overflow-hidden rounded-lg border border-plum-950/10 bg-plum-950">
                        <SafeImage
                          src={selectedHazard.photoUrl}
                          alt={`Road surface inspection photo for ${selectedHazard.roadName}`}
                          className="aspect-[4/3] w-full object-cover"
                        />
                      </div>

                      <div>
                        <p className="text-xs font-medium text-plum-500">
                          <span className={`font-semibold capitalize ${STATUS_LABEL_STYLE[selectedHazard.status]}`}>
                            {selectedHazard.status}
                          </span>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="capitalize">{selectedHazard.severity} severity</span>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="font-mono tabular-nums">
                            {Math.round(selectedHazard.aiConfidence * 100)}% confidence
                          </span>
                        </p>
                        <h3 className="mt-1 font-display text-base font-semibold text-plum-950">
                          {selectedHazard.roadName}
                        </h3>
                        <p className="mt-1 font-mono text-xs text-plum-500 tabular-nums">
                          {selectedHazard.lat.toFixed(4)}° N, {selectedHazard.lng.toFixed(4)}° E
                        </p>
                      </div>
                    </>
                  ) : (
                    <p className="py-6 text-center text-sm text-plum-500">
                      Add a hazard report or clear filters to inspect a mapped pin.
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handlePlayVoiceAlert}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Play Voice Alert
                  </button>

                  {voiceFeedback && (
                    <p className="text-xs leading-relaxed text-plum-700" role="status">
                      {voiceFeedback}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Report New Hazard Form */}
          <form
            id="report-form"
            onSubmit={handleSubmit}
            className="rounded-2xl border border-plum-950/10 bg-canvas p-6 sm:p-8 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-plum-950/10 pb-5">
              <div>
                <h3 className="font-display text-xl font-bold text-plum-950">Report detected hazard</h3>
                <p className="mt-1 text-sm text-plum-700">
                  Stores image uploads, GPS coordinates, and AI confidence directly on the server.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-plum-900 select-none">
                <input
                  type="checkbox"
                  checked={offlineMode}
                  onChange={(e) => setOfflineMode(e.target.checked)}
                  className="h-4 w-4 rounded accent-accent"
                />
                Simulate weak signal (offline cache)
              </label>
            </div>

            <div className="mt-6 grid gap-5">
              <div>
                <label htmlFor="road-name" className="mb-1.5 block text-xs font-semibold text-plum-900">
                  Road or street name
                </label>
                <input
                  id="road-name"
                  type="text"
                  value={roadName}
                  onChange={(e) => setRoadName(e.target.value)}
                  placeholder="e.g., Kotipalli Bus Stand Road"
                  required
                  className="w-full rounded-lg border border-plum-950/15 bg-surface px-3.5 py-2.5 text-sm text-plum-950 placeholder:text-plum-500/60 focus:border-accent"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="hazard-lat" className="mb-1.5 block text-xs font-semibold text-plum-900">
                    Latitude
                  </label>
                  <input
                    id="hazard-lat"
                    type="number"
                    step="0.000001"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    required
                    className="w-full rounded-lg border border-plum-950/15 bg-surface px-3.5 py-2.5 font-mono text-sm text-plum-950 tabular-nums focus:border-accent"
                  />
                </div>
                <div>
                  <label htmlFor="hazard-lng" className="mb-1.5 block text-xs font-semibold text-plum-900">
                    Longitude
                  </label>
                  <input
                    id="hazard-lng"
                    type="number"
                    step="0.000001"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    required
                    className="w-full rounded-lg border border-plum-950/15 bg-surface px-3.5 py-2.5 font-mono text-sm text-plum-950 tabular-nums focus:border-accent"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleUseGps}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-plum-950/15 bg-surface px-3.5 py-2 text-xs font-semibold text-plum-900 transition-colors hover:bg-surface-tint"
                >
                  <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                  Use device GPS
                </button>
                <button
                  type="button"
                  onClick={handleSimulateConfidence}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-plum-950/15 bg-surface px-3.5 py-2 text-xs font-semibold text-plum-900 transition-colors hover:bg-surface-tint"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Simulate confidence
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="hazard-severity" className="mb-1.5 block text-xs font-semibold text-plum-900">
                    Severity level
                  </label>
                  <select
                    id="hazard-severity"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as HazardSeverity)}
                    className="w-full rounded-lg border border-plum-950/15 bg-surface px-3.5 py-2.5 text-sm text-plum-950 focus:border-accent"
                  >
                    <option value="high">High hazard</option>
                    <option value="medium">Medium hazard</option>
                    <option value="low">Low hazard</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ai-confidence" className="mb-1.5 block text-xs font-semibold text-plum-900">
                    AI confidence (0.50 – 0.99)
                  </label>
                  <input
                    id="ai-confidence"
                    type="number"
                    step="0.01"
                    min="0.5"
                    max="0.99"
                    value={aiConfidence}
                    onChange={(e) => setAiConfidence(e.target.value)}
                    required
                    className="w-full rounded-lg border border-plum-950/15 bg-surface px-3.5 py-2.5 font-mono text-sm text-plum-950 tabular-nums focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="road-photo" className="mb-1.5 block text-xs font-semibold text-plum-900">
                  Road surface photo (optional, JPEG/PNG/WebP up to 5 MB)
                </label>
                <div className="flex items-center gap-3 rounded-lg border border-dashed border-plum-950/20 bg-surface px-3.5 py-2.5">
                  <UploadCloud className="h-4 w-4 shrink-0 text-plum-500" aria-hidden="true" />
                  <input
                    ref={fileInputRef}
                    id="road-photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-plum-700 file:mr-3 file:rounded-md file:border-0 file:bg-accent-soft file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-plum-950"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="hazard-notes" className="mb-1.5 block text-xs font-semibold text-plum-900">
                  Observation notes
                </label>
                <textarea
                  id="hazard-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Surface damage details, waterlogging, or lighting notes..."
                  className="w-full rounded-lg border border-plum-950/15 bg-surface px-3.5 py-2.5 text-sm text-plum-950 placeholder:text-plum-500/60 focus:border-accent"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {submitting
                    ? 'Saving...'
                    : offlineMode
                      ? 'Cache Report Offline'
                      : 'Save Hazard Report'}
                </button>
                {feedback && (
                  <p
                    className={`text-sm font-medium ${
                      feedback.type === 'ok' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                    role="status"
                  >
                    {feedback.text}
                  </p>
                )}
              </div>
            </div>
          </form>
        </div>

        {/* Filterable Database Feed */}
        <div className="mt-16 border-t border-plum-950/10 pt-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-bold text-plum-950">Stored hazard records</h3>
              <p className="mt-0.5 text-sm text-plum-700">
                {isAuthorized
                  ? 'Signed in as maintenance team: you can verify, mark repaired, or remove false detections.'
                  : 'Sign in under Team Access below to verify, update repair status, or remove false detections.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-500"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  placeholder="Search roads..."
                  aria-label="Search hazard records"
                  className="w-48 rounded-lg border border-plum-950/15 bg-canvas py-2 pl-9 pr-3 text-sm text-plum-950 placeholder:text-plum-500/70 focus:border-accent"
                />
              </div>

              <div className="inline-flex rounded-lg border border-plum-950/10 bg-canvas p-1" role="group" aria-label="Filter by status">
                {(['all', 'open', 'verified', 'repaired'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onStatusFilterChange(st)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === st
                        ? 'bg-surface text-plum-950 shadow-sm'
                        : 'text-plum-700 hover:text-plum-950'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <select
                value={severityFilter}
                onChange={(e) => onSeverityFilterChange(e.target.value)}
                aria-label="Filter by severity"
                className="rounded-lg border border-plum-950/15 bg-canvas px-3 py-2 text-xs font-semibold text-plum-950 focus:border-accent"
              >
                <option value="all">All severities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700" role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="overflow-hidden rounded-xl border border-plum-950/10 bg-canvas">
                  <div className="aspect-[4/3] w-full animate-pulse bg-surface-tint" />
                  <div className="space-y-2.5 p-5">
                    <div className="h-3 w-28 animate-pulse rounded bg-surface-tint" />
                    <div className="h-5 w-48 animate-pulse rounded bg-surface-tint" />
                    <div className="h-4 w-full animate-pulse rounded bg-surface-tint" />
                  </div>
                </div>
              ))}
            </div>
          ) : hazards.length === 0 ? (
            <div className="mt-8 rounded-xl border border-plum-950/10 bg-canvas p-10 text-center">
              <p className="font-display text-base font-semibold text-plum-950">No hazard reports match your filters</p>
              <p className="mt-1 text-sm text-plum-700">Try clearing search terms or submit a new road-surface report above.</p>
              <button
                type="button"
                onClick={() => {
                  onStatusFilterChange('all');
                  onSeverityFilterChange('all');
                  onSearchQueryChange('');
                }}
                className="mt-4 rounded-lg border border-plum-950/15 bg-surface px-4 py-2 text-xs font-semibold text-plum-950 hover:bg-surface-tint"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {hazards.map((item) => {
                const isBusy = busyId === item.id;
                const isSelected = selectedHazard?.id === item.id;
                return (
                  <article
                    key={item.id}
                    className={`flex flex-col overflow-hidden rounded-xl border bg-surface transition-colors ${
                      isSelected ? 'border-accent' : 'border-plum-950/10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectHazard(item.id)}
                      className="block w-full overflow-hidden bg-plum-950 text-left"
                    >
                      <SafeImage
                        src={item.photoUrl}
                        alt={`Road surface photo for ${item.roadName}`}
                        className="aspect-[4/3] w-full object-cover transition-transform duration-200 hover:scale-[1.02]"
                      />
                    </button>

                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs font-medium text-plum-500">
                        <span className={`font-semibold capitalize ${STATUS_LABEL_STYLE[item.status]}`}>
                          {item.status}
                        </span>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span className="capitalize">{item.severity}</span>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span className="font-mono tabular-nums">{Math.round(item.aiConfidence * 100)}% AI</span>
                      </p>

                      <h4 className="mt-1.5 font-display text-base font-semibold text-plum-950">
                        {item.roadName}
                      </h4>
                      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-plum-700">{item.notes}</p>
                      <p className="mt-4 font-mono text-xs text-plum-500 tabular-nums">
                        {item.lat.toFixed(4)}° N, {item.lng.toFixed(4)}° E
                      </p>

                      {isAuthorized && (
                        <div className="mt-4 flex flex-wrap gap-2 border-t border-plum-950/10 pt-4">
                          <button
                            type="button"
                            disabled={isBusy || item.status === 'verified'}
                            onClick={() => handleAdminAction(item.id, 'verified')}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-plum-950/15 px-2.5 py-1 text-xs font-semibold text-plum-900 hover:bg-surface-tint disabled:opacity-40"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Verify
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || item.status === 'repaired'}
                            onClick={() => handleAdminAction(item.id, 'repaired')}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-plum-950/15 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
                          >
                            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                            Repaired
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleAdminAction(item.id, 'delete')}
                            className="ml-auto inline-flex min-h-[34px] items-center gap-1 rounded-md border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
