'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  api,
  fetchAdminUsers,
  fetchCurrentUser,
  getApiErrorMessage,
  setUserPlan,
  updateUserRole,
  updateUserStatus,
  type AdminUser,
  type SessionUser,
} from '@/lib/api';
import { AlertCircle } from 'lucide-react';
import { AdminNav } from '@/components/admin-nav';

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [show, setShow] = useState(() => (typeof window !== 'undefined' && window.location.search.includes('unverified') ? 'unverified' : 'all'));
  const shown = users.filter((u) => u.email.toLowerCase().includes(query.trim().toLowerCase())
    && (show === 'all' || (show === 'unverified' ? !u.emailVerified : u.status !== 'active')));

  useEffect(() => {
    let active = true;
    Promise.all([fetchAdminUsers(), fetchCurrentUser()])
      .then(([result, signedInUser]) => {
        if (active) {
          setUsers(result);
          setCurrentUser(signedInUser);
        }
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        if (typeof loadError === 'object' && loadError !== null && 'response' in loadError) {
          const res = (loadError as { response?: { status?: number } }).response;
          if (res?.status === 401) {
            router.push('/login?redirect=/admin/users');
            return;
          }
        }
        setError(getApiErrorMessage(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const setStatus = async (user: AdminUser) => {
    const status = user.status === 'active' ? 'deactivated' : 'active';
    setUpdatingId(user._id);
    setError('');
    try {
      const updated = await updateUserStatus(user._id, status);
      setUsers((current) => current.map((item) => (item._id === user._id ? updated : item)));
    } catch (updateError: unknown) {
      setError(getApiErrorMessage(updateError));
    } finally {
      setUpdatingId('');
    }
  };

  const setRole = async (user: AdminUser, role: AdminUser['role']) => {
    setUpdatingId(user._id);
    setError('');
    try {
      const updated = await updateUserRole(user._id, role);
      setUsers((current) => current.map((item) => (item._id === user._id ? updated : item)));
    } catch (updateError: unknown) {
      setError(getApiErrorMessage(updateError));
    } finally {
      setUpdatingId('');
    }
  };

  // Only for accounts that never confirmed their email; the server refuses the rest.
  const remove = async (user: AdminUser) => {
    if (!window.confirm(`Permanently delete ${user.email}? This cannot be undone.`)) return;
    setUpdatingId(user._id);
    setError('');
    try {
      await api.delete(`/api/v1/admin/users/${user._id}`);
      setUsers((current) => current.filter((item) => item._id !== user._id));
    } catch (deleteError: unknown) {
      setError(getApiErrorMessage(deleteError));
    } finally {
      setUpdatingId('');
    }
  };

  // For a payment that did not switch Pro on, or to end Pro after a refund.
  const setPlan = async (user: AdminUser, days: number) => {
    if (!window.confirm(days ? `Give ${user.email} Pro for ${days} days?` : `End Pro for ${user.email}?`)) return;
    setUpdatingId(user._id);
    setError('');
    try {
      const updated = await setUserPlan(user._id, days);
      setUsers((current) => current.map((item) => (item._id === user._id ? { ...item, plan: updated.plan, proUntil: updated.proUntil ?? undefined } : item)));
    } catch (updateError: unknown) {
      setError(getApiErrorMessage(updateError));
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 space-y-6">
      {/* Page Header */}
      <div className="cp-masthead">
        <div>
          <h1 className="font-head">
            User accounts
          </h1>
          <p className="mt-1 text-sm text-[#55606e]">
            Review registered accounts, role entitlements, and operational status.
          </p>
        </div>
      </div>
      <AdminNav />
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium">Search by email<input type="search" className="cp-input mt-1 w-64" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <label className="text-sm font-medium">Show<select className="cp-input mt-1 w-48" value={show} onChange={(e) => setShow(e.target.value)}><option value="all">Everyone</option><option value="unverified">Unverified</option><option value="off">Deactivated</option></select></label>
        <p role="status" className="pb-2 text-sm text-[#55606e]">{shown.length} of {users.length} shown</p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#fecaca] bg-[#fef2f2] p-4 text-xs sm:text-sm text-[#b91c1c]"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-[#b91c1c]" />
          <div>
            <strong className="font-semibold">Administration alert: </strong>
            <span>{error}</span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="cp-card p-12 text-center text-sm text-[#55606e]">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#0a2e25] border-t-transparent mb-3" />
          <p>Loading user directories…</p>
        </div>
      ) : shown.length === 0 ? (
        <div className="cp-card p-10 text-center text-sm text-[#55606e]">
          No accounts match.
        </div>
      ) : (
        <div className="cp-card overflow-hidden">
          <div className="overflow-x-auto" role="region" aria-label="User accounts" tabIndex={0}>
            <table className="w-full text-left text-xs sm:text-sm">
              <caption className="sr-only">User accounts and roles</caption>
              <thead>
                <tr className="border-b border-[#e5e8ee] bg-[#f3efe7] text-xs font-semibold text-[#55606e]r">
                  <th scope="col" className="py-3.5 px-3">User Account</th>
                  <th scope="col" className="py-3.5 px-3">Role Entitlement</th>
                  <th scope="col" className="py-3.5 px-3">Account Status</th>
                  <th scope="col" className="py-3.5 px-3">Plan</th>
                  <th scope="col" className="py-3.5 px-3 text-right">Access Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef0ec]">
                {shown.map((user) => {
                  const canManageAccount =
                    currentUser?.role === 'SUPER_ADMIN' || user.role === 'USER';
                  return (
                    <tr key={user._id} className="hover:bg-[#f3efe7] transition-colors">
                      <td className="py-3.5 px-3 font-medium text-[#172033]">
                        {user.email}
                        {!user.emailVerified && <span className="ml-2 inline-flex rounded-full bg-[#fff3d6] px-2 py-0.5 text-xs text-[#6b4300]">Unverified</span>}
                        {!user.emailVerified && user.role === 'USER' && (
                          <button type="button" className="block rounded px-3 py-2 text-xs font-medium text-[#b91c1c] hover:bg-[#fef2f2]" disabled={updatingId === user._id} onClick={() => remove(user)} aria-label={`Delete ${user.email}`}>Delete</button>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        {currentUser?.role === 'SUPER_ADMIN' ? (
                          <select
                            aria-label={`Role for ${user.email}`}
                            className="cp-input py-1 px-2 text-xs w-auto font-medium"
                            disabled={updatingId === user._id}
                            value={user.role}
                            onChange={(event) =>
                              setRole(user, event.target.value as AdminUser['role'])
                            }
                          >
                            <option value="USER">USER</option>
                            <option value="CONTENT_ADMIN">CONTENT_ADMIN</option>
                            <option value="HR_ADMIN">HR_ADMIN</option>
                            <option value="SUPPORT_ADMIN">SUPPORT_ADMIN</option>
                            <option value="ADMIN">ADMIN</option>
                            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                          </select>
                        ) : (
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              user.role === 'SUPER_ADMIN'
                                ? 'bg-[#eef8dc] text-[#0a2e25]'
                                : user.role === 'ADMIN'
                                ? 'bg-[#eaf1fa] text-[#2563a8]'
                                : 'bg-[#eef0ec] text-[#55606e]'
                            }`}
                          >
                            {user.role}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            user.status === 'active'
                              ? 'bg-[#ecfdf5] text-[#0f6b53]'
                              : 'bg-[#fef2f2] text-[#b91c1c]'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              user.status === 'active' ? 'bg-[#0f6b53]' : 'bg-[#dc2626]'
                            }`}
                          />
                          <span className="capitalize">{user.status}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        {user.plan === 'pro' && (!user.proUntil || new Date(user.proUntil) > new Date()) ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span>Pro{user.proUntil ? ` until ${user.proUntil.slice(0, 10)}` : ''}</span>
                            <button type="button" className="rounded px-3 py-2 text-xs font-medium text-[#b91c1c] hover:bg-[#fef2f2]" disabled={updatingId === user._id} onClick={() => setPlan(user, 0)}>End Pro</button>
                          </div>
                        ) : (
                          <select aria-label={`Give Pro to ${user.email}`} className="cp-input py-1 px-2 text-xs w-auto" disabled={updatingId === user._id} value="" onChange={(event) => setPlan(user, Number(event.target.value))}>
                            <option value="" disabled>Free. Give Pro…</option>
                            <option value="30">30 days</option>
                            <option value="365">1 year</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        {canManageAccount ? (
                          <button
                            type="button"
                            className={`rounded px-3 py-2 text-xs font-medium transition-colors ${
                              user.status === 'active'
                                ? 'text-[#b91c1c] hover:bg-[#fef2f2]'
                                : 'text-[#0f6b53] hover:bg-[#ecfdf5]'
                            }`}
                            disabled={updatingId === user._id}
                            onClick={() => setStatus(user)}
                          >
                            {updatingId === user._id
                              ? 'Saving…'
                              : user.status === 'active'
                              ? 'Deactivate'
                              : 'Activate'}
                          </button>
                        ) : (
                          <span className="text-xs text-[#55606e]">Protected</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
