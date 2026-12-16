import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarCheck,
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FastForward,
  Plus,
  Send,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { formatCurrency } from '../data/platformData';
import type { TransactionItem, UserAccount } from '../types';
import { playJblPowerChord, playTapSound } from '../utils/sound';
import { SoundCheckWidget } from './SoundCheckWidget';

interface DashboardHomeProps {
  user: UserAccount;
  todayCheckedIn: boolean;
  initialModal?: 'deposit' | 'withdraw' | null;
  onClearInitialModal?: () => void;
  onGoToProducts: () => void;
  onOpenTeam: () => void;
  onDailyCheckIn: () => { ok: boolean; error?: string };
  onSimulateNextDay: (planId: string) => void;
  onDeposit: (amount: number, method: string) => { ok: boolean; error?: string };
  onWithdraw: (amount: number, method: string) => { ok: boolean; error?: string };
}

type TxFilter = 'all' | 'credit' | 'debit';

const DAY_MS = 24 * 60 * 60 * 1000;
const DEPOSIT_PRESETS = [250, 600, 1300, 2500, 5000, 15000];
const MIN_DEPOSIT = 250;
const MIN_WITHDRAW = 100;
const WITHDRAW_TAX_RATE = 0.05;

function formatTimeRemaining(lastCreditedAt: number, now: number): string {
  const nextAt = lastCreditedAt + DAY_MS;
  const diff = Math.max(0, nextAt - now);
  const hours = Math.floor(diff / (60 * 60 * 1000));
  const mins = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
  return `${hours}h ${mins}m`;
}

