export type AuthMode = 'register' | 'login';

export type AppTab = 'home' | 'products' | 'profile' | 'admin';

export type TransactionType = 'credit' | 'debit';

export type WithdrawMode = 'auto' | 'manual';

export interface TransactionItem {
  id: string;
  title: string;
  reference: string;
  date: string;
  amount: number;
  type: TransactionType;
  status: 'Completed' | 'Processing' | 'Verified' | 'Pending' | 'Rejected';
}

export interface ActiveProductPlan {
  id: string;
  productId: string;
  productName: string;
  amount: number;
  dailyIncome: number;
  cycleDays: number;
  totalIncome: number;
  daysCredited: number;
  purchasedAt: number;
  lastCreditedAt: number;
  status: 'Active' | 'Completed';
}

export interface BankPayoutInfo {
  channel: 'GCash' | 'Maya' | 'Bank';
  accountName: string;
  accountNumber: string;
}

export interface TeamStats {
  level1Count: number;
  level2Count: number;
  level3Count: number;
  totalCommission: number;
}

export interface UserAccount {
  id: string;
  number: string;
  password: string;
  referralCode: string;
  referredBy?: string;
  balance: number;
  createdAt: string;
  lastCheckInDate?: string;
  isBanned?: boolean;
  transactions: TransactionItem[];
  activePlans?: ActiveProductPlan[];
  bankInfo?: BankPayoutInfo;
}

export interface DepositRecord {
  id: string;
  userId: string;
  userNumber: string;
  amount: number;
  method: string;
  date: string;
  reference: string;
  source: 'user' | 'admin';
}

export interface WithdrawalRecord {
  id: string;
  userId: string;
  userNumber: string;
  amount: number;
  tax: number;
  netAmount: number;
  method: string;
  mode: WithdrawMode;
  status: 'Pending' | 'Completed' | 'Rejected';
  date: string;
  reference: string;
  txId: string;
}

export interface CloudPayConfig {
  enabled: boolean;
  merchantId: string;
  apiEndpoint: string;
}

export interface RedemptionCode {
  id: string;
  code: string;
  amount: number;
  maxUses: number;
  usedByUserIds: string[];
  active: boolean;
  createdAt: string;
}

export type ProductCategory = 'Speakers' | 'Headphones' | 'PartyBox' | 'Earbuds';

export interface JblProduct {
  id: string;
  name: string;
  category: ProductCategory;
  amount: number;
  cycleDays: number;
  dailyIncome: number;
  totalIncome: number;
  powerOutput: string;
  image: string;
  summary: string;
}
