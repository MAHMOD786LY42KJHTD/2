export interface WalletNames {
  wahda: { name: string; desc: string; icon: string };
  naqdw: { name: string; desc: string; icon: string };
  emergency: { name: string; desc: string; icon: string };
  shamal: { name: string; desc: string; icon: string };
}

export interface Expense {
  id: string;
  amount: number;
  cat: string;
  desc: string;
  wallet: keyof WalletNames;
  date: string;
}

export interface MonthHistory {
  monthName: string;
  salary: number;
  totalExpenses: number;
  remaining: number;
  expCount: number;
  date: string;
  categoryBreakdown: Record<string, number>;
  walletBreakdown: Record<string, number>;
  budgetLimit?: number;
}

export interface Transfer {
  id: string;
  from: keyof WalletNames;
  to: keyof WalletNames;
  amount: number;
  note: string;
  date: string;
}

export interface PaymentRequest {
  id: string;
  plan: 'monthly' | 'quarterly' | 'yearly';
  amountUSD: number;
  amountLYD: number;
  method: 'onepay' | 'lypay';
  accountNumber: string;
  reference: string;
  receiptImage?: string;
  status: 'pending' | 'approved' | 'rejected';
  date: string;
  earlyBirdDiscount: boolean;
}

export interface AppData {
  salary: number;
  bonus: number;
  budgetLimit: number;
  wallets: Record<keyof WalletNames, number>;
  limits: Record<keyof WalletNames, number>;
  expenses: Expense[];
  transfers: Transfer[];
  monthHistory: MonthHistory[];
  currentMonth: string;
  savingsGoal: number;
  walletNames: WalletNames;
  currency: string;
  currencySymbol: string;
  isFirstTime: boolean;
  notificationsEnabled: boolean;
  notifTypes: {
    daily: boolean;
    savings: boolean;
    tips: boolean;
    budget: boolean;
  };
  pin: string;
  pinEnabled: boolean;
  subscriptionStatus: 'trial' | 'pending' | 'active' | 'rejected' | 'expired';
  trialStartDate: string;
  registrationDate: string;
  paymentRequests: PaymentRequest[];
  theme: string;
  userId: string;
}

export type PageName = 'home' | 'expenses' | 'analysis' | 'savings' | 'settings';