export function DashboardHome({
  user,
  todayCheckedIn,
  initialModal = null,
  onClearInitialModal,
  onGoToProducts,
  onOpenTeam,
  onDailyCheckIn,
  onSimulateNextDay,
  onDeposit,
  onWithdraw,
}: DashboardHomeProps) {
  const [hideBalance, setHideBalance] = useState(false);
  const [txFilter, setTxFilter] = useState<TxFilter>('all');
  const [copiedCode, setCopiedCode] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [walletModal, setWalletModal] = useState<'deposit' | 'withdraw' | null>(initialModal);
  const [walletAmount, setWalletAmount] = useState('250');
  const [walletMethod, setWalletMethod] = useState('GCash');
  const [walletError, setWalletError] = useState<string | null>(null);

  useEffect(() => {
    if (initialModal) {
      setWalletModal(initialModal);
      setWalletAmount(initialModal === 'deposit' ? '250' : '100');
      setWalletError(null);
      onClearInitialModal?.();
    }
  }, [initialModal, onClearInitialModal]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const activePlans = user.activePlans || [];
  const totalDailyRate = activePlans
    .filter((p) => p.status === 'Active')
    .reduce((sum, p) => sum + p.dailyIncome, 0);

  const filteredTransactions: TransactionItem[] = user.transactions.filter((tx) => {
    if (txFilter === 'all') return true;
    return tx.type === txFilter;
  });

  const handleCopyReferral = () => {
    playTapSound();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(user.referralCode).catch(() => {});
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleOpenWalletModal = (type: 'deposit' | 'withdraw') => {
    playTapSound();
    setWalletError(null);
    setWalletAmount(type === 'deposit' ? '250' : '100');
    setWalletModal(type);
  };

  const handleCheckInClick = () => {
    const res = onDailyCheckIn();
    if (!res.ok) {
      playTapSound();
      setStatusMessage(res.error || 'Daily check-in already claimed today.');
      return;
    }
    playJblPowerChord();
    setStatusMessage('Daily Check-in claimed: +₱5.00 added to your balance.');
  };

  const handleWalletSubmit = (e: FormEvent) => {
    e.preventDefault();
    setWalletError(null);
    const parsed = Number(walletAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setWalletError('Enter a valid amount.');
      return;
    }

    if (walletModal === 'deposit') {
      const res = onDeposit(parsed, walletMethod);
      if (!res.ok) {
        setWalletError(res.error || `Minimum deposit is ${formatCurrency(MIN_DEPOSIT)}.`);
        return;
      }
      playJblPowerChord();
      setWalletModal(null);
      setStatusMessage(`Deposited ${formatCurrency(parsed)} via ${walletMethod}.`);
      return;
    }

    if (walletModal === 'withdraw') {
      const res = onWithdraw(parsed, walletMethod);
      if (!res.ok) {
        setWalletError(res.error || 'Unable to process withdrawal.');
        return;
      }
      const net = parsed * (1 - WITHDRAW_TAX_RATE);
      playJblPowerChord();
      setWalletModal(null);
      setStatusMessage(
        `Withdrawal submitted: ${formatCurrency(parsed)} via ${walletMethod} (Net payout ${formatCurrency(net)} after 5% tax).`
      );
    }
  };

  const parsedAmountNum = Number(walletAmount) || 0;
  const withdrawTaxPreview = parsedAmountNum > 0 ? parsedAmountNum * WITHDRAW_TAX_RATE : 0;
  const withdrawNetPreview = Math.max(0, parsedAmountNum - withdrawTaxPreview);

  return (
    <div className="space-y-8">
      {/* Top Grid: Balance Hero + Bonus Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Balance Card */}
        <section
          aria-label="Wallet balance"
          className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#141418] p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden"
        >
          <div className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-[#FF4D00]/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA] font-medium">
                <span>Available Balance</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{user.number}</span>
                {totalDailyRate > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-400 font-mono-tabular">
                      +{formatCurrency(totalDailyRate)}/day active
                    </span>
                  </>
                )}
              </div>

              <div className="mt-2 flex items-center gap-3">
                <p className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white font-mono-tabular">
                  {hideBalance ? '₱••••••' : formatCurrency(user.balance)}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setHideBalance((v) => !v);
                  }}
                  aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-white/10 bg-[#1C1C22] text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
                >
                  {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyReferral}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-white/10 bg-[#0B0B0D] hover:border-[#FF4D00]/50 text-xs font-mono-tabular text-[#D4D4D8] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{user.referralCode}</span>
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#A1A1AA]" />}
            </button>
          </div>

          {/* Action Buttons Row */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleOpenWalletModal('deposit')}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Deposit</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenWalletModal('withdraw')}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#1D1D23] hover:bg-[#26262E] border border-white/10 text-[#F5F5F7] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span>Withdraw</span>
            </button>

            <button
              type="button"
              onClick={handleCheckInClick}
              className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                todayCheckedIn
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-[#1D1D23] hover:bg-[#26262E] border-white/10 text-[#F5F5F7]'
              }`}
            >
              <CalendarCheck className="w-4 h-4 shrink-0" />
              <span>{todayCheckedIn ? 'Checked In' : 'Check-in ₱5'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playTapSound();
                onOpenTeam();
              }}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#1D1D23] hover:bg-[#26262E] border border-white/10 text-[#F5F5F7] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>Invite</span>
            </button>
          </div>
        </section>

        {/* Bonus & Rules Card + Sound Test */}
        <section className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="rounded-3xl border border-white/10 bg-[#141418] p-6 flex-1 flex flex-col justify-between gap-4 jbl-speaker-mesh">
            <div>
              <p className="text-xs font-medium text-[#A1A1AA]">Bonus &amp; Features</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white tracking-tight">
                {activePlans.filter((p) => p.status === 'Active').length} Active JBL Units
              </h2>
              <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-[#D4D4D8]">
                <span>Sign-up Bonus: ₱50</span>
                <span>Daily Check-in: ₱5</span>
                <span>Cashback: 30%-3%-2%</span>
                <span>Min Deposit: ₱250 (24/7)</span>
                <span>Min Withdraw: ₱100</span>
                <span>Tax: 5% · Unlimited</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/10">
              <div>
                <p className="text-xs text-[#A1A1AA]">Daily Rate</p>
                <p className="mt-0.5 text-sm font-bold font-mono-tabular text-emerald-400">
                  +{formatCurrency(totalDailyRate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#A1A1AA]">Withdrawal</p>
                <p className="mt-0.5 text-sm font-semibold text-white">24/7 Unlimited</p>
              </div>
            </div>
          </div>

          <SoundCheckWidget compact />
        </section>
      </div>

      {/* Inline Status Notification */}
      {statusMessage && (
        <div
          role="status"
          className="rounded-2xl border border-[#FF4D00]/40 bg-[#1A1310] px-5 py-4 flex items-center justify-between gap-4"
        >
          <p className="text-sm font-medium text-white min-w-0">{statusMessage}</p>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Dismiss notification"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-[#D4D4D8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Active JBL Units Earning Daily Income */}
      <section aria-label="Active JBL units" className="rounded-3xl border border-white/10 bg-[#141418] p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Active JBL Units
            </h2>
            <p className="text-sm text-[#A1A1AA] mt-0.5">
              Auto-credits daily income every 24 hours over your 100-day cycle
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToProducts}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1F1F26] hover:bg-[#FF4D00] border border-white/10 hover:border-[#FF4D00] text-xs font-semibold text-white inline-flex items-center gap-2 transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Browse Products</span>
          </button>
        </div>

        {activePlans.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-[#D4D4D8]">No active JBL units yet</p>
            <p className="text-xs text-[#71717A] mt-1">
              Deposit at least ₱250 and buy a JBL product to earn daily income.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {activePlans.map((plan) => {
              const progressPct = Math.min(100, Math.round((plan.daysCredited / plan.cycleDays) * 100));
              const earnedSoFar = plan.daysCredited * plan.dailyIncome;
              const isDone = plan.status === 'Completed';

              return (
                <article
                  key={plan.id}
                  className="rounded-2xl border border-white/10 bg-[#0B0B0D] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-base font-bold text-white">{plan.productName}</p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-[#A1A1AA]">
                        <span>Day {plan.daysCredited} of {plan.cycleDays}</span>
                        <span aria-hidden="true">·</span>
                        <span>{plan.status}</span>
                      </div>
                    </div>

                    <p className="text-sm font-bold font-mono-tabular text-emerald-400 whitespace-nowrap">
                      +{formatCurrency(plan.dailyIncome)}/day
                    </p>
                  </div>

                  {/* Cycle Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="h-2 w-full rounded-full bg-[#1C1C22] overflow-hidden">
                      <div
                        className="h-full bg-[#FF4D00] transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#A1A1AA] font-mono-tabular">
                      <span>Earned: {formatCurrency(earnedSoFar)}</span>
                      <span>Goal: {formatCurrency(plan.totalIncome)}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                      <Clock className="w-3.5 h-3.5 text-[#FF4D00]" />
                      <span>
                        {isDone
                          ? '100-day cycle finished'
                          : `Next payout in ${formatTimeRemaining(plan.lastCreditedAt, nowMs)}`}
                      </span>
                    </div>

                    {!isDone && (
                      <button
                        type="button"
                        onClick={() => onSimulateNextDay(plan.id)}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#1B1B20] hover:bg-[#FF4D00] border border-white/10 hover:border-[#FF4D00] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <FastForward className="w-3.5 h-3.5" />
                        <span>Test +24h</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Transactions Section (Below Balance & Active Units) */}
      <section aria-label="Transactions" className="rounded-3xl border border-white/10 bg-[#141418] p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Transactions
            </h2>
            <p className="text-sm text-[#A1A1AA] mt-0.5">
              Recent balance movements, bonuses, and referral cashback
            </p>
          </div>

          {/* Interactive Filter Controls */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0B0B0D] border border-white/10 self-start sm:self-auto">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'credit', label: 'Credits' },
                { id: 'debit', label: 'Debits' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playTapSound();
                  setTxFilter(item.id);
                }}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  txFilter === item.id
                    ? 'bg-[#FF4D00] text-white'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-[#D4D4D8]">No transactions recorded yet</p>
            <p className="text-xs text-[#71717A] mt-1">
              New deposits, daily payouts, and referral commissions will appear here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-white/10">
            {filteredTransactions.map((tx) => {
              const isCredit = tx.type === 'credit';
              return (
                <li
                  key={tx.id}
                  className="py-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                        isCredit
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                          : 'bg-white/5 border-white/10 text-[#F5F5F7]'
                      }`}
                    >
                      {isCredit ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{tx.title}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#A1A1AA]">
                        <span>{tx.date}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{tx.reference}</span>
                        <span aria-hidden="true">·</span>
                        <span>{tx.status}</span>
                      </div>
                    </div>
                  </div>

                  <p
                    className={`text-sm sm:text-base font-semibold font-mono-tabular whitespace-nowrap shrink-0 ${
                      isCredit ? 'text-emerald-400' : 'text-[#F5F5F7]'
                    }`}
                  >
                    {isCredit ? '+' : '-'}
                    {formatCurrency(tx.amount)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Deposit / Withdraw Modal */}
      {walletModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={walletModal === 'deposit' ? 'Deposit Funds' : 'Withdraw Funds'}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleWalletSubmit}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#141418] p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#FF6B2B] font-medium">
                  {walletModal === 'deposit'
                    ? 'Minimum Deposit: ₱250 · 24/7'
                    : 'Minimum: ₱100 · Unlimited · 5% Tax · 24/7'}
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">
                  {walletModal === 'deposit' ? 'Deposit Balance' : 'Withdraw Balance'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWalletModal(null)}
                aria-label="Close wallet dialog"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-white/10 text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {walletError && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{walletError}</span>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between text-xs text-[#A1A1AA] mb-1.5">
                <label htmlFor="wallet-amount">Amount (PHP)</label>
                <span className="font-mono-tabular">Current: {formatCurrency(user.balance)}</span>
              </div>
              <input
                id="wallet-amount"
                type="number"
                min={walletModal === 'deposit' ? MIN_DEPOSIT : MIN_WITHDRAW}
                step="any"
                required
                value={walletAmount}
                onChange={(e) => setWalletAmount(e.target.value)}
                placeholder={walletModal === 'deposit' ? 'Min ₱250' : 'Min ₱100'}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-base font-mono-tabular text-white"
              />
            </div>

            {walletModal === 'deposit' && (
              <div className="grid grid-cols-3 gap-2">
                {DEPOSIT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setWalletAmount(String(preset));
                    }}
                    className={`min-h-[38px] rounded-lg border text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
                      Number(walletAmount) === preset
                        ? 'bg-[#FF4D00] border-[#FF4D00] text-white'
                        : 'bg-[#0B0B0D] border-white/10 text-[#D4D4D8] hover:border-white/25'
                    }`}
                  >
                    {formatCurrency(preset)}
                  </button>
                ))}
              </div>
            )}

            {walletModal === 'withdraw' && (
              <div className="rounded-2xl border border-white/10 bg-[#0B0B0D] p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between text-[#A1A1AA]">
                  <span>Requested Amount</span>
                  <span className="font-mono-tabular text-white">{formatCurrency(parsedAmountNum)}</span>
                </div>
                <div className="flex items-center justify-between text-[#A1A1AA]">
                  <span>Withdrawal Tax (5%)</span>
                  <span className="font-mono-tabular text-red-300">-{formatCurrency(withdrawTaxPreview)}</span>
                </div>
                <div className="pt-2 border-t border-white/10 flex items-center justify-between font-semibold">
                  <span className="text-[#D4D4D8]">Net Payout Received</span>
                  <span className="font-mono-tabular text-emerald-400">{formatCurrency(withdrawNetPreview)}</span>
                </div>
              </div>
            )}

            <div>
              <p className="text-xs text-[#A1A1AA] mb-1.5">Channel</p>
              <div className="grid grid-cols-3 gap-2">
                {(['GCash', 'Maya', 'Bank'] as const).map((channel) => (
                  <button
                    key={channel}
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setWalletMethod(channel);
                    }}
                    className={`min-h-[42px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      walletMethod === channel
                        ? 'bg-[#FF4D00] border-[#FF4D00] text-white'
                        : 'bg-[#0B0B0D] border-white/10 text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {channel}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setWalletModal(null)}
                className="min-h-[48px] rounded-xl border border-white/10 bg-[#1B1B20] hover:bg-[#25252D] text-sm font-semibold text-[#D4D4D8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[48px] rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] text-white text-sm font-semibold cursor-pointer"
              >
                {walletModal === 'deposit' ? 'Confirm Deposit' : 'Confirm Withdraw'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
