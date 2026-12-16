import type { DepositRecord, JblProduct, TransactionItem, UserAccount } from '../types';

export const HERO_SPEAKER_IMAGE = '/src/assets/images/jbl_hero_speaker_1797422187174.jpg';

export const ADMIN_PHONE_CORE = '9559816744';

export function isAdminPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.endsWith(ADMIN_PHONE_CORE);
}

export const JBL_PRODUCTS: JblProduct[] = [
  {
    id: 'jbl-go-4',
    name: 'JBL Go 4',
    category: 'Speakers',
    amount: 250,
    cycleDays: 100,
    dailyIncome: 50,
    totalIncome: 5000,
    powerOutput: '4.2W RMS',
    image: '/src/assets/images/jbl_product_go4_1797422655979.jpg',
    summary: 'Ultra-portable pocket speaker with signature JBL Pro Sound and rugged woven carry loop.',
  },
  {
    id: 'jbl-clip-5',
    name: 'JBL Clip 5',
    category: 'Speakers',
    amount: 600,
    cycleDays: 100,
    dailyIncome: 130,
    totalIncome: 13000,
    powerOutput: '7W RMS',
    image: '/src/assets/images/jbl_hero_speaker_1797422187174.jpg',
    summary: 'Compact studio-tuned Bluetooth speaker with exposed orange passive bass radiator.',
  },
  {
    id: 'jbl-flip-6',
    name: 'JBL Flip 6',
    category: 'Speakers',
    amount: 1300,
    cycleDays: 100,
    dailyIncome: 290,
    totalIncome: 29000,
    powerOutput: '30W RMS',
    image: '/src/assets/images/jbl_product_flip6_1797422656214.jpg',
    summary: '2-way speaker system engineered for loud, crystal-clear acoustic output anywhere.',
  },
  {
    id: 'jbl-live-beam-3',
    name: 'JBL Live Beam 3',
    category: 'Earbuds',
    amount: 2500,
    cycleDays: 100,
    dailyIncome: 630,
    totalIncome: 63000,
    powerOutput: '10mm Dynamic',
    image: '/src/assets/images/jbl_product_earbuds_1797422190351.jpg',
    summary: 'Hi-Res true wireless earbuds delivering deep JBL bass in a brushed metallic case.',
  },
  {
    id: 'jbl-charge-pro-5',
    name: 'JBL Charge Pro 5',
    category: 'Speakers',
    amount: 5000,
    cycleDays: 100,
    dailyIncome: 1350,
    totalIncome: 135000,
    powerOutput: '40W RMS',
    image: '/src/assets/images/jbl_product_charge_1797422188908.jpg',
    summary: 'IP67 waterproof portable speaker with dual bass radiators and built-in powerbank.',
  },
  {
    id: 'jbl-tour-one-m2',
    name: 'JBL Tour One M2',
    category: 'Headphones',
    amount: 8000,
    cycleDays: 100,
    dailyIncome: 2250,
    totalIncome: 225000,
    powerOutput: '40mm Dynamic',
    image: '/src/assets/images/jbl_product_headphones_1797422189206.jpg',
    summary: 'Adaptive noise-canceling over-ear headphones with studio-tuned spatial clarity.',
  },
  {
    id: 'jbl-boombox-3',
    name: 'JBL Boombox 3',
    category: 'Speakers',
    amount: 15000,
    cycleDays: 100,
    dailyIncome: 4750,
    totalIncome: 475000,
    powerOutput: '180W RMS',
    image: '/src/assets/images/jbl_product_boombox_1797422657289.jpg',
    summary: 'Heavy-duty portable boombox featuring a rigid metal handle and massive subwoofer punch.',
  },
  {
    id: 'jbl-partybox-ultimate',
    name: 'JBL PartyBox Ultimate',
    category: 'PartyBox',
    amount: 28000,
    cycleDays: 100,
    dailyIncome: 9500,
    totalIncome: 950000,
    powerOutput: '240W RMS',
    image: '/src/assets/images/jbl_product_partybox_1797422189769.jpg',
    summary: 'Flagship arena tower speaker with glowing orange woofer ring and pro-grade acoustics.',
  },
];

export const DEMO_TRANSACTIONS: TransactionItem[] = [
  {
    id: 'tx-1001',
    title: 'Acoustic Member Bonus',
    reference: 'JBL-884120',
    date: 'Dec 16, 2026 · 09:40 AM',
    amount: 500,
    type: 'credit',
    status: 'Completed',
  },
  {
    id: 'tx-1002',
    title: 'Wallet Deposit (GCash)',
    reference: 'DEP-883904',
    date: 'Dec 15, 2026 · 04:15 PM',
    amount: 12500,
    type: 'credit',
    status: 'Verified',
  },
  {
    id: 'tx-1003',
    title: 'JBL Live Beam 3 Reservation',
    reference: 'JBL-883412',
    date: 'Dec 14, 2026 · 11:20 AM',
    amount: 550,
    type: 'debit',
    status: 'Completed',
  },
];

export const DEMO_ACCOUNT: UserAccount = {
  id: 'JBL-2026-001',
  number: '09171234567',
  password: 'jbl1234',
  referralCode: 'JBLSOUND88',
  balance: 12450,
  createdAt: 'Dec 14, 2026',
  transactions: DEMO_TRANSACTIONS,
  activePlans: [],
};

export const ADMIN_ACCOUNT: UserAccount = {
  id: '1373',
  number: '09559816744',
  password: 'admin1234',
  referralCode: '4470050',
  balance: 50000,
  createdAt: 'Dec 2026',
  transactions: [
    {
      id: 'tx-admin-init',
      title: 'Admin Reserve Wallet',
      reference: 'ADM-137300',
      date: 'Dec 16, 2026 · 08:00 AM',
      amount: 50000,
      type: 'credit',
      status: 'Verified',
    },
  ],
  activePlans: [],
};

export const DEMO_DEPOSITS: DepositRecord[] = [
  {
    id: 'dep-seed-1',
    userId: 'JBL-2026-001',
    userNumber: '09171234567',
    amount: 12500,
    method: 'GCash',
    date: 'Dec 15, 2026 · 04:15 PM',
    reference: 'DEP-883904',
    source: 'user',
  },
];

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}
