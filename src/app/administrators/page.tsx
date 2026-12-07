'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard/shell';
import { useAuth } from '@/components/providers/auth-provider';
import { notify } from '@/lib/notify';
import {
  createAdministrator,
  listAdministrators,
  searchAdministratorCandidates,
  setAdministratorAccess,
  setAdministratorSections,
  type Administrator,
} from '@/lib/services/administrator-service';
import { navItems } from '@/components/dashboard/nav-items';
import { ListPagination, usePageSlice } from '@/components/dashboard/list-pagination';
import { SectionLinks } from '@/components/dashboard/section-links';
import { KeyRound, UserPlus, UsersRound } from 'lucide-react';

const availableSections = navItems.filter((item) => !item.superAdminOnly);

export default function AdministratorsPage(): React.JSX.Element {
  const { user } = useAuth();
  const isSuperAdmin = user?.roles.includes('SUPER_ADMIN') ?? false;
  const [administrators, setAdministrators] = useState<Administrator[]>([]);
  const [candidates, setCandidates] = useState<Administrator[]>([]);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newSections, setNewSections] = useState<string[]>([]);
  const [editingId, setEditingId] = useState('');
  const [editingSections, setEditingSections] = useState<string[]>([]);
  const [candidateSections, setCandidateSections] = useState<string[]>([]);
  const administratorPages = usePageSlice(administrators, 10);
  const candidatePages = usePageSlice(candidates, 10, search);

  function toggleSection(
    section: string,
    selected: string[],
    setSelected: (value: string[]) => void,
  ): void {
    setSelected(
      selected.includes(section)
        ? selected.filter((item) => item !== section)
        : [...selected, section],
    );
  }

  async function addAdministrator(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!password || !newSections.length) {
      notify.error('Confirm your password and select at least one section');
      return;
    }
    setBusyId('new');
    try {
      await createAdministrator({
        name: newName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        currentPassword: password,
        sections: newSections,
      });
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewSections([]);
      setPassword('');
      notify.success('Administrator created');
      await load();
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not create administrator');
    } finally {
      setBusyId('');
    }
  }

  async function saveSections(id: string): Promise<void> {
    if (!password || !editingSections.length) {
      notify.error('Confirm your password and select at least one section');
      return;
    }
    setBusyId(id);
    try {
      await setAdministratorSections(id, editingSections, password);
      setEditingId('');
      setPassword('');
      notify.success('Sections updated; their session will expire');
      await load();
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not update sections');
    } finally {
      setBusyId('');
    }
  }

  const load = useCallback(async () => {
    try {
      setAdministrators(await listAdministrators());
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not load administrators');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isSuperAdmin) void load();
  }, [isSuperAdmin, load]);

  async function findCandidates(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (search.trim().length < 2) return;
    try {
      setCandidates(await searchAdministratorCandidates(search.trim()));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not search members');
    }
  }

  async function changeAccess(candidate: Administrator, enabled: boolean): Promise<void> {
    if (!password) {
      notify.error('Enter your current password before changing access');
      return;
    }
    if (enabled && !candidateSections.length) {
      notify.error('Select at least one admin section for this member');
      return;
    }
    if (
      !window.confirm(
        `${enabled ? 'Grant' : 'Revoke'} administrator access for ${candidate.email}? Their current session will be invalidated.`,
      )
    )
      return;
    setBusyId(candidate._id);
    try {
      await setAdministratorAccess(
        candidate._id,
        enabled,
        password,
        enabled ? candidateSections : undefined,
      );
      setPassword('');
      setCandidateSections([]);
      notify.success(enabled ? 'Administrator access granted' : 'Administrator access revoked');
      setCandidates([]);
      await load();
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not change access');
    } finally {
      setBusyId('');
    }
  }

  return (
    <DashboardShell
      title="Administrators"
      description="Manage staff access to the Playtives admin workspace."
    >
      {!isSuperAdmin ? (
        <p role="alert" className="rounded-xl border p-6 text-sm text-muted-foreground">
          Super administrator access is required.
        </p>
      ) : (
        <div className="mx-auto max-w-5xl space-y-6">
          <SectionLinks
            items={[
              { id: 'current-admins', label: 'Current admins', icon: UsersRound },
              { id: 'create-admin', label: 'Create admin', icon: UserPlus },
              { id: 'grant-access', label: 'Grant access', icon: KeyRound },
            ]}
          />
          <label className="app-surface block rounded-2xl border p-4 text-sm font-semibold">
            Confirm your current password to make changes
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 block w-full max-w-md rounded-xl border bg-background px-4 py-2.5 text-sm"
            />
          </label>
          <section id="current-admins" className="app-surface rounded-2xl border p-5">
            <h2 className="font-semibold">Current administrators</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Only active super administrators may change staff access. Super administrator status
              is managed through a separate controlled procedure.
            </p>
            {loading ? <p className="mt-4 text-sm text-muted-foreground">Loading…</p> : null}
            <div className="mt-4 divide-y">
              {administratorPages.pageItems.map((administrator) => {
                const superAdmin = administrator.roles.includes('SUPER_ADMIN');
                return (
                  <div
                    key={administrator._id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold">{administrator.name}</p>
                      <p className="break-all text-xs text-muted-foreground">
                        {administrator.email} · {superAdmin ? 'Super admin' : 'Admin'} ·{' '}
                        {administrator.status}
                      </p>
                    </div>
                    {!superAdmin && administrator._id !== user?.sub ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(administrator._id);
                            setEditingSections(
                              administrator.adminSections ??
                                availableSections.map((item) => item.href.slice(1)),
                            );
                          }}
                          className="rounded-lg border px-3 py-2 text-xs font-semibold"
                        >
                          Edit sections
                        </button>
                        <button
                          type="button"
                          disabled={busyId === administrator._id}
                          onClick={() => void changeAccess(administrator, false)}
                          className="text-destructive rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50"
                        >
                          Revoke access
                        </button>
                      </div>
                    ) : null}
                    {editingId === administrator._id ? (
                      <div className="w-full rounded-xl border p-4">
                        <p className="mb-3 text-sm">Select sections for {administrator.email}</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {availableSections.map((item) => (
                            <label key={item.href} className="flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                checked={editingSections.includes(item.href.slice(1))}
                                onChange={() =>
                                  toggleSection(
                                    item.href.slice(1),
                                    editingSections,
                                    setEditingSections,
                                  )
                                }
                              />
                              {item.label}
                            </label>
                          ))}
                        </div>
                        <button
                          type="button"
                          disabled={busyId === administrator._id}
                          onClick={() => void saveSections(administrator._id)}
                          className="mt-4 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                        >
                          Save sections
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <ListPagination
              page={administratorPages.page}
              pageSize={administratorPages.pageSize}
              totalItems={administratorPages.totalItems}
              onPageChange={administratorPages.setPage}
            />
          </section>
          <section id="create-admin" className="app-surface rounded-2xl border p-5">
            <h2 className="font-semibold">Create administrator</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Creates an admin-only account. Share the initial password securely; this account
              cannot sign in to the member app. Super admins are managed separately.
            </p>
            <form onSubmit={(event) => void addAdministrator(event)} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  minLength={2}
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  placeholder="Full name"
                  aria-label="Full name"
                  className="rounded-xl border bg-background px-4 py-2.5 text-sm"
                />
                <input
                  required
                  type="email"
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                  placeholder="Email"
                  aria-label="Email"
                  className="rounded-xl border bg-background px-4 py-2.5 text-sm"
                />
              </div>
              <input
                required
                type="password"
                minLength={12}
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Initial password (12+ characters)"
                aria-label="Initial password"
                className="w-full rounded-xl border bg-background px-4 py-2.5 text-sm"
              />
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Allowed sections</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {availableSections.map((item) => (
                    <label key={item.href} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={newSections.includes(item.href.slice(1))}
                        onChange={() =>
                          toggleSection(item.href.slice(1), newSections, setNewSections)
                        }
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <button
                type="submit"
                disabled={busyId === 'new'}
                className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busyId === 'new' ? 'Creating…' : 'Create admin account'}
              </button>
            </form>
          </section>
          <section id="grant-access" className="app-surface rounded-2xl border p-5">
            <h2 className="font-semibold">Grant administrator access</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Give an existing active member admin access without changing their wallet, ownerships,
              or member sign-in. Select only the sections they need; access takes effect after they
              sign in again.
            </p>
            <form
              onSubmit={(event) => void findCandidates(event)}
              className="mt-4 flex flex-wrap gap-2"
            >
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                minLength={2}
                aria-label="Search member by name or email"
                placeholder="Search name or email"
                className="min-w-52 flex-1 rounded-xl border bg-background px-4 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white"
              >
                Search
              </button>
            </form>
            <fieldset className="mt-4">
              <legend className="mb-2 text-sm font-semibold">Admin sections for this member</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {availableSections.map((item) => (
                  <label key={item.href} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={candidateSections.includes(item.href.slice(1))}
                      onChange={() =>
                        toggleSection(item.href.slice(1), candidateSections, setCandidateSections)
                      }
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-4 divide-y">
              {candidatePages.pageItems.map((candidate) => (
                <div
                  key={candidate._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{candidate.name}</p>
                    <p className="break-all text-xs text-muted-foreground">
                      {candidate.email} · {candidate.status}
                    </p>
                  </div>
                  {candidate.status === 'active' &&
                  !candidate.roles.some((role) => role === 'ADMIN' || role === 'SUPER_ADMIN') ? (
                    <button
                      type="button"
                      disabled={busyId === candidate._id}
                      onClick={() => void changeAccess(candidate, true)}
                      className="rounded-lg border border-brand/30 px-3 py-2 text-xs font-semibold text-brand disabled:opacity-50"
                    >
                      Grant admin access
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
            <ListPagination
              page={candidatePages.page}
              pageSize={candidatePages.pageSize}
              totalItems={candidatePages.totalItems}
              onPageChange={candidatePages.setPage}
            />
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
