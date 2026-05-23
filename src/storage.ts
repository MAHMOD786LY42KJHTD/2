import { AppData } from './types';
import { DEFAULT_WALLET_NAMES } from './constants';

const KEY = 'mybudget_data_v2';
const USER_ID_KEY = 'mybudget_user_id';

// Generate a fixed user ID (USER-XXXX format) once and store permanently
export function generateUserId(): string {
  const existing = localStorage.getItem(USER_ID_KEY);
  if (existing) return existing;

  const hex = () => Math.floor(Math.random() * 16).toString(16).toUpperCase();
  const id = `USER-${hex()}${hex()}${hex()}${hex()}${hex()}${hex()}${hex()}${hex()}`;
  localStorage.setItem(USER_ID_KEY, id);
  return id;
}

export function getExistingUserId(): string {
  return localStorage.getItem(USER_ID_KEY) || '';
}

export const defaultData: AppData = {
  salary: 0,
  bonus: 0,
  budgetLimit: 0,
  wallets: { wahda: 0, naqdw: 0, emergency: 0, shamal: 0 },
  limits: { wahda: 0, naqdw: 0, emergency: 0, shamal: 0 },
  expenses: [],
  transfers: [],
  monthHistory: [],
  currentMonth: '',
  savingsGoal: 6000,
  walletNames: { ...DEFAULT_WALLET_NAMES },
  currency: 'LYD',
  currencySymbol: 'د.ل',
  isFirstTime: true,
  notificationsEnabled: true,
  notifTypes: { daily: true, savings: true, tips: true, budget: true },
  pin: '',
  pinEnabled: false,
  subscriptionStatus: 'trial',
  trialStartDate: '',
  registrationDate: '',
  paymentRequests: [],
  theme: 'dark',
  userId: '',
};

export function loadData(): AppData {
  try {
    // Ensure fixed user ID exists
    const userId = generateUserId();

    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...defaultData, userId };
    const parsed = JSON.parse(raw);
    return {
      ...defaultData,
      ...parsed,
      wallets: { ...defaultData.wallets, ...parsed.wallets },
      limits: { ...defaultData.limits, ...parsed.limits },
      walletNames: { ...defaultData.walletNames, ...parsed.walletNames },
      notifTypes: { ...defaultData.notifTypes, ...parsed.notifTypes },
      paymentRequests: parsed.paymentRequests || [],
      // Always use the permanent localStorage user ID
      userId: userId || parsed.userId || '',
    };
  } catch {
    const userId = generateUserId();
    return { ...defaultData, userId };
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    // Also persist the fixed user ID separately for redundancy
    if (data.userId) {
      localStorage.setItem(USER_ID_KEY, data.userId);
    }
  } catch (e) {
    console.error('Save failed', e);
  }
}

// Reset financial data only - preserve subscription, userId, and settings
export function resetFinancialData(data: AppData): AppData {
  return {
    ...data,
    salary: 0,
    bonus: 0,
    budgetLimit: 0,
    wallets: { wahda: 0, naqdw: 0, emergency: 0, shamal: 0 },
    limits: { wahda: 0, naqdw: 0, emergency: 0, shamal: 0 },
    expenses: [],
    transfers: [],
    monthHistory: [],
    currentMonth: '',
    savingsGoal: data.savingsGoal || 6000,
    walletNames: data.walletNames,
    // PRESERVED: subscriptionStatus, trialStartDate, registrationDate,
    // paymentRequests, pin, pinEnabled, userId
  };
}
