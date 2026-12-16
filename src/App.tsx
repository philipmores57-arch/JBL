import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AdminPanelView } from './components/AdminPanelView';
import { AuthScreen } from './components/AuthScreen';
import { BottomNav } from './components/BottomNav';
import { DashboardHome } from './components/DashboardHome';
import { JblLogo } from './components/JblLogo';
import { ProductsView } from './components/ProductsView';
import { ProfileView } from './components/ProfileView';
import {
  ADMIN_ACCOUNT,
  DEMO_ACCOUNT,
  DEMO_DEPOSITS,
  formatCurrency,
  isAdminPhone,
  JBL_PRODUCTS,
} from './data/platformData';
import type {
  ActiveProductPlan,
  AppTab,
  BankPayoutInfo,
  CloudPayConfig,
  DepositRecord,
  JblProduct,
  RedemptionCode,
  TeamStats,
  TransactionItem,
  UserAccount,
  WithdrawalRecord,
  WithdrawMode,
} from './types';
import { isSoundEnabled, playJblPowerChord, playTapSound, setSoundEnabled } from './utils/sound';

const ACCOUNTS_KEY = 'jbl_accounts_v1';
const SESSION_KEY = 'jbl_active_user_id_v1';
const DEPOSITS_KEY = 'jbl_deposits_v1';
const WITHDRAWALS_KEY = 'jbl_withdrawals_v1';
const WITHDRAW_MODE_KEY = 'jbl_withdraw_mode_v1';
const CLOUDPAY_KEY = 'jbl_cloudpay_v1';
const REDEEM_CODES_KEY = 'jbl_redeem_codes_v1';

const DAY_MS = 24 * 60 * 60 * 1000;
const SIGNUP_BONUS = 50;
const DAILY_CHECKIN_BONUS = 5;
const MIN_DEPOSIT = 250;
const MIN_WITHDRAW = 100;
const WITHDRAW_TAX_RATE = 0.05;
const REFERRAL_TIERS = [
  { level: 1, rate: 0.3, pctLabel: '30%' },
  { level: 2, rate: 0.03, pctLabel: '3%' },
  { level: 3, rate: 0.02, pctLabel: '2%' },
] as const;

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTimestamp(ms: number): string {
  const dateObj = new Date(ms);
  const datePart = dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = dateObj.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

function settleAccountDailyIncome(account: UserAccount, now: number): { updated: UserAccount; creditedAmount: number } {
  const plans = account.activePlans || [];
  if (plans.length === 0) {
    return { updated: account, creditedAmount: 0 };
  }

  let totalCredited = 0;
  const newTransactions: TransactionItem[] = [];

  const nextPlans: ActiveProductPlan[] = plans.map((plan) => {
    if (plan.status === 'Completed') return plan;

    const elapsedDays = Math.floor((now - plan.lastCreditedAt) / DAY_MS);
    const remainingDays = Math.max(0, plan.cycleDays - plan.daysCredited);
    const creditDays = Math.min(elapsedDays, remainingDays);

    if (creditDays <= 0) return plan;

    const payout = creditDays * plan.dailyIncome;
    totalCredited += payout;

    const nextDaysCredited = plan.daysCredited + creditDays;
    const nextStatus = nextDaysCredited >= plan.cycleDays ? 'Completed' : 'Active';

    newTransactions.push({
      id: `tx-inc-${plan.id}-${nextDaysCredited}-${now}`,
      title: `Daily Income — ${plan.productName} (${nextDaysCredited}/${plan.cycleDays}d)`,
      reference: `INC-${Math.floor(100000 + Math.random() * 900000)}`,
      date: formatTimestamp(now),
      amount: payout,
      type: 'credit',
      status: 'Completed',
    });

    return {
      ...plan,
      daysCredited: nextDaysCredited,
      lastCreditedAt: plan.lastCreditedAt + creditDays * DAY_MS,
      status: nextStatus,
    };
  });

  if (totalCredited === 0) {
    return { updated: account, creditedAmount: 0 };
  }

  return {
    creditedAmount: totalCredited,
    updated: {
      ...account,
      balance: account.balance + totalCredited,
      activePlans: nextPlans,
      transactions: [...newTransactions, ...account.transactions],
    },
  };
}

function loadInitialAccounts(): UserAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserAccount[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const now = Date.now();
        const settled = parsed.map((acc) => settleAccountDailyIncome(acc, now).updated);
        const hasAdmin = settled.some((acc) => isAdminPhone(acc.number));
        return hasAdmin ? settled : [ADMIN_ACCOUNT, ...settled];
      }
    }
  } catch {
    // ignore storage errors
  }
  return [ADMIN_ACCOUNT, DEMO_ACCOUNT];
}

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function generateReferralCode(): string {
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `JBL${suffix}`;
}

