'use client';

import { useEffect, useState, useMemo } from 'react';
import { CARRY_KEY } from '@/lib/calculator';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Plus,
  Pencil,
  Trash2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  createLoan,
  deleteLoan,
  fetchLoans,
  getApiErrorMessage,
  updateLoan,
  type LoanInput,
  type LoanRecord,
} from '@/lib/api';
import { useCurrencyOptions, usePreferences } from '@/lib/preferences';
import { currencySymbol, DEFAULT_CURRENCY, formatMoney, inIndia, portfolioCurrency } from '@/lib/currency';

import { EmptyState } from '@/components/empty-state';
import { estimateMinimumPayment } from '@/lib/loan-help';

// "Federal" is a US category, so rupee loans are shown and saved without it.
const typeLabel = (type: string, currency?: string) => (currency !== 'INR' ? type : type === 'Private' ? 'Bank or NBFC' : 'Other');

const SHARE_COLORS = ['#0f3d32', '#8fbf3f', '#3b82f6', '#0b0f1a', '#2f8f9d', '#9aa3af'];

export default function LoansPage() {
  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [name, setName] = useState('');
  const [balance, setBalance] = useState('');
  const [rate, setRate] = useState('');
  const [minPay, setMinPay] = useState('');
  const [type, setType] = useState<LoanInput['type']>('Federal');
  const { currency: prefCurrency, locale } = usePreferences();
  const [loanCurrency, setLoanCurrency] = useState<string | null>(null);
  // Loans already on file decide first; a saved US-dollar default is overridden for someone in India.
  const formCurrency = loanCurrency ?? loans[0]?.currency ?? (prefCurrency === 'USD' && inIndia() ? 'INR' : prefCurrency);
  const india = formCurrency === 'INR';
  const formType: LoanInput['type'] = india && type === 'Federal' ? 'Private' : type;
  const symbol = currencySymbol(formCurrency, locale);
  const fmt = (value: number, cur?: string) => formatMoney(value, cur ?? DEFAULT_CURRENCY, locale);
  const currencyOptions = useCurrencyOptions(formCurrency);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successNotice, setSuccessNotice] = useState('');
  const router = useRouter();

  useEffect(() => {
    let active = true;
    fetchLoans()
      .then((result) => {
        if (!active) return;
        setLoans(result);
        // Figures carried over from the calculator or /start fill the form once. The person still saves them.
        try {
          const carried = JSON.parse(localStorage.getItem(CARRY_KEY) ?? 'null');
          if (carried) {
            if (carried.name) setName(carried.name);
            setBalance(String(carried.balance));
            setRate(String(carried.rate));
            setMinPay(String(carried.payment));
            setLoanCurrency(carried.currency || 'USD');
            setSuccessNotice(carried.name ? 'Your answers are in the Add a loan form. The balance and rate are rough, so correct them from your loan statement, then save.' : 'Your calculator figures are in the Add a loan form. Give the loan a name and save it.');
            localStorage.removeItem(CARRY_KEY);
          }
        } catch {}
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        if (typeof loadError === 'object' && loadError !== null && 'response' in loadError) {
          const res = (loadError as { response?: { status?: number } }).response;
          if (res?.status === 401) {
            router.push('/login?redirect=/loans');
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

  const pCur = portfolioCurrency(loans);
  const mixed = pCur === 'MIXED';

  // Summary Metrics calculations
  const totalBalance = useMemo(() => {
    return loans.reduce((acc, l) => acc + (Number(l.balance) || 0), 0);
  }, [loans]);

  const totalMinPayment = useMemo(() => {
    return loans.reduce((acc, l) => acc + (Number(l.minimum_payment) || 0), 0);
  }, [loans]);

  const weightedAverageRate = useMemo(() => {
    if (totalBalance === 0) return 0;
    const weightedSum = loans.reduce(
      (acc, l) => acc + (Number(l.balance) || 0) * (Number(l.interest_rate) || 0),
      0
    );
    return weightedSum / totalBalance;
  }, [loans, totalBalance]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccessNotice('');
    try {
      const input: LoanInput = {
        name: name.trim(),
        balance: Number(balance),
        interest_rate: Number(rate),
        // Students still in college have no minimum yet, so a blank field uses the standard 10-year estimate.
        minimum_payment: minPay.trim() ? Number(minPay) : (estimateOfMinimum ?? 0),
        type: formType,
        currency: formCurrency,
      };
      if (editingId) {
        const updated = await updateLoan(editingId, input);
        setLoans((current) =>
          current.map((loan) => (loan._id === editingId ? updated : loan))
        );
        setEditingId(null);
        setSuccessNotice(`Updated “${updated.name}”.`);
      } else {
        const created = await createLoan(input);
        setLoans((current) => [...current, created]);
        setSuccessNotice(`Added “${created.name}”.${minPay.trim() ? '' : ` We estimated its monthly payment at ${fmt(created.minimum_payment, created.currency)}.`}`);
      }
      setName('');
      setBalance('');
      setRate('');
      setMinPay('');
      setType('Federal');
      setLoanCurrency(null);
    } catch (saveError: unknown) {
      setError(getApiErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const estimateOfMinimum = balance && rate ? estimateMinimumPayment(Number(balance), Number(rate)) : null;

  const beginEdit = (loan: LoanRecord) => {
    setEditingId(loan._id);
    setName(loan.name);
    setBalance(String(loan.balance));
    setRate(String(loan.interest_rate));
    setMinPay(String(loan.minimum_payment));
    setType(loan.type);
    setLoanCurrency(loan.currency ?? DEFAULT_CURRENCY);
    setError('');
    setSuccessNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setName('');
    setBalance('');
    setRate('');
    setMinPay('');
    setType('Federal');
    setLoanCurrency(null);
  };

  const remove = async (loan: LoanRecord) => {
    if (!window.confirm(`Are you sure you want to delete ${loan.name}?`)) return;
    setError('');
    setSuccessNotice('');
    try {
      await deleteLoan(loan._id);
      setLoans((current) => current.filter((item) => item._id !== loan._id));
      if (editingId === loan._id) cancelEdit();
      setSuccessNotice(`Deleted “${loan.name}”.`);
    } catch (deleteError: unknown) {
      setError(getApiErrorMessage(deleteError));
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 cp-masthead mb-8">
        <div>
          <h1 className="font-head">
            Your loans
          </h1>
          <p className="mt-1 text-sm text-[#55606e]">
            {loans.length === 0 && !loading ? 'Add your first loan to get started. You can add more at any time.' : 'Add, edit or remove each student loan.'}
          </p>
        </div>

        {loans.length > 0 && (
          <div className="flex items-center gap-3">
            <Link
              href="/repayment"
              className="cp-btn-primary text-xs"
            >
              <span>Compare repayment plans</span>
            </Link>
          </div>
        )}
      </div>

      {mixed && (
        <div role="status" className="cp-card mb-8 p-4 text-sm text-[#2b3140]">
          <strong className="font-semibold">Your loans use more than one currency.</strong>{' '}
          Each loan is shown in its own currency. ClearPath does not convert currencies, so combined totals, repayment and refinancing comparisons are unavailable until your loans share a currency.
        </div>
      )}

      {/* Summary KPI Ribbon */}
      {loans.length > 0 && !mixed && (
        <div className="cp-stats grid grid-cols-2 lg:grid-cols-4 mb-8">
          <div className="cp-card p-4 sm:p-5">
            <span className="text-xs font-medium text-[#55606e]">
              Total balance
            </span>
            <div className="mt-1 font-display text-xl sm:text-2xl font-bold tabular-nums text-[#0b0f1a]">
              {formatMoney(totalBalance, pCur ?? DEFAULT_CURRENCY, locale, 0)}
            </div>
            <span className="mt-1 text-xs text-[#55606e]">Across {loans.length} accounts</span>
          </div>

          <div className="cp-card p-4 sm:p-5">
            <span className="text-xs font-medium text-[#55606e]">
              {pCur === 'INR' ? 'Monthly EMI' : 'Minimum payment'}
            </span>
            <div className="mt-1 font-display text-xl sm:text-2xl font-bold tabular-nums text-[#0b0f1a]">
              {formatMoney(totalMinPayment, pCur ?? DEFAULT_CURRENCY, locale, 0)}
              <span className="text-xs font-normal text-[#55606e]">/mo</span>
            </div>
            <span className="mt-1 text-xs text-[#55606e]">Each month</span>
          </div>

          <div className="cp-card p-4 sm:p-5">
            <span className="text-xs font-medium text-[#55606e]">
              Average rate
            </span>
            <div className="mt-1 font-display text-xl sm:text-2xl font-bold tabular-nums text-[#0f3d32]">
              {weightedAverageRate.toFixed(2)}%
            </div>
            <span className="mt-1 text-xs text-[#55606e]">Bigger loans count more</span>
          </div>

          <div className="cp-card p-4 sm:p-5">
            <span className="text-xs font-medium text-[#55606e]">
              Loan types
            </span>
            <div className="mt-1 flex items-center gap-1.5 font-display text-sm font-semibold text-[#0b0f1a]">
              {loans.some((l) => l.type === 'Federal') && (
                <span className="rounded bg-[#eef8dc] px-2 py-0.5 text-xs font-medium text-[#0a2e25]">
                  Federal
                </span>
              )}
              {loans.some((l) => l.type === 'Private') && (
                <span className="rounded bg-[#eef0ec] px-2 py-0.5 text-xs font-medium text-[#0f3d32]">
                  {typeLabel('Private', pCur)}
                </span>
              )}
            </div>
            <span className="mt-1 text-xs text-[#55606e]">
              {pCur !== 'INR' && `${loans.filter((l) => l.type === 'Federal').length} Federal, `}
              {loans.filter((l) => l.type === 'Private').length} {typeLabel('Private', pCur)}
            </span>
          </div>
        </div>
      )}

      {/* Balance share by loan (real data only) */}
      {loans.length > 1 && !mixed && totalBalance > 0 && (
        <section aria-labelledby="balance-share" className="cp-card p-5 sm:p-6 mb-8">
          <h2 id="balance-share" className="font-head text-lg font-semibold text-[#0b0f1a]">Where your balance sits</h2>
          <div
            role="img"
            aria-label={loans.map((l) => `${l.name}: ${Math.round((l.balance / totalBalance) * 100)}%`).join(', ')}
            className="mt-4 flex h-4 overflow-hidden rounded-full bg-[#eef0ec]"
          >
            {loans.map((l, i) => (
              <span
                key={l._id}
                className="h-full border-r-2 border-white last:border-r-0"
                style={{ width: `${(l.balance / totalBalance) * 100}%`, backgroundColor: SHARE_COLORS[i % SHARE_COLORS.length] }}
              />
            ))}
          </div>
          <ul className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {loans.map((l, i) => (
              <li key={l._id} className="flex min-w-0 items-center gap-2">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: SHARE_COLORS[i % SHARE_COLORS.length] }} aria-hidden="true" />
                <span className="truncate text-[#2b3140]">{l.name}</span>
                <span className="ml-auto font-medium tabular-nums text-[#0b0f1a]">{Math.round((l.balance / totalBalance) * 100)}%</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Feedback Messages */}
      {error && (
        <div
          role="alert"
          className=" mb-6 flex items-start gap-3 rounded-lg border border-[#fecaca] bg-[#fef2f2] p-4 text-sm text-[#b91c1c]"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-[#b91c1c] mt-0.5" />
          <div>
            <strong className="font-semibold">Unable to save: </strong>
            <span>{error}</span>
          </div>
        </div>
      )}

      {successNotice && (
        <div
          role="status"
          className=" mb-6 flex items-start gap-3 rounded-lg border border-[#a7f3d0] bg-[#ecfdf5] p-4 text-sm text-[#0f6b53]"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0f6b53] mt-0.5" />
          <span>{successNotice}</span>
          {successNotice.startsWith('Added') && <Link href="/repayment" className="ml-2 font-semibold underline underline-offset-2">Compare repayment options</Link>}
        </div>
      )}

      {/* Add / Edit Form Card */}
      {/* With loans on file the list comes first; editing brings the form back up. */}
      <section className={`cp-card scroll-mt-20 p-5 sm:p-6 mb-10 ${loans.length > 0 && !editingId ? 'order-last mt-6' : ''}`} id="add-loan">
        <div className="flex items-center justify-between pb-4 border-b border-[#eef0ec] mb-5">
          <h2 className="font-display text-base font-bold text-[#0b0f1a]">
            {editingId ? 'Edit loan' : 'Add a loan'}
          </h2>
          {editingId && (
            <span className="rounded-full bg-[#fffbeb] px-2.5 py-0.5 text-xs font-medium text-[#b45309]">
              Editing
            </span>
          )}
        </div>

        <form onSubmit={add} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            {/* Field: Name */}
            <div className="lg:col-span-2">
              <label htmlFor="loans-field-1" className="block text-xs font-medium text-[#2b3140] mb-1.5">
                Loan name
              </label>
              <input id="loans-field-1"
                className="cp-input"
                required
                maxLength={100}
                placeholder={india ? 'e.g. My education loan' : 'e.g. Direct Subsidized Loan #1'}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            {/* Field: Type */}
            <div className="lg:col-span-2">
              <label htmlFor="loans-field-2" className="block text-xs font-medium text-[#2b3140] mb-1.5">
                Loan type
              </label>
              <select id="loans-field-2"
                className="cp-input"
                value={formType}
                onChange={(e) => setType(e.target.value as LoanInput['type'])}
              >
                {!india && <option value="Federal">Federal (Direct/PLUS)</option>}
                <option value="Private">{india ? 'Bank or NBFC loan' : 'Private lender'}</option>
                <option value="Unknown">{india ? 'Other or not sure' : 'Not sure'}</option>
              </select>
              <p className="mt-1 text-xs text-[#55606e]">{india ? 'Most education loans come from a bank or an NBFC.' : 'Federal loans come from the U.S. government. Private loans come from a bank or lender.'}</p>
            </div>

            {/* Field: Currency (per loan; never converts amounts) */}
            <div className="lg:col-span-2">
              <label htmlFor="loans-currency" className="block text-xs font-medium text-[#2b3140] mb-1.5">
                Loan currency
              </label>
              <select
                id="loans-currency"
                className="cp-input"
                value={formCurrency}
                onChange={(e) => setLoanCurrency(e.target.value)}
                aria-describedby={editingId ? 'loans-currency-note' : undefined}
              >
                {currencyOptions.map((c) => (
                  <option key={c.code} value={c.code}>{c.code} · {c.name}</option>
                ))}
              </select>
              {editingId && (
                <p id="loans-currency-note" className="mt-1 text-xs text-[#55606e]">
                  Changing currency relabels this loan&apos;s amounts. It does not convert them.
                </p>
              )}
            </div>

            {/* Field: Balance */}
            <div className="lg:col-span-2">
              <label htmlFor="loans-field-3" className="block text-xs font-medium text-[#2b3140] mb-1.5">
                Current balance ({symbol})
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#55606e] select-none pointer-events-none">{symbol}</span>
                <input id="loans-field-3" aria-describedby="loans-help-3"
                  className="cp-input cp-no-spinner pl-[34px] tabular-nums font-mono"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={balance}
                  onWheel={(e) => e.currentTarget.blur()}
                  onChange={(e) => setBalance(e.target.value)}
                />
              </div>
              <p id="loans-help-3" className="mt-1 text-xs text-[#55606e]">{india ? 'From your loan statement or your bank’s app.' : 'From your latest statement or servicer account.'} A rounded figure is fine; you can update it later.</p>
            </div>

            {/* Field: Rate */}
            <div className="lg:col-span-2">
              <label htmlFor="loans-field-4" className="block text-xs font-medium text-[#2b3140] mb-1.5">
                Annual interest rate (%)
              </label>
              <div className="relative">
                <input id="loans-field-4" aria-describedby="loans-help-4"
                  className="cp-input cp-no-spinner pr-7 tabular-nums font-mono"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  required
                  value={rate}
                  onWheel={(e) => e.currentTarget.blur()}
                  onChange={(e) => setRate(e.target.value)}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#55606e]">%</span>
              </div>
              <p id="loans-help-4" className="mt-1 text-xs text-[#55606e]">{india ? 'It is on your sanction letter or loan statement.' : 'Also called APR. It is listed with each loan at your servicer or lender, and federal loans also show it on studentaid.gov.'}</p>
            </div>

            {/* Field: Minimum Payment */}
            <div className="sm:col-span-2 lg:col-span-2">
              <label htmlFor="loans-field-5" className="block text-xs font-medium text-[#2b3140] mb-1.5">
                {india ? 'Monthly EMI' : 'Monthly minimum payment'} ({symbol})
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#55606e] select-none pointer-events-none">{symbol}</span>
                <input id="loans-field-5" aria-describedby="loans-help-5"
                  className="cp-input cp-no-spinner pl-[34px] tabular-nums font-mono"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder={estimateOfMinimum === null ? '' : `About ${estimateOfMinimum}`}
                  value={minPay}
                  onWheel={(e) => e.currentTarget.blur()}
                  onChange={(e) => setMinPay(e.target.value)}
                />
              </div>
              <p id="loans-help-5" className="mt-1 text-xs text-[#55606e]">
                {india ? 'Still studying, or don’t know your EMI?' : 'Not paying yet, or can’t find it?'} Leave this blank and we estimate it, based on paying over 10 years.
              </p>
            </div>

            {/* Actions */}
            <div className="sm:col-span-2 lg:col-span-2 flex items-end gap-2.5">
              <button
                disabled={saving}
                className="cp-btn-primary flex-1 sm:flex-initial"
                type="submit"
              >
                {saving ? (
                  <span className="flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Saving...</span>
                  </span>
                ) : editingId ? (
                  <span>Save changes</span>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    <span>Add loan</span>
                  </>
                )}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="cp-btn-secondary"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </form>
      </section>

      {/* Loans List Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-[#0b0f1a]">
            Loans on file{loans.length > 0 ? ` (${loans.length})` : ''}
          </h2>
          {loans.length > 0 && (
            <span className="text-xs text-[#55606e]">
              Use Edit to change a loan
            </span>
          )}
        </div>

        {loading ? (
          <div className="cp-card p-12 text-center text-sm text-[#55606e]">
            <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#0f3d32] border-t-transparent mb-3" />
            <p>Loading your loans…</p>
          </div>
        ) : loans.length === 0 ? (
          <EmptyState id="find-details-title" title="Where to find your loan details">
            {india ? (
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>Balance and interest rate:</strong> on your loan statement, or in your bank’s or NBFC’s app.</li>
              <li><strong>Sanction letter:</strong> shows your rate and when EMIs start.</li>
              <li><strong>Still studying?</strong> Leave the EMI blank. ClearPath estimates it, and you can correct it later with Edit.</li>
            </ul>
            ) : (
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>Federal loans:</strong> sign in to your servicer&rsquo;s website, or to studentaid.gov, to see each loan&rsquo;s balance, rate and minimum payment.</li>
              <li><strong>Private loans:</strong> look at your latest statement or your lender&rsquo;s website.</li>
              <li><strong>No minimum payment to hand?</strong> Leave it blank. ClearPath estimates it, and you can correct it later with Edit.</li>
              <li><strong>Not sure whether a loan is federal or private?</strong> Choose Not sure.</li>
            </ul>
            )}
          </EmptyState>
        ) : (
          <>
            {/* Desktop Table View (md and up) */}
            <div className="hidden md:block cp-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm" aria-label="Student Loan Accounts">
                  <thead>
                    <tr className="border-b border-[#e5e8ee] bg-[#f3efe7] text-xs font-medium text-[#2b3140]">
                      <th scope="col" className="py-3 px-4">Loan account</th>
                      <th scope="col" className="py-3 px-4">Type</th>
                      <th scope="col" className="py-3 px-4 text-right">Outstanding balance</th>
                      <th scope="col" className="py-3 px-4 text-right">Annual rate</th>
                      <th scope="col" className="py-3 px-4 text-right">Min. payment</th>
                      <th scope="col" className="py-3 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef0ec]">
                    {loans.map((loan) => (
                      <tr key={loan._id} className="hover:bg-[#f3efe7] transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-[#0b0f1a]">
                          {loan.name}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              loan.type === 'Federal'
                                ? 'bg-[#eef8dc] text-[#0a2e25]'
                                : loan.type === 'Private'
                                ? 'bg-[#eef0ec] text-[#0f3d32]'
                                : 'bg-[#eef0ec] text-[#2b3140]'
                            }`}
                          >
                            {typeLabel(loan.type, loan.currency)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-display font-semibold tabular-nums text-[#0b0f1a]">
                          {fmt(loan.balance, loan.currency)}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-[#2b3140]">
                          {loan.interest_rate.toFixed(2)}%
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-[#2b3140]">
                          {fmt(loan.minimum_payment, loan.currency)}
                          <span className="text-xs text-[#55606e]">/mo</span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => beginEdit(loan)}
                              className=" inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-[#0f3d32] hover:bg-[#eef8dc]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => remove(loan)}
                              className=" inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-[#b91c1c] hover:bg-[#fef2f2]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Stacked Card View (below md) */}
            <div className="grid grid-cols-1 gap-3.5 md:hidden">
              {loans.map((loan) => (
                <div key={loan._id} className="cp-card p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display font-bold text-base text-[#0b0f1a]">
                        {loan.name}
                      </h3>
                      <span
                        className={`inline-block mt-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                          loan.type === 'Federal'
                            ? 'bg-[#eef8dc] text-[#0a2e25]'
                            : loan.type === 'Private'
                            ? 'bg-[#eef0ec] text-[#0f3d32]'
                            : 'bg-[#eef0ec] text-[#2b3140]'
                        }`}
                      >
                        {typeLabel(loan.type, loan.currency)} loan
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => beginEdit(loan)}
                        className=" rounded p-1.5 text-[#0f3d32] hover:bg-[#eef8dc]"
                        title="Edit loan"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(loan)}
                        className=" rounded p-1.5 text-[#b91c1c] hover:bg-[#fef2f2]"
                        title="Delete loan"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#eef0ec] text-xs">
                    <div>
                      <span className="text-[#55606e] block">Balance</span>
                      <strong className="font-display font-semibold tabular-nums text-sm text-[#0b0f1a]">
                        {fmt(loan.balance, loan.currency)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#55606e] block">Rate</span>
                      <strong className="font-display font-semibold tabular-nums text-sm text-[#2b3140]">
                        {loan.interest_rate.toFixed(2)}%
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#55606e] block">Min. Due</span>
                      <strong className="font-display font-semibold tabular-nums text-sm text-[#2b3140]">
                        {fmt(loan.minimum_payment, loan.currency)}
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}

