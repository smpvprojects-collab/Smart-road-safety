/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import {
  AuthSession,
  AuthStatus,
  HazardRecord,
  HazardStatus,
  HealthSummary,
  OfflineHazardDraft,
  ValidationEntry,
  VisitorQuery,
} from './types';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ProjectOverview } from './components/ProjectOverview';
import { LiveConsole } from './components/LiveConsole';
import { ValidationSection } from './components/ValidationSection';
import { TeamAccessSection } from './components/TeamAccessSection';
import { RoadmapAndContact } from './components/RoadmapAndContact';

const OFFLINE_CACHE_KEY = 'srss_offline_hazards_v1';

function readOfflineQueue(): OfflineHazardDraft[] {
  try {
    const raw = localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.error === 'string' && data.error.trim()) {
      return data.error;
    }
  } catch {
    // Non-JSON response
  }
  return fallback;
}

export default function App() {
  const [health, setHealth] = useState<HealthSummary | null>(null);
  const [hazards, setHazards] = useState<HazardRecord[]>([]);
  const [hazardsLoading, setHazardsLoading] = useState(true);
  const [hazardsError, setHazardsError] = useState<string | null>(null);
  const [selectedHazardId, setSelectedHazardId] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [offlineQueue, setOfflineQueue] = useState<OfflineHazardDraft[]>(() => readOfflineQueue());

  const [validations, setValidations] = useState<ValidationEntry[]>([]);
  const [validationsLoading, setValidationsLoading] = useState(true);

  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  // Session token is held strictly in React state memory
  const [session, setSession] = useState<AuthSession | null>(null);
  const [queries, setQueries] = useState<VisitorQuery[]>([]);

  const fetchHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        setHealth(await res.json());
      }
    } catch {
      // Quiet fallback if health endpoint temporarily unreachable
    }
  }, []);

  const fetchHazards = useCallback(async () => {
    setHazardsLoading(true);
    setHazardsError(null);
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        severity: severityFilter,
        search: searchQuery.trim(),
      });
      const res = await fetch(`/api/hazards?${params.toString()}`);
      if (!res.ok) {
        throw new Error(await readErrorMessage(res, 'Failed to load hazard reports.'));
      }
      const list = (await res.json()) as HazardRecord[];
      setHazards(list);
      setSelectedHazardId((prev) =>
        prev && list.some((h) => h.id === prev) ? prev : list[0]?.id || null,
      );
    } catch (err) {
      setHazardsError(err instanceof Error ? err.message : 'Unable to fetch hazards.');
    } finally {
      setHazardsLoading(false);
    }
  }, [statusFilter, severityFilter, searchQuery]);

  const fetchValidations = useCallback(async () => {
    setValidationsLoading(true);
    try {
      const res = await fetch('/api/validation');
      if (res.ok) {
        setValidations(await res.json());
      }
    } finally {
      setValidationsLoading(false);
    }
  }, []);

  const fetchAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      if (res.ok) {
        setAuthStatus(await res.json());
      }
    } catch {
      // Ignore initial status error
    }
  }, []);

  const fetchQueries = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/queries', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setQueries(await res.json());
      }
    } catch {
      // Ignore query load error
    }
  }, []);

  useEffect(() => {
    fetchHealth();
    fetchValidations();
    fetchAuthStatus();
  }, [fetchHealth, fetchValidations, fetchAuthStatus]);

  useEffect(() => {
    fetchHazards();
  }, [fetchHazards]);

  useEffect(() => {
    try {
      localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(offlineQueue));
    } catch {
      // Storage quota unavailable
    }
  }, [offlineQueue]);

  useEffect(() => {
    if (session?.token) {
      fetchQueries(session.token);
    } else {
      setQueries([]);
    }
  }, [session, fetchQueries]);

  const handleQueueOffline = (draft: OfflineHazardDraft) => {
    setOfflineQueue((prev) => [draft, ...prev]);
  };

  const handleSyncOffline = async () => {
    if (offlineQueue.length === 0) return;
    const res = await fetch('/api/hazards/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: offlineQueue }),
    });
    if (!res.ok) {
      throw new Error(await readErrorMessage(res, 'Failed to sync cached reports.'));
    }
    setOfflineQueue([]);
    await Promise.all([fetchHazards(), fetchHealth()]);
  };

  const handleCreateHazard = async (formData: FormData) => {
    const res = await fetch('/api/hazards', {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      throw new Error(await readErrorMessage(res, 'Failed to save hazard report.'));
    }
    const created = (await res.json()) as HazardRecord;
    setSelectedHazardId(created.id);
    await Promise.all([fetchHazards(), fetchHealth()]);
  };

  const handleUpdateStatus = async (id: string, status: HazardStatus) => {
    if (!session?.token) {
      throw new Error('Sign in as the authorized team to update hazard status.');
    }
    const res = await fetch(`/api/hazards/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      throw new Error(await readErrorMessage(res, 'Failed to update hazard status.'));
    }
    await Promise.all([fetchHazards(), fetchHealth()]);
  };

  const handleDeleteHazard = async (id: string) => {
    if (!session?.token) {
      throw new Error('Sign in as the authorized team to remove detections.');
    }
    const res = await fetch(`/api/hazards/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${session.token}` },
    });
    if (!res.ok) {
      throw new Error(await readErrorMessage(res, 'Failed to remove hazard record.'));
    }
    await Promise.all([fetchHazards(), fetchHealth()]);
  };

  const handleAddValidation = async (payload: Omit<ValidationEntry, 'id' | 'createdAt'>) => {
    const res = await fetch('/api/validation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(await readErrorMessage(res, 'Could not record validation run.'));
    }
    await Promise.all([fetchValidations(), fetchHealth()]);
  };

  const handleSetup = async (email: string, password: string) => {
    const res = await fetch('/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      throw new Error(await readErrorMessage(res, 'Could not set up team password.'));
    }
    const createdSession = (await res.json()) as AuthSession;
    setSession(createdSession);
    await fetchAuthStatus();
  };

  const handleLogin = async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      throw new Error(await readErrorMessage(res, 'Invalid team credentials.'));
    }
    const createdSession = (await res.json()) as AuthSession;
    setSession(createdSession);
  };

  const handleLogout = () => {
    setSession(null);
  };

  const handleSubmitQuery = async (payload: { name: string; email: string; message: string }) => {
    const res = await fetch('/api/queries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(await readErrorMessage(res, 'Unable to submit your query.'));
    }
    await fetchHealth();
    if (session?.token) {
      await fetchQueries(session.token);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-plum-950">
      <Navbar />
      <main>
        <HeroSection health={health} offlineCount={offlineQueue.length} />
        <ProjectOverview />
        <LiveConsole
          hazards={hazards}
          loading={hazardsLoading}
          error={hazardsError}
          selectedId={selectedHazardId}
          onSelectHazard={setSelectedHazardId}
          statusFilter={statusFilter}
          severityFilter={severityFilter}
          searchQuery={searchQuery}
          onStatusFilterChange={setStatusFilter}
          onSeverityFilterChange={setSeverityFilter}
          onSearchQueryChange={setSearchQuery}
          offlineQueue={offlineQueue}
          onQueueOffline={handleQueueOffline}
          onSyncOffline={handleSyncOffline}
          onCreateHazard={handleCreateHazard}
          onUpdateStatus={handleUpdateStatus}
          onDeleteHazard={handleDeleteHazard}
          isAuthorized={Boolean(session)}
        />
        <ValidationSection
          entries={validations}
          loading={validationsLoading}
          onAddValidation={handleAddValidation}
        />
        <TeamAccessSection
          authStatus={authStatus}
          session={session}
          queries={queries}
          onSetup={handleSetup}
          onLogin={handleLogin}
          onLogout={handleLogout}
        />
        <RoadmapAndContact onSubmitQuery={handleSubmitQuery} />
      </main>
    </div>
  );
}
