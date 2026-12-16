import {
  Ban,
  Check,
  CheckCircle2,
  Copy,
  Gift,
  KeyRound,
  Layers,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Ticket,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { formatCurrency, isAdminPhone, JBL_PRODUCTS } from '../data/platformData';
import type {
  CloudPayConfig,
  DepositRecord,
  RedemptionCode,
  UserAccount,
  WithdrawalRecord,
  WithdrawMode,
} from '../types';
import { playJblPowerChord, playTapSound } from '../utils/sound';

type AdminSubTab = 'reports' | 'funds_plan' | 'users' | 'withdrawals' | 'redeem';

interface AdminPanelViewProps {
  users: UserAccount[];
  deposits: DepositRecord[];
  withdrawals: WithdrawalRecord[];
  withdrawMode: WithdrawMode;
  cloudPay: CloudPayConfig;
  redemptionCodes: RedemptionCode[];
  onAddFunds: (userId: string, amount: number, note: string) => { ok: boolean; error?: string };
  onGrantPlan: (userId: string, productId: string) => { ok: boolean; error?: string };
  onToggleBanUser: (userId: string) => void;
  onChangeUserPassword: (userId: string, newPassword: string) => { ok: boolean; error?: string };
  onChangeWithdrawMode: (mode: WithdrawMode) => void;
  onSaveCloudPay: (config: CloudPayConfig) => void;
  onApproveWithdrawal: (withdrawalId: string) => void;
  onRejectWithdrawal: (withdrawalId: string) => void;
  onCreateRedemptionCode: (payload: {
    code: string;
    amount: number;
    maxUses: number;
  }) => { ok: boolean; error?: string };
  onToggleRedemptionCode: (codeId: string) => void;
}

const SUB_TABS: { id: AdminSubTab; label: string }[] = [
  { id: 'reports', label: '1. Reports' },
  { id: 'funds_plan', label: '2. Add Funds & Plan' },
  { id: 'users', label: '3. Manage Users' },
  { id: 'withdrawals', label: '4. Withdraw & CloudPay' },
  { id: 'redeem', label: '5. Redeem Codes' },
];

export function AdminPanelView({
  users,
  deposits,
  withdrawals,
  withdrawMode,
  cloudPay,
  redemptionCodes,
  onAddFunds,
  onGrantPlan,
  onToggleBanUser,
  onChangeUserPassword,
  onChangeWithdrawMode,
  onSaveCloudPay,
  onApproveWithdrawal,
  onRejectWithdrawal,
  onCreateRedemptionCode,
  onToggleRedemptionCode,
}: AdminPanelViewProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('reports');
  const [notice, setNotice] = useState<string | null>(null);

  // Add Funds state
  const [fundUserId, setFundUserId] = useState(users[0]?.id || '');
  const [fundAmount, setFundAmount] = useState('500');
  const [fundNote, setFundNote] = useState('');

  // Grant Plan state
  const [planUserId, setPlanUserId] = useState(users[0]?.id || '');
  const [planProductId, setPlanProductId] = useState(JBL_PRODUCTS[0].id);

  // Manage Users state
  const [userSearch, setUserSearch] = useState('');
  const [passwordTarget, setPasswordTarget] = useState<UserAccount | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');

  // CloudPay config state
  const [cpEnabled, setCpEnabled] = useState(cloudPay.enabled);
  const [cpMerchantId, setCpMerchantId] = useState(cloudPay.merchantId);
  const [cpEndpoint, setCpEndpoint] = useState(cloudPay.apiEndpoint);

  // Redemption code form state
  const [newCodeText, setNewCodeText] = useState(() => `JBL${Math.random().toString(36).substring(2, 7).toUpperCase()}`);
  const [newCodeAmount, setNewCodeAmount] = useState('50');
  const [newCodeMaxUses, setNewCodeMaxUses] = useState('10');
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  const totalDepositAmount = deposits.reduce((sum, d) => sum + d.amount, 0);
  const totalWithdrawAmount = withdrawals
    .filter((w) => w.status !== 'Rejected')
    .reduce((sum, w) => sum + w.amount, 0);
  const pendingWithdrawCount = withdrawals.filter((w) => w.status === 'Pending').length;

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return u.number.toLowerCase().includes(q) || u.id.toLowerCase().includes(q);
  });

  const handleAddFundsSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onAddFunds(fundUserId, Number(fundAmount), fundNote);
    if (!res.ok) {
      setNotice(res.error || 'Could not add funds.');
      return;
    }
    playJblPowerChord();
    setFundNote('');
    setNotice(`Added ${formatCurrency(Number(fundAmount))} to user account.`);
  };

  const handleGrantPlanSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onGrantPlan(planUserId, planProductId);
    if (!res.ok) {
      setNotice(res.error || 'Could not grant plan.');
      return;
    }
    const product = JBL_PRODUCTS.find((p) => p.id === planProductId);
    playJblPowerChord();
    setNotice(`Granted ${product?.name || 'JBL Plan'} to user.`);
  };

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!passwordTarget) return;
    const res = onChangeUserPassword(passwordTarget.id, newPasswordInput);
    if (!res.ok) {
      setNotice(res.error || 'Password update failed.');
      return;
    }
    playTapSound();
    setNotice(`Updated password for ${passwordTarget.number}.`);
    setPasswordTarget(null);
    setNewPasswordInput('');
  };

  const handleCloudPaySubmit = (e: FormEvent) => {
    e.preventDefault();
    playTapSound();
    onSaveCloudPay({
      enabled: cpEnabled,
      merchantId: cpMerchantId.trim(),
      apiEndpoint: cpEndpoint.trim(),
    });
    setNotice('CloudPay configuration saved.');
  };

  const handleCreateCodeSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onCreateRedemptionCode({
      code: newCodeText.trim().toUpperCase(),
      amount: Number(newCodeAmount),
      maxUses: Number(newCodeMaxUses),
    });
    if (!res.ok) {
      setNotice(res.error || 'Could not create code.');
      return;
    }
    playJblPowerChord();
    setNotice(`Created redemption code ${newCodeText.trim().toUpperCase()}.`);
    setNewCodeText(`JBL${Math.random().toString(36).substring(2, 7).toUpperCase()}`);
  };

  const handleCopyCode = (id: string, code: string) => {
    playTapSound();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCodeId(id);
    window.setTimeout(() => setCopiedCodeId(null), 1600);
  };

  return (
    <div className="space-y-6">
      {/* Admin Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#FF6B2B]">Admin Control · 09559816744</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            JBL Admin Panel
          </h1>
        </div>

        <div className="text-xs text-[#A1A1AA] font-mono-tabular">
          Mode: <strong className="text-white uppercase">{withdrawMode} Withdraw</strong>
          {pendingWithdrawCount > 0 ? ` · ${pendingWithdrawCount} pending` : ''}
        </div>
      </div>

      {/* Clear Numbered Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#141418] border border-white/10 overflow-x-auto">
        {SUB_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              playTapSound();
              setSubTab(tab.id);
              setNotice(null);
            }}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === tab.id
                ? 'bg-[#FF4D00] text-white'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-2xl border border-[#FF4D00]/40 bg-[#1A1310] px-5 py-3.5 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#FF6B2B] shrink-0" />
            <p className="text-sm text-white">{notice}</p>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#A1A1AA] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: REPORTS (Magkano Deposit, Magkano Withdrawal, Sino-sino nag-Deposit) */}
      {subTab === 'reports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-white/10 bg-[#141418] p-5">
              <p className="text-xs text-[#A1A1AA]">Total Deposits</p>
              <p className="mt-1.5 font-display text-3xl font-extrabold font-mono-tabular text-emerald-400">
                {formatCurrency(totalDepositAmount)}
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA]">{deposits.length} deposit records</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#141418] p-5">
              <p className="text-xs text-[#A1A1AA]">Total Withdrawals</p>
              <p className="mt-1.5 font-display text-3xl font-extrabold font-mono-tabular text-white">
                {formatCurrency(totalWithdrawAmount)}
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                {withdrawals.filter((w) => w.status !== 'Rejected').length} processed / queued
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#141418] p-5">
              <p className="text-xs text-[#A1A1AA]">Registered Users</p>
              <p className="mt-1.5 font-display text-3xl font-extrabold font-mono-tabular text-white">
                {users.length}
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                {users.filter((u) => u.isBanned).length} banned
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#141418] p-5">
              <p className="text-xs text-[#A1A1AA]">Withdraw Mode</p>
              <p className="mt-1.5 font-display text-3xl font-extrabold text-[#FF6B2B] uppercase">
                {withdrawMode}
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                CloudPay: {cloudPay.enabled ? 'Connected' : 'Ready to connect'}
              </p>
            </div>
          </div>

          {/* Sino-sino ang nag-Deposit */}
          <section className="rounded-3xl border border-white/10 bg-[#141418] p-6">
            <div className="pb-4 border-b border-white/10">
              <h2 className="font-display text-2xl font-bold text-white">Sino-sino ang nag-Deposit</h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Complete list of members who deposited or received admin funds
              </p>
            </div>

            {deposits.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#A1A1AA]">No deposits recorded yet.</p>
            ) : (
              <ul className="divide-y divide-white/10">
                {deposits.map((dep) => (
                  <li key={dep.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white font-mono-tabular">
                        {dep.userNumber}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                        <span>{dep.method}</span>
                        <span aria-hidden="true">·</span>
                        <span>{dep.date}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{dep.reference}</span>
                        <span aria-hidden="true">·</span>
                        <span>{dep.source === 'admin' ? 'Admin Credit' : 'User Deposit'}</span>
                      </div>
                    </div>

                    <p className="text-base font-bold font-mono-tabular text-emerald-400">
                      +{formatCurrency(dep.amount)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: ADD FUNDS & GRANT PLAN */}
      {subTab === 'funds_plan' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Add Funds */}
          <form
            onSubmit={handleAddFundsSubmit}
            className="rounded-3xl border border-white/10 bg-[#141418] p-6 space-y-5"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FF4D00]/15 text-[#FF4D00] flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Add Funds to User</h2>
                <p className="text-xs text-[#A1A1AA]">Instantly credit wallet balance to a member</p>
              </div>
            </div>

            <div>
              <label htmlFor="admin-fund-user" className="block text-xs text-[#D4D4D8] mb-1.5">
                Select User
              </label>
              <select
                id="admin-fund-user"
                value={fundUserId}
                onChange={(e) => setFundUserId(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm text-white"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.number} (ID: {u.id}) — Bal: {formatCurrency(u.balance)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="admin-fund-amount" className="block text-xs text-[#D4D4D8] mb-1.5">
                Amount (PHP)
              </label>
              <input
                id="admin-fund-amount"
                type="number"
                min="1"
                step="any"
                required
                value={fundAmount}
                onChange={(e) => setFundAmount(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm font-mono-tabular text-white"
              />
            </div>

            <div>
              <label htmlFor="admin-fund-note" className="block text-xs text-[#D4D4D8] mb-1.5">
                Note (Optional)
              </label>
              <input
                id="admin-fund-note"
                type="text"
                value={fundNote}
                onChange={(e) => setFundNote(e.target.value)}
                placeholder="e.g. Verified GCash deposit"
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm text-white placeholder:text-[#52525B]"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add Funds Now</span>
            </button>
          </form>

          {/* Grant Plan to User */}
          <form
            onSubmit={handleGrantPlanSubmit}
            className="rounded-3xl border border-white/10 bg-[#141418] p-6 space-y-5"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FF4D00]/15 text-[#FF4D00] flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Grant Plan to User</h2>
                <p className="text-xs text-[#A1A1AA]">Activate a JBL product unit directly for a user</p>
              </div>
            </div>

            <div>
              <label htmlFor="admin-plan-user" className="block text-xs text-[#D4D4D8] mb-1.5">
                Select User
              </label>
              <select
                id="admin-plan-user"
                value={planUserId}
                onChange={(e) => setPlanUserId(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm text-white"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.number} (ID: {u.id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="admin-plan-product" className="block text-xs text-[#D4D4D8] mb-1.5">
                Select JBL Product Plan
              </label>
              <select
                id="admin-plan-product"
                value={planProductId}
                onChange={(e) => setPlanProductId(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm text-white"
              >
                {JBL_PRODUCTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatCurrency(p.amount)} ({formatCurrency(p.dailyIncome)}/day · {p.cycleDays}d)
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Gift className="w-4 h-4" />
              <span>Grant Plan to User</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: MANAGE USERS (Balance, Ban/Unban, Change Password) */}
      {subTab === 'users' && (
        <section className="rounded-3xl border border-white/10 bg-[#141418] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Manage Users</h2>
              <p className="text-xs text-[#A1A1AA]">
                View balances, ban/unban members, or reset user passwords
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search number or ID"
                className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm text-white placeholder:text-[#52525B]"
              />
            </div>
          </div>

          <ul className="divide-y divide-white/10">
            {filteredUsers.map((u) => {
              const isSelfAdmin = isAdminPhone(u.number);
              return (
                <li
                  key={u.id}
                  className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold font-mono-tabular text-white">
                        {u.number}
                      </span>
                      <span aria-hidden="true" className="text-[#71717A]">·</span>
                      <span className="text-xs font-mono-tabular text-[#A1A1AA]">ID: {u.id}</span>
                      <span aria-hidden="true" className="text-[#71717A]">·</span>
                      <span
                        className={`text-xs font-semibold ${
                          u.isBanned ? 'text-red-400' : 'text-emerald-400'
                        }`}
                      >
                        {u.isBanned ? 'Banned' : isSelfAdmin ? 'Admin' : 'Active'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#A1A1AA]">
                      <span>
                        Balance:{' '}
                        <strong className="font-mono-tabular text-white">
                          {formatCurrency(u.balance)}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Plans: {(u.activePlans || []).length}</span>
                      <span aria-hidden="true">·</span>
                      <span>Code: {u.referralCode}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        playTapSound();
                        setPasswordTarget(u);
                        setNewPasswordInput('');
                      }}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-white/10 bg-[#0B0B0D] hover:border-[#FF4D00]/50 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#FF6B2B]" />
                      <span>Change Password</span>
                    </button>

                    {!isSelfAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          playTapSound();
                          onToggleBanUser(u.id);
                          setNotice(
                            u.isBanned
                              ? `Unbanned ${u.number}.`
                              : `Banned ${u.number}. They can no longer sign in.`
                          );
                        }}
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                          u.isBanned
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                            : 'border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                        }`}
                      >
                        {u.isBanned ? <UserCheck className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                        <span>{u.isBanned ? 'Unban User' : 'Ban User'}</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* TAB 4: WITHDRAWALS & CLOUDPAY (Auto Withdraw vs Manual Withdraw) */}
      {subTab === 'withdrawals' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Auto vs Manual Switch */}
            <section className="rounded-3xl border border-white/10 bg-[#141418] p-6 space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Withdrawal Processing Mode
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Switch between instant Auto Withdraw (CloudPay) and Manual Admin approval
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    onChangeWithdrawMode('auto');
                    setNotice('Switched to Auto Withdraw mode.');
                  }}
                  className={`min-h-[64px] p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                    withdrawMode === 'auto'
                      ? 'bg-[#FF4D00] border-[#FF4D00] text-white'
                      : 'bg-[#0B0B0D] border-white/10 text-[#D4D4D8] hover:border-white/25'
                  }`}
                >
                  <p className="text-sm font-bold">Auto Withdraw</p>
                  <p className="text-xs opacity-85 mt-0.5">Instant payout via CloudPay</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    onChangeWithdrawMode('manual');
                    setNotice('Switched to Manual Withdraw mode.');
                  }}
                  className={`min-h-[64px] p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                    withdrawMode === 'manual'
                      ? 'bg-[#FF4D00] border-[#FF4D00] text-white'
                      : 'bg-[#0B0B0D] border-white/10 text-[#D4D4D8] hover:border-white/25'
                  }`}
                >
                  <p className="text-sm font-bold">Manual Withdraw</p>
                  <p className="text-xs opacity-85 mt-0.5">Requires Admin Approve / Reject</p>
                </button>
              </div>
            </section>

            {/* CloudPay Gateway Config */}
            <form
              onSubmit={handleCloudPaySubmit}
              className="rounded-3xl border border-white/10 bg-[#141418] p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">CloudPay Connection</h2>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    Configure CloudPay credentials for automated payouts
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setCpEnabled((v) => !v);
                  }}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                    cpEnabled
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#0B0B0D] border-white/10 text-[#A1A1AA]'
                  }`}
                >
                  {cpEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cp-merchant" className="block text-xs text-[#D4D4D8] mb-1">
                    CloudPay Merchant ID
                  </label>
                  <input
                    id="cp-merchant"
                    type="text"
                    value={cpMerchantId}
                    onChange={(e) => setCpMerchantId(e.target.value)}
                    placeholder="e.g. CP-MERCHANT-01"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-xs font-mono-tabular text-white"
                  />
                </div>
                <div>
                  <label htmlFor="cp-endpoint" className="block text-xs text-[#D4D4D8] mb-1">
                    CloudPay API Endpoint
                  </label>
                  <input
                    id="cp-endpoint"
                    type="url"
                    value={cpEndpoint}
                    onChange={(e) => setCpEndpoint(e.target.value)}
                    placeholder="https://api.cloudpay..."
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-xs font-mono-tabular text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#1D1D23] hover:bg-[#FF4D00] border border-white/10 hover:border-[#FF4D00] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Save CloudPay Config</span>
              </button>
            </form>
          </div>

          {/* Withdrawal Requests Queue */}
          <section className="rounded-3xl border border-white/10 bg-[#141418] p-6">
            <div className="pb-4 border-b border-white/10">
              <h2 className="font-display text-2xl font-bold text-white">Withdrawal Requests</h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Approve or reject manual withdrawals (rejection refunds user balance)
              </p>
            </div>

            {withdrawals.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#A1A1AA]">No withdrawal requests yet.</p>
            ) : (
              <ul className="divide-y divide-white/10">
                {withdrawals.map((w) => (
                  <li
                    key={w.id}
                    className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold font-mono-tabular text-white">
                          {w.userNumber}
                        </span>
                        <span aria-hidden="true" className="text-[#71717A]">·</span>
                        <span className="text-xs text-[#A1A1AA]">{w.method}</span>
                        <span aria-hidden="true" className="text-[#71717A]">·</span>
                        <span className="text-xs uppercase text-[#FF6B2B] font-semibold">
                          {w.mode}
                        </span>
                        <span aria-hidden="true" className="text-[#71717A]">·</span>
                        <span
                          className={`text-xs font-semibold ${
                            w.status === 'Completed'
                              ? 'text-emerald-400'
                              : w.status === 'Rejected'
                              ? 'text-red-400'
                              : 'text-amber-300'
                          }`}
                        >
                          {w.status}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-[#A1A1AA] font-mono-tabular">
                        Requested: {formatCurrency(w.amount)} · Net: {formatCurrency(w.netAmount)} (5% tax) · {w.date}
                      </div>
                    </div>

                    {w.status === 'Pending' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            playJblPowerChord();
                            onApproveWithdrawal(w.id);
                            setNotice(`Approved withdrawal ${w.reference}.`);
                          }}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-semibold text-emerald-300 cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playTapSound();
                            onRejectWithdrawal(w.id);
                            setNotice(`Rejected & refunded withdrawal ${w.reference}.`);
                          }}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-semibold text-red-300 cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB 5: CREATE REDEMPTION CODE */}
      {subTab === 'redeem' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateCodeSubmit}
            className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#141418] p-6 space-y-5"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FF4D00]/15 text-[#FF4D00] flex items-center justify-center shrink-0">
                <Ticket className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Create Redemption Code</h2>
                <p className="text-xs text-[#A1A1AA]">Users can redeem this code for wallet balance</p>
              </div>
            </div>

            <div>
              <label htmlFor="redeem-code-input" className="block text-xs text-[#D4D4D8] mb-1.5">
                Code
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="redeem-code-input"
                  type="text"
                  required
                  value={newCodeText}
                  onChange={(e) => setNewCodeText(e.target.value.toUpperCase())}
                  className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm font-mono-tabular uppercase text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setNewCodeText(`JBL${Math.random().toString(36).substring(2, 7).toUpperCase()}`);
                  }}
                  aria-label="Generate random code"
                  className="min-h-[46px] min-w-[46px] inline-flex items-center justify-center rounded-xl border border-white/10 bg-[#0B0B0D] text-[#A1A1AA] hover:text-white cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="redeem-amount" className="block text-xs text-[#D4D4D8] mb-1.5">
                  Reward Amount (₱)
                </label>
                <input
                  id="redeem-amount"
                  type="number"
                  min="1"
                  required
                  value={newCodeAmount}
                  onChange={(e) => setNewCodeAmount(e.target.value)}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm font-mono-tabular text-white"
                />
              </div>

              <div>
                <label htmlFor="redeem-max-uses" className="block text-xs text-[#D4D4D8] mb-1.5">
                  Max Uses
                </label>
                <input
                  id="redeem-max-uses"
                  type="number"
                  min="1"
                  required
                  value={newCodeMaxUses}
                  onChange={(e) => setNewCodeMaxUses(e.target.value)}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm font-mono-tabular text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] text-white text-sm font-semibold cursor-pointer"
            >
              Create Code
            </button>
          </form>

          <section className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#141418] p-6">
            <div className="pb-4 border-b border-white/10">
              <h2 className="font-display text-2xl font-bold text-white">Active Redemption Codes</h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Share codes with users so they can claim balance rewards
              </p>
            </div>

            {redemptionCodes.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#A1A1AA]">No redemption codes created yet.</p>
            ) : (
              <ul className="divide-y divide-white/10">
                {redemptionCodes.map((rc) => (
                  <li key={rc.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold font-mono-tabular text-[#FF6B2B]">
                          {rc.code}
                        </span>
                        <span aria-hidden="true" className="text-[#71717A]">·</span>
                        <span className="text-sm font-bold font-mono-tabular text-emerald-400">
                          {formatCurrency(rc.amount)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#A1A1AA] font-mono-tabular">
                        Used {rc.usedByUserIds.length} / {rc.maxUses} · {rc.active ? 'Active' : 'Disabled'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(rc.id, rc.code)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl border border-white/10 bg-[#0B0B0D] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedCodeId === rc.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedCodeId === rc.id ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playTapSound();
                          onToggleRedemptionCode(rc.id);
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl border border-white/10 bg-[#1B1B20] text-xs font-semibold text-[#D4D4D8] hover:text-white cursor-pointer"
                      >
                        {rc.active ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Change Password Modal */}
      {passwordTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Change User Password"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handlePasswordSubmit}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#141418] p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#FF6B2B] font-medium">Manage User</p>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">
                  Change Password · {passwordTarget.number}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-white/10 text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label htmlFor="admin-new-pass" className="block text-xs text-[#D4D4D8] mb-1.5">
                New Password (minimum 6 characters)
              </label>
              <input
                id="admin-new-pass"
                type="text"
                required
                minLength={6}
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                placeholder="Enter new password"
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                className="min-h-[48px] rounded-xl border border-white/10 bg-[#1B1B20] text-sm font-semibold text-[#D4D4D8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[48px] rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] text-white text-sm font-semibold cursor-pointer"
              >
                Update Password
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