function readReferralParam(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('ref') || '').trim().toUpperCase();
  } catch {
    return '';
  }
}

export default function App() {
  const [accounts, setAccounts] = useState<UserAccount[]>(() => loadInitialAccounts());
  const [activeUserId, setActiveUserId] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [deposits, setDeposits] = useState<DepositRecord[]>(() =>
    loadJsonStorage<DepositRecord[]>(DEPOSITS_KEY, DEMO_DEPOSITS)
  );
  const [withdrawals, setWithdrawals] = useState<WithdrawalRecord[]>(() =>
    loadJsonStorage<WithdrawalRecord[]>(WITHDRAWALS_KEY, [])
  );
  const [withdrawMode, setWithdrawMode] = useState<WithdrawMode>(() =>
    loadJsonStorage<WithdrawMode>(WITHDRAW_MODE_KEY, 'auto')
  );
  const [cloudPay, setCloudPay] = useState<CloudPayConfig>(() =>
    loadJsonStorage<CloudPayConfig>(CLOUDPAY_KEY, {
      enabled: false,
      merchantId: '',
      apiEndpoint: '',
    })
  );
  const [redemptionCodes, setRedemptionCodes] = useState<RedemptionCode[]>(() =>
    loadJsonStorage<RedemptionCode[]>(REDEEM_CODES_KEY, [])
  );

  const [initialRefCode] = useState<string>(() => readReferralParam());
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [pendingWalletModal, setPendingWalletModal] = useState<'deposit' | 'withdraw' | null>(null);
  const [pendingProfileModal, setPendingProfileModal] = useState<'team' | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());

  useEffect(() => {
    try {
      window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {
      // ignore storage errors
    }
  }, [accounts]);

  useEffect(() => {
    try {
      if (activeUserId) {
        window.localStorage.setItem(SESSION_KEY, activeUserId);
      } else {
        window.localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [activeUserId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DEPOSITS_KEY, JSON.stringify(deposits));
      window.localStorage.setItem(WITHDRAWALS_KEY, JSON.stringify(withdrawals));
      window.localStorage.setItem(WITHDRAW_MODE_KEY, JSON.stringify(withdrawMode));
      window.localStorage.setItem(CLOUDPAY_KEY, JSON.stringify(cloudPay));
      window.localStorage.setItem(REDEEM_CODES_KEY, JSON.stringify(redemptionCodes));
    } catch {
      // ignore storage errors
    }
  }, [deposits, withdrawals, withdrawMode, cloudPay, redemptionCodes]);

  useEffect(() => {
    const runSettlement = () => {
      const now = Date.now();
      setAccounts((prev) => {
        let anyChanged = false;
        const next = prev.map((acc) => {
          const { updated, creditedAmount } = settleAccountDailyIncome(acc, now);
          if (creditedAmount > 0) anyChanged = true;
          return updated;
        });
        return anyChanged ? next : prev;
      });
    };

    const interval = window.setInterval(runSettlement, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const currentUserRaw = accounts.find((acc) => acc.id === activeUserId) || null;
  const currentUser = currentUserRaw && !currentUserRaw.isBanned ? currentUserRaw : null;
  const isAdmin = currentUser ? isAdminPhone(currentUser.number) : false;

  const todayKey = getTodayDateKey();
  const todayCheckedIn = currentUser ? currentUser.lastCheckInDate === todayKey : false;

  const teamStats: TeamStats = useMemo(() => {
    if (!currentUser) {
      return { level1Count: 0, level2Count: 0, level3Count: 0, totalCommission: 0 };
    }
    const l1Users = accounts.filter((a) => a.referredBy === currentUser.referralCode);
    const l1Codes = new Set(l1Users.map((u) => u.referralCode));
    const l2Users = accounts.filter((a) => a.referredBy && l1Codes.has(a.referredBy));
    const l2Codes = new Set(l2Users.map((u) => u.referralCode));
    const l3Users = accounts.filter((a) => a.referredBy && l2Codes.has(a.referredBy));

    const totalCommission = currentUser.transactions
      .filter((tx) => tx.type === 'credit' && tx.title.startsWith('Referral Cashback'))
      .reduce((sum, tx) => sum + tx.amount, 0);

    return {
      level1Count: l1Users.length,
      level2Count: l2Users.length,
      level3Count: l3Users.length,
      totalCommission,
    };
  }, [accounts, currentUser]);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) {
      playTapSound();
    }
  };

  const handleRegister = ({
    number,
    password,
    referralCode,
  }: {
    number: string;
    password: string;
    referralCode: string;
  }) => {
    const exists = accounts.some((acc) => acc.number === number);
    if (exists) {
      return { ok: false, error: 'This mobile number is already registered. Please sign in.' };
    }

    const now = Date.now();
    const nowLabel = new Date(now).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    const newUser: UserAccount = {
      id: `JBL-${Math.floor(100000 + Math.random() * 900000)}`,
      number,
      password,
      referralCode: generateReferralCode(),
      referredBy: referralCode || undefined,
      balance: SIGNUP_BONUS,
      createdAt: nowLabel,
      activePlans: [],
      transactions: [
        {
          id: `tx-signup-${now}`,
          title: 'Sign-up Bonus',
          reference: `BON-${Math.floor(100000 + Math.random() * 900000)}`,
          date: formatTimestamp(now),
          amount: SIGNUP_BONUS,
          type: 'credit',
          status: 'Completed',
        },
      ],
    };

    setAccounts((prev) => [newUser, ...prev]);
    setActiveUserId(newUser.id);
    setActiveTab('home');
    return { ok: true };
  };

  const handleLogin = ({ number, password }: { number: string; password: string }) => {
    const matched = accounts.find((acc) => acc.number === number && acc.password === password);
    if (!matched) {
      return { ok: false, error: 'Incorrect mobile number or password.' };
    }
    if (matched.isBanned) {
      return { ok: false, error: 'This account has been banned by the administrator.' };
    }
    const { updated } = settleAccountDailyIncome(matched, Date.now());
    setAccounts((prev) => prev.map((acc) => (acc.id === updated.id ? updated : acc)));
    setActiveUserId(matched.id);
    setActiveTab('home');
    return { ok: true, user: updated };
  };

  const handleLogout = () => {
    setActiveUserId(null);
    setActiveTab('home');
  };

  const handleDailyCheckIn = (): { ok: boolean; error?: string } => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };
    const currentDay = getTodayDateKey();
    if (currentUser.lastCheckInDate === currentDay) {
      return { ok: false, error: 'You already claimed your ₱5 daily check-in today.' };
    }

    const now = Date.now();
    const tx: TransactionItem = {
      id: `tx-chk-${now}`,
      title: 'Daily Check-in Bonus',
      reference: `CHK-${Math.floor(100000 + Math.random() * 900000)}`,
      date: formatTimestamp(now),
      amount: DAILY_CHECKIN_BONUS,
      type: 'credit',
      status: 'Completed',
    };

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === currentUser.id
          ? {
              ...acc,
              balance: acc.balance + DAILY_CHECKIN_BONUS,
              lastCheckInDate: currentDay,
              transactions: [tx, ...acc.transactions],
            }
          : acc
      )
    );
    return { ok: true };
  };

  const handleBuyProduct = (product: JblProduct): { ok: boolean; error?: string } => {
    if (!currentUser) {
      return { ok: false, error: 'Please sign in first.' };
    }
    if (currentUser.balance < product.amount) {
      const shortage = product.amount - currentUser.balance;
      return {
        ok: false,
        error: `Insufficient balance. You need ${formatCurrency(shortage)} more to buy ${product.name}.`,
      };
    }

    const now = Date.now();
    const newPlan: ActiveProductPlan = {
      id: `plan-${now}-${Math.floor(Math.random() * 1000)}`,
      productId: product.id,
      productName: product.name,
      amount: product.amount,
      dailyIncome: product.dailyIncome,
      cycleDays: product.cycleDays,
      totalIncome: product.totalIncome,
      daysCredited: 0,
      purchasedAt: now,
      lastCreditedAt: now,
      status: 'Active',
    };

    const buyerTx: TransactionItem = {
      id: `tx-${now}`,
      title: `Bought ${product.name} (${product.cycleDays}d)`,
      reference: `JBL-${Math.floor(100000 + Math.random() * 900000)}`,
      date: formatTimestamp(now),
      amount: product.amount,
      type: 'debit',
      status: 'Completed',
    };

    const commissionByAccountId = new Map<string, { amount: number; tx: TransactionItem }>();
    let cursorCode = currentUser.referredBy;
    const visitedIds = new Set<string>([currentUser.id]);

    for (const tier of REFERRAL_TIERS) {
      if (!cursorCode) break;
      const upline = accounts.find((acc) => acc.referralCode === cursorCode && !visitedIds.has(acc.id));
      if (!upline) break;

      visitedIds.add(upline.id);
      const commissionAmount = Math.round(product.amount * tier.rate * 100) / 100;
      if (commissionAmount > 0) {
        commissionByAccountId.set(upline.id, {
          amount: commissionAmount,
          tx: {
            id: `tx-ref-l${tier.level}-${now}-${upline.id}`,
            title: `Referral Cashback (L${tier.level} ${tier.pctLabel}) — ${currentUser.number}`,
            reference: `REF-${Math.floor(100000 + Math.random() * 900000)}`,
            date: formatTimestamp(now),
            amount: commissionAmount,
            type: 'credit',
            status: 'Completed',
          },
        });
      }
      cursorCode = upline.referredBy;
    }

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id === currentUser.id) {
          return {
            ...acc,
            balance: acc.balance - product.amount,
            activePlans: [newPlan, ...(acc.activePlans || [])],
            transactions: [buyerTx, ...acc.transactions],
          };
        }
        const commission = commissionByAccountId.get(acc.id);
        if (commission) {
          return {
            ...acc,
            balance: acc.balance + commission.amount,
            transactions: [commission.tx, ...acc.transactions],
          };
        }
        return acc;
      })
    );

    return { ok: true };
  };

  const handleSimulateOneDayPayout = (planId: string) => {
    if (!currentUser) return;
    const now = Date.now();

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id !== currentUser.id) return acc;
        const plans = acc.activePlans || [];
        const target = plans.find((p) => p.id === planId);
        if (!target || target.status === 'Completed') return acc;

        const nextDaysCredited = target.daysCredited + 1;
        const nextStatus: 'Active' | 'Completed' =
          nextDaysCredited >= target.cycleDays ? 'Completed' : 'Active';

        const updatedPlans: ActiveProductPlan[] = plans.map((p) =>
          p.id === planId
            ? {
                ...p,
                daysCredited: nextDaysCredited,
                lastCreditedAt: now,
                status: nextStatus,
              }
            : p
        );

        const incomeTx: TransactionItem = {
          id: `tx-inc-${planId}-${nextDaysCredited}-${now}`,
          title: `Daily Income — ${target.productName} (${nextDaysCredited}/${target.cycleDays}d)`,
          reference: `INC-${Math.floor(100000 + Math.random() * 900000)}`,
          date: formatTimestamp(now),
          amount: target.dailyIncome,
          type: 'credit',
          status: 'Completed',
        };

        return {
          ...acc,
          balance: acc.balance + target.dailyIncome,
          activePlans: updatedPlans,
          transactions: [incomeTx, ...acc.transactions],
        };
      })
    );

    playJblPowerChord();
  };

  const handleDeposit = (amount: number, method: string): { ok: boolean; error?: string } => {
    if (!currentUser) {
      return { ok: false, error: 'Please sign in first.' };
    }
    if (!Number.isFinite(amount) || amount < MIN_DEPOSIT) {
      return { ok: false, error: `Minimum deposit is ${formatCurrency(MIN_DEPOSIT)} (24/7).` };
    }

    const now = Date.now();
    const ref = `DEP-${Math.floor(100000 + Math.random() * 900000)}`;
    const dateStr = formatTimestamp(now);
    const tx: TransactionItem = {
      id: `tx-dep-${now}`,
      title: `Wallet Deposit (${method})`,
      reference: ref,
      date: dateStr,
      amount,
      type: 'credit',
      status: 'Verified',
    };

    const depRecord: DepositRecord = {
      id: `dep-${now}`,
      userId: currentUser.id,
      userNumber: currentUser.number,
      amount,
      method,
      date: dateStr,
      reference: ref,
      source: 'user',
    };

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === currentUser.id
          ? {
              ...acc,
              balance: acc.balance + amount,
              transactions: [tx, ...acc.transactions],
            }
          : acc
      )
    );
    setDeposits((prev) => [depRecord, ...prev]);
    return { ok: true };
  };

  const handleWithdraw = (amount: number, method: string): { ok: boolean; error?: string } => {
    if (!currentUser) {
      return { ok: false, error: 'Please sign in first.' };
    }
    if (!Number.isFinite(amount) || amount < MIN_WITHDRAW) {
      return { ok: false, error: `Minimum withdrawal is ${formatCurrency(MIN_WITHDRAW)}.` };
    }
    if (currentUser.balance < amount) {
      return {
        ok: false,
        error: `Insufficient balance. Available balance is ${formatCurrency(currentUser.balance)}.`,
      };
    }

    const tax = Math.round(amount * WITHDRAW_TAX_RATE * 100) / 100;
    const netAmount = Math.round((amount - tax) * 100) / 100;
    const now = Date.now();
    const ref = `WDR-${Math.floor(100000 + Math.random() * 900000)}`;
    const dateStr = formatTimestamp(now);
    const txId = `tx-wd-${now}`;
    const isAuto = withdrawMode === 'auto';

    const tx: TransactionItem = {
      id: txId,
      title: `Wallet Withdraw (${method}) · Net ${formatCurrency(netAmount)} (5% tax)`,
      reference: ref,
      date: dateStr,
      amount,
      type: 'debit',
      status: isAuto ? 'Completed' : 'Pending',
    };

    const wRecord: WithdrawalRecord = {
      id: `wdr-${now}`,
      userId: currentUser.id,
      userNumber: currentUser.number,
      amount,
      tax,
      netAmount,
      method,
      mode: withdrawMode,
      status: isAuto ? 'Completed' : 'Pending',
      date: dateStr,
      reference: ref,
      txId,
    };

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === currentUser.id
          ? {
              ...acc,
              balance: acc.balance - amount,
              transactions: [tx, ...acc.transactions],
            }
          : acc
      )
    );
    setWithdrawals((prev) => [wRecord, ...prev]);
    return { ok: true };
  };

  const handleSaveBankInfo = (bankInfo: BankPayoutInfo) => {
    if (!currentUser) return;
    setAccounts((prev) =>
      prev.map((acc) => (acc.id === currentUser.id ? { ...acc, bankInfo } : acc))
    );
  };

  const handleRedeemCode = (rawCode: string): { ok: boolean; amount?: number; error?: string } => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };
    const codeStr = rawCode.trim().toUpperCase();
    const target = redemptionCodes.find((rc) => rc.code === codeStr);
    if (!target) {
      return { ok: false, error: 'Redemption code not found.' };
    }
    if (!target.active) {
      return { ok: false, error: 'This redemption code is currently disabled.' };
    }
    if (target.usedByUserIds.includes(currentUser.id)) {
      return { ok: false, error: 'You already redeemed this code.' };
    }
    if (target.usedByUserIds.length >= target.maxUses) {
      return { ok: false, error: 'This redemption code has reached its max uses.' };
    }

    const now = Date.now();
    const tx: TransactionItem = {
      id: `tx-red-${now}`,
      title: `Redeemed Code (${target.code})`,
      reference: `RDM-${Math.floor(100000 + Math.random() * 900000)}`,
      date: formatTimestamp(now),
      amount: target.amount,
      type: 'credit',
      status: 'Completed',
    };

    setRedemptionCodes((prev) =>
      prev.map((rc) =>
        rc.id === target.id
          ? { ...rc, usedByUserIds: [...rc.usedByUserIds, currentUser.id] }
          : rc
      )
    );
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === currentUser.id
          ? {
              ...acc,
              balance: acc.balance + target.amount,
              transactions: [tx, ...acc.transactions],
            }
          : acc
      )
    );
    return { ok: true, amount: target.amount };
  };

  // Admin Handlers
  const handleAdminAddFunds = (userId: string, amount: number, note: string) => {
    const target = accounts.find((a) => a.id === userId);
    if (!target) return { ok: false, error: 'User not found.' };
    if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: 'Invalid amount.' };

    const now = Date.now();
    const ref = `ADM-${Math.floor(100000 + Math.random() * 900000)}`;
    const dateStr = formatTimestamp(now);
    const tx: TransactionItem = {
      id: `tx-adm-${now}`,
      title: note.trim() ? `Admin Credit — ${note.trim()}` : 'Admin Fund Credit',
      reference: ref,
      date: dateStr,
      amount,
      type: 'credit',
      status: 'Verified',
    };

    const depRecord: DepositRecord = {
      id: `dep-adm-${now}`,
      userId: target.id,
      userNumber: target.number,
      amount,
      method: note.trim() || 'Admin Credit',
      date: dateStr,
      reference: ref,
      source: 'admin',
    };

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === userId
          ? { ...acc, balance: acc.balance + amount, transactions: [tx, ...acc.transactions] }
          : acc
      )
    );
    setDeposits((prev) => [depRecord, ...prev]);
    return { ok: true };
  };

  const handleAdminGrantPlan = (userId: string, productId: string) => {
    const target = accounts.find((a) => a.id === userId);
    const product = JBL_PRODUCTS.find((p) => p.id === productId);
    if (!target || !product) return { ok: false, error: 'User or product not found.' };

    const now = Date.now();
    const newPlan: ActiveProductPlan = {
      id: `plan-adm-${now}-${Math.floor(Math.random() * 1000)}`,
      productId: product.id,
      productName: product.name,
      amount: product.amount,
      dailyIncome: product.dailyIncome,
      cycleDays: product.cycleDays,
      totalIncome: product.totalIncome,
      daysCredited: 0,
      purchasedAt: now,
      lastCreditedAt: now,
      status: 'Active',
    };

    const tx: TransactionItem = {
      id: `tx-gplan-${now}`,
      title: `Granted Plan — ${product.name} (${product.cycleDays}d)`,
      reference: `PLN-${Math.floor(100000 + Math.random() * 900000)}`,
      date: formatTimestamp(now),
      amount: 0,
      type: 'credit',
      status: 'Verified',
    };

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === userId
          ? {
              ...acc,
              activePlans: [newPlan, ...(acc.activePlans || [])],
              transactions: [tx, ...acc.transactions],
            }
          : acc
      )
    );
    return { ok: true };
  };

  const handleAdminToggleBan = (userId: string) => {
    setAccounts((prev) =>
      prev.map((acc) => (acc.id === userId ? { ...acc, isBanned: !acc.isBanned } : acc))
    );
  };

  const handleAdminChangePassword = (userId: string, newPassword: string) => {
    if (newPassword.trim().length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    setAccounts((prev) =>
      prev.map((acc) => (acc.id === userId ? { ...acc, password: newPassword.trim() } : acc))
    );
    return { ok: true };
  };

  const handleAdminApproveWithdrawal = (withdrawalId: string) => {
    const target = withdrawals.find((w) => w.id === withdrawalId);
    if (!target || target.status !== 'Pending') return;

    setWithdrawals((prev) =>
      prev.map((w) => (w.id === withdrawalId ? { ...w, status: 'Completed' } : w))
    );
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === target.userId
          ? {
              ...acc,
              transactions: acc.transactions.map((tx) =>
                tx.id === target.txId ? { ...tx, status: 'Completed' } : tx
              ),
            }
          : acc
      )
    );
  };

  const handleAdminRejectWithdrawal = (withdrawalId: string) => {
    const target = withdrawals.find((w) => w.id === withdrawalId);
    if (!target || target.status !== 'Pending') return;

    const now = Date.now();
    const refundTx: TransactionItem = {
      id: `tx-refnd-${now}`,
      title: `Withdrawal Refunded (${target.reference})`,
      reference: `RFD-${Math.floor(100000 + Math.random() * 900000)}`,
      date: formatTimestamp(now),
      amount: target.amount,
      type: 'credit',
      status: 'Completed',
    };

    setWithdrawals((prev) =>
      prev.map((w) => (w.id === withdrawalId ? { ...w, status: 'Rejected' } : w))
    );
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === target.userId
          ? {
              ...acc,
              balance: acc.balance + target.amount,
              transactions: [
                refundTx,
                ...acc.transactions.map((tx) =>
                  tx.id === target.txId ? { ...tx, status: 'Rejected' as const } : tx
                ),
              ],
            }
          : acc
      )
    );
  };

  const handleCreateRedemptionCode = ({
    code,
    amount,
    maxUses,
  }: {
    code: string;
    amount: number;
    maxUses: number;
  }) => {
    if (!code) return { ok: false, error: 'Enter a valid code.' };
    if (redemptionCodes.some((rc) => rc.code === code)) {
      return { ok: false, error: 'That code already exists.' };
    }
    if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: 'Invalid reward amount.' };
    if (!Number.isFinite(maxUses) || maxUses < 1) return { ok: false, error: 'Max uses must be >= 1.' };

    const newCode: RedemptionCode = {
      id: `rc-${Date.now()}`,
      code,
      amount,
      maxUses,
      usedByUserIds: [],
      active: true,
      createdAt: formatTimestamp(Date.now()),
    };
    setRedemptionCodes((prev) => [newCode, ...prev]);
    return { ok: true };
  };

  const handleToggleRedemptionCode = (codeId: string) => {
    setRedemptionCodes((prev) =>
      prev.map((rc) => (rc.id === codeId ? { ...rc, active: !rc.active } : rc))
    );
  };

  if (!currentUser) {
    return (
      <AuthScreen
        soundEnabled={soundOn}
        initialReferralCode={initialRefCode}
        onToggleSound={handleToggleSound}
        onRegister={handleRegister}
        onLogin={handleLogin}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F5F5F7] flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-white/10 bg-[#0B0B0D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              playTapSound();
              setActiveTab('home');
            }}
            className="inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer"
          >
            <JblLogo size="md" />
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#A1A1AA]">
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'products', label: 'Products' },
                { id: 'profile', label: 'Profile' },
                ...(isAdmin ? [{ id: 'admin' as AppTab, label: 'Admin' }] : []),
              ] as const
            ).map((navItem) => (
              <button
                key={navItem.id}
                type="button"
                onClick={() => {
                  playTapSound();
                  setActiveTab(navItem.id);
                }}
                className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === navItem.id
                    ? 'text-white underline decoration-[#FF4D00] decoration-2 underline-offset-8'
                    : ''
                }`}
              >
                {navItem.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-white/10 bg-[#16161A] hover:border-white/20 text-xs font-medium text-[#F5F5F7] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D00]"
            >
              {soundOn ? <Volume2 className="w-4 h-4 text-[#FF4D00]" /> : <VolumeX className="w-4 h-4 text-[#A1A1AA]" />}
              <span>{soundOn ? 'Sound On' : 'Muted'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area with bottom clearance for fixed BottomNav */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-28">
        {activeTab === 'home' && (
          <DashboardHome
            user={currentUser}
            todayCheckedIn={todayCheckedIn}
            initialModal={pendingWalletModal}
            onClearInitialModal={() => setPendingWalletModal(null)}
            onGoToProducts={() => {
              playTapSound();
              setActiveTab('products');
            }}
            onOpenTeam={() => {
              setPendingProfileModal('team');
              setActiveTab('profile');
            }}
            onDailyCheckIn={handleDailyCheckIn}
            onSimulateNextDay={handleSimulateOneDayPayout}
            onDeposit={handleDeposit}
            onWithdraw={handleWithdraw}
          />
        )}
        {activeTab === 'products' && (
          <ProductsView
            userBalance={currentUser.balance}
            onBuyProduct={handleBuyProduct}
            onOpenDeposit={() => {
              setPendingWalletModal('deposit');
              setActiveTab('home');
            }}
          />
        )}
        {activeTab === 'profile' && (
          <ProfileView
            user={currentUser}
            teamStats={teamStats}
            soundEnabled={soundOn}
            isAdmin={isAdmin}
            initialModal={pendingProfileModal}
            onClearInitialModal={() => setPendingProfileModal(null)}
            onToggleSound={handleToggleSound}
            onOpenDeposit={() => {
              setPendingWalletModal('deposit');
              setActiveTab('home');
            }}
            onOpenWithdraw={() => {
              setPendingWalletModal('withdraw');
              setActiveTab('home');
            }}
            onOpenAdmin={() => setActiveTab('admin')}
            onRedeemCode={handleRedeemCode}
            onNavigateHome={() => setActiveTab('home')}
            onSaveBankInfo={handleSaveBankInfo}
            onLogout={handleLogout}
          />
        )}
        {activeTab === 'admin' && isAdmin && (
          <AdminPanelView
            users={accounts}
            deposits={deposits}
            withdrawals={withdrawals}
            withdrawMode={withdrawMode}
            cloudPay={cloudPay}
            redemptionCodes={redemptionCodes}
            onAddFunds={handleAdminAddFunds}
            onGrantPlan={handleAdminGrantPlan}
            onToggleBanUser={handleAdminToggleBan}
            onChangeUserPassword={handleAdminChangePassword}
            onChangeWithdrawMode={setWithdrawMode}
            onSaveCloudPay={setCloudPay}
            onApproveWithdrawal={handleAdminApproveWithdrawal}
            onRejectWithdrawal={handleAdminRejectWithdrawal}
            onCreateRedemptionCode={handleCreateRedemptionCode}
            onToggleRedemptionCode={handleToggleRedemptionCode}
          />
        )}
      </main>

      {/* Fixed Bottom Icon Bar */}
      <BottomNav activeTab={activeTab} isAdmin={isAdmin} onChangeTab={setActiveTab} />
    </div>
  );
}
