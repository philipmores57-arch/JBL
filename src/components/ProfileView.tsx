import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  ChevronRight,
  Copy,
  Headphones,
  Landmark,
  Layers,
  Link2,
  LogOut,
  MessageSquare,
  ShieldCheck,
  Ticket,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { formatCurrency } from '../data/platformData';
import type { BankPayoutInfo, TeamStats, UserAccount } from '../types';
import { playJblPowerChord, playTapSound } from '../utils/sound';

interface ProfileViewProps {
  user: UserAccount;
  teamStats: TeamStats;
  soundEnabled: boolean;
  isAdmin?: boolean;
  initialModal?: 'team' | null;
  onClearInitialModal?: () => void;
  onToggleSound: () => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenAdmin?: () => void;
  onRedeemCode: (code: string) => { ok: boolean; amount?: number; error?: string };
  onNavigateHome: () => void;
  onSaveBankInfo: (bankInfo: BankPayoutInfo) => void;
  onLogout: () => void;
}

type ProfileModal = 'team' | 'bank' | 'support' | 'community' | 'redeem' | null;

export function ProfileView({
  user,
  teamStats,
  soundEnabled,
  isAdmin = false,
  initialModal = null,
  onClearInitialModal,
  onToggleSound,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenAdmin,
  onRedeemCode,
  onNavigateHome,
  onSaveBankInfo,
  onLogout,
}: ProfileViewProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeModal, setActiveModal] = useState<ProfileModal>(initialModal);
  const [redeemInput, setRedeemInput] = useState('');
  const [redeemFeedback, setRedeemFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Bank Info form state
  const [bankChannel, setBankChannel] = useState<BankPayoutInfo['channel']>(
    user.bankInfo?.channel || 'GCash'
  );
  const [bankAccountName, setBankAccountName] = useState(user.bankInfo?.accountName || '');
  const [bankAccountNumber, setBankAccountNumber] = useState(
    user.bankInfo?.accountNumber || user.number
  );
  const [bankSavedNotice, setBankSavedNotice] = useState(false);

  useEffect(() => {
    if (initialModal) {
      setActiveModal(initialModal);
      onClearInitialModal?.();
    }
  }, [initialModal, onClearInitialModal]);

  const inviteLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?ref=${encodeURIComponent(user.referralCode)}`
      : `/?ref=${user.referralCode}`;

  const handleCopyCode = () => {
    playTapSound();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(user.referralCode).catch(() => {});
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyLink = () => {
    playTapSound();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(inviteLink).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleBankSubmit = (e: FormEvent) => {
    e.preventDefault();
    playTapSound();
    onSaveBankInfo({
      channel: bankChannel,
      accountName: bankAccountName.trim() || user.number,
      accountNumber: bankAccountNumber.trim() || user.number,
    });
    setBankSavedNotice(true);
    window.setTimeout(() => {
      setBankSavedNotice(false);
      setActiveModal(null);
    }, 900);
  };

  const handleRedeemSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onRedeemCode(redeemInput.trim().toUpperCase());
    if (!res.ok) {
      playTapSound();
      setRedeemFeedback({ ok: false, text: res.error || 'Invalid redemption code.' });
      return;
    }
    playJblPowerChord();
    setRedeemFeedback({
      ok: true,
      text: `Redeemed ${formatCurrency(res.amount || 0)} to your wallet balance!`,
    });
    setRedeemInput('');
  };

  const activePlansCount = (user.activePlans || []).filter((p) => p.status === 'Active').length;
  const totalTeamMembers = teamStats.level1Count + teamStats.level2Count + teamStats.level3Count;

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#FF4D00] text-white font-display text-2xl font-extrabold flex items-center justify-center shrink-0">
            JBL
          </div>
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">
              Member Profile
            </h1>
            <p className="text-xs text-[#A1A1AA] font-mono-tabular">
              {user.number} · Balance {formatCurrency(user.balance)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer ${
            soundEnabled
              ? 'bg-[#141418] border-[#FF4D00]/50 text-white'
              : 'bg-[#141418] border-white/10 text-[#A1A1AA]'
          }`}
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-[#FF4D00]" />
          ) : (
            <VolumeX className="w-4 h-4 text-[#A1A1AA]" />
          )}
          <span>{soundEnabled ? 'JBL Sound On' : 'Sound Muted'}</span>
        </button>
      </div>

      {/* Section 1: Quick actions */}
      <section aria-label="Quick actions" className="space-y-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white">Quick actions</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              playTapSound();
              setActiveModal('team');
            }}
            className="min-h-[68px] rounded-2xl border border-white/10 bg-[#141418] hover:border-[#FF4D00]/50 px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FF4D00]/15 text-[#FF4D00] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">My Team</p>
                <p className="text-xs text-[#A1A1AA] truncate">
                  Network &amp; referrals ({totalTeamMembers}) · 30%-3%-2%
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#71717A] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              onNavigateHome();
            }}
            className="min-h-[68px] rounded-2xl border border-white/10 bg-[#141418] hover:border-[#FF4D00]/50 px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FF4D00]/15 text-[#FF4D00] flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">My Plans</p>
                <p className="text-xs text-[#A1A1AA] truncate">
                  Active JBL units ({activePlansCount})
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#71717A] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              onNavigateHome();
            }}
            className="min-h-[68px] rounded-2xl border border-white/10 bg-[#141418] hover:border-[#FF4D00]/50 px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FF4D00]/15 text-[#FF4D00] flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">Earnings</p>
                <p className="text-xs text-[#A1A1AA] truncate">Transaction history</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#71717A] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              setActiveModal('bank');
            }}
            className="min-h-[68px] rounded-2xl border border-white/10 bg-[#141418] hover:border-[#FF4D00]/50 px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FF4D00]/15 text-[#FF4D00] flex items-center justify-center shrink-0">
                <Landmark className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">Bank Info</p>
                <p className="text-xs text-[#A1A1AA] truncate">
                  {user.bankInfo
                    ? `${user.bankInfo.channel} · ${user.bankInfo.accountNumber}`
                    : 'Payout details'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#71717A] shrink-0" />
          </button>
        </div>
      </section>

      {/* Section 2: Identity */}
      <section aria-label="Identity" className="space-y-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white">Identity</h2>
          <p className="text-xs text-[#A1A1AA]">Account details</p>
        </div>

        <dl className="rounded-3xl border border-white/10 bg-[#141418] divide-y divide-white/10">
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <dt className="text-sm text-[#A1A1AA]">Name</dt>
            <dd className="text-sm font-semibold font-mono-tabular text-white">{user.number}</dd>
          </div>

          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <dt className="text-sm text-[#A1A1AA]">User ID</dt>
            <dd className="text-sm font-semibold font-mono-tabular text-white">{user.id}</dd>
          </div>

          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <dt className="text-sm text-[#A1A1AA]">Phone</dt>
            <dd className="text-sm font-semibold font-mono-tabular text-white">{user.number}</dd>
          </div>

          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <dt className="text-sm text-[#A1A1AA]">Referral Code</dt>
            <dd className="flex items-center gap-2.5">
              <span className="text-sm font-semibold font-mono-tabular text-[#FF6B2B]">
                {user.referralCode}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Copy referral code"
                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-white/10 bg-[#0B0B0D] hover:border-[#FF4D00]/50 text-xs font-medium text-[#D4D4D8] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'Copied' : 'Copy'}</span>
              </button>
            </dd>
          </div>

          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <dt className="text-sm text-[#A1A1AA]">Member Since</dt>
            <dd className="text-sm font-semibold text-white">{user.createdAt}</dd>
          </div>
        </dl>
      </section>

      {/* Section 3: Services */}
      <section aria-label="Services" className="space-y-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white">Services</h2>
          <p className="text-xs text-[#A1A1AA]">More settings</p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#141418] divide-y divide-white/10 overflow-hidden">
          <button
            type="button"
            onClick={() => {
              playTapSound();
              onOpenDeposit();
            }}
            className="w-full min-h-[64px] px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                <ArrowDownToLine className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">Deposit</p>
                <p className="text-xs text-[#A1A1AA]">Add funds to your account · Min ₱250 (24/7)</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#71717A] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              onOpenWithdraw();
            }}
            className="w-full min-h-[64px] px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/5 text-[#F5F5F7] flex items-center justify-center shrink-0">
                <ArrowUpFromLine className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">Withdraw</p>
                <p className="text-xs text-[#A1A1AA]">Min ₱100 · Unlimited · 5% tax · 24/7</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#71717A] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              setRedeemFeedback(null);
              setActiveModal('redeem');
            }}
            className="w-full min-h-[64px] px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FF4D00]/15 text-[#FF4D00] flex items-center justify-center shrink-0">
                <Ticket className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">Redeem Code</p>
                <p className="text-xs text-[#A1A1AA]">Claim gift or promo balance code</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#71717A] shrink-0" />
          </button>

          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={() => {
                playTapSound();
                onOpenAdmin();
              }}
              className="w-full min-h-[64px] px-5 py-3.5 flex items-center justify-between gap-4 text-left bg-[#FF4D00]/10 hover:bg-[#FF4D00]/20 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#FF4D00] text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Admin Panel</p>
                  <p className="text-xs text-[#FF8C5A]">Manage users, funds, withdrawals &amp; codes</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#FF6B2B] shrink-0" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playTapSound();
              setActiveModal('support');
            }}
            className="w-full min-h-[64px] px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/5 text-[#F5F5F7] flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">Support</p>
                <p className="text-xs text-[#A1A1AA]">Contact our team</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#71717A] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              setActiveModal('community');
            }}
            className="w-full min-h-[64px] px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/5 text-[#F5F5F7] flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">Community</p>
                <p className="text-xs text-[#A1A1AA]">Join our channel</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#71717A] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              onLogout();
            }}
            className="w-full min-h-[64px] px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-400 flex items-center justify-center shrink-0">
                <LogOut className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-red-300">Sign Out</p>
                <p className="text-xs text-[#A1A1AA]">Securely end your session</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-red-400/70 shrink-0" />
          </button>
        </div>
      </section>

      {/* Modals for My Team, Bank Info, Support, Community */}
      {activeModal === 'team' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="My Team"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#141418] p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#FF6B2B] font-medium">
                  Investment Cashback · 30% - 3% - 2%
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">My Team</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-white/10 text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Invite Link Box */}
            <div className="rounded-2xl border border-white/10 bg-[#0B0B0D] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                <Link2 className="w-3.5 h-3.5 text-[#FF4D00]" />
                <span>Your Invite Link</span>
              </div>
              <p className="text-xs font-mono-tabular text-[#D4D4D8] break-all bg-[#141418] rounded-xl px-3 py-2.5 border border-white/10">
                {inviteLink}
              </p>
              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#A1A1AA]">
                  Code: <strong className="font-mono-tabular text-white">{user.referralCode}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-white/10 bg-[#1B1B20] hover:border-[#FF4D00]/50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'Link Copied' : 'Copy Link'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 3-Tier Referral Commission Breakdown */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-white/10 bg-[#0B0B0D] p-3.5 text-center">
                <p className="text-xs text-[#A1A1AA]">Level 1</p>
                <p className="mt-0.5 font-display text-xl font-bold text-[#FF6B2B]">30%</p>
                <p className="mt-1 text-xs font-mono-tabular text-white">
                  {teamStats.level1Count} members
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0B0B0D] p-3.5 text-center">
                <p className="text-xs text-[#A1A1AA]">Level 2</p>
                <p className="mt-0.5 font-display text-xl font-bold text-[#FF6B2B]">3%</p>
                <p className="mt-1 text-xs font-mono-tabular text-white">
                  {teamStats.level2Count} members
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0B0B0D] p-3.5 text-center">
                <p className="text-xs text-[#A1A1AA]">Level 3</p>
                <p className="mt-0.5 font-display text-xl font-bold text-[#FF6B2B]">2%</p>
                <p className="mt-1 text-xs font-mono-tabular text-white">
                  {teamStats.level3Count} members
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0B0B0D] px-4 py-3.5 flex items-center justify-between">
              <span className="text-xs text-[#A1A1AA]">Total Referral Cashback Earned</span>
              <span className="text-base font-bold font-mono-tabular text-emerald-400">
                {formatCurrency(teamStats.totalCommission)}
              </span>
            </div>

            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              Earn 30% (Level 1), 3% (Level 2), and 2% (Level 3) commission automatically whenever your invited team members buy any JBL product.
              {user.referredBy ? ` Joined via referral code ${user.referredBy}.` : ''}
            </p>
          </div>
        </div>
      )}

      {activeModal === 'bank' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Bank Info"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleBankSubmit}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#141418] p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#FF6B2B] font-medium">Payout details</p>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">Bank Info</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-white/10 text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <p className="text-xs text-[#A1A1AA] mb-1.5">Payout Channel</p>
              <div className="grid grid-cols-3 gap-2">
                {(['GCash', 'Maya', 'Bank'] as const).map((channel) => (
                  <button
                    key={channel}
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setBankChannel(channel);
                    }}
                    className={`min-h-[42px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      bankChannel === channel
                        ? 'bg-[#FF4D00] border-[#FF4D00] text-white'
                        : 'bg-[#0B0B0D] border-white/10 text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {channel}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="bank-acc-name" className="block text-xs text-[#A1A1AA] mb-1.5">
                Account Name
              </label>
              <input
                id="bank-acc-name"
                type="text"
                required
                value={bankAccountName}
                onChange={(e) => setBankAccountName(e.target.value)}
                placeholder="Full name"
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm text-white"
              />
            </div>

            <div>
              <label htmlFor="bank-acc-num" className="block text-xs text-[#A1A1AA] mb-1.5">
                Account / Wallet Number
              </label>
              <input
                id="bank-acc-num"
                type="text"
                required
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                placeholder="0917 000 0000"
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm font-mono-tabular text-white"
              />
            </div>

            {bankSavedNotice && (
              <p className="text-xs font-medium text-emerald-400">Payout details saved.</p>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] text-white text-sm font-semibold cursor-pointer"
            >
              Save Payout Details
            </button>
          </form>
        </div>
      )}

      {(activeModal === 'support' || activeModal === 'community') && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeModal === 'support' ? 'Support' : 'Community'}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#141418] p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#FF6B2B] font-medium">
                  {activeModal === 'support' ? 'Contact our team' : 'Join our channel'}
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">
                  {activeModal === 'support' ? 'JBL Support' : 'JBL Community'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-white/10 text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-[#D4D4D8] leading-relaxed">
              {activeModal === 'support'
                ? 'Need help with deposits (min ₱250), withdrawals (min ₱100 · 5% tax), or your JBL units? Connect your support desk link here.'
                : 'Connect with fellow JBL Sound Platform members for announcements, events, and referral updates.'}
            </p>

            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="w-full min-h-[48px] rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] text-white text-sm font-semibold cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {activeModal === 'redeem' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Redeem Code"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleRedeemSubmit}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#141418] p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#FF6B2B] font-medium">Promo / Gift Reward</p>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">Redeem Code</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-white/10 text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {redeemFeedback && (
              <div
                role={redeemFeedback.ok ? 'status' : 'alert'}
                className={`rounded-xl border px-4 py-3 text-xs ${
                  redeemFeedback.ok
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                    : 'border-red-500/30 bg-red-500/10 text-red-200'
                }`}
              >
                {redeemFeedback.text}
              </div>
            )}

            <div>
              <label htmlFor="user-redeem-input" className="block text-xs text-[#A1A1AA] mb-1.5">
                Enter Redemption Code
              </label>
              <input
                id="user-redeem-input"
                type="text"
                required
                value={redeemInput}
                onChange={(e) => setRedeemInput(e.target.value.toUpperCase())}
                placeholder="e.g. JBL88A2"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-base font-mono-tabular uppercase text-white placeholder:normal-case placeholder:text-[#52525B]"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] text-white text-sm font-semibold cursor-pointer"
            >
              Claim Reward
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
