import { db, isConfigured } from './firebase';
import { ref, set, onValue, off, get } from 'firebase/database';

// ============================================================
// Subscription record stored in Firebase per user
// ============================================================
export interface CloudUserRecord {
  userId: string;
  subscriptionStatus: string;
  lastPayment?: {
    plan: string;
    amountLYD: number;
    amountUSD: number;
    method: string;
    reference: string;
    date: string;
  };
  lastUpdated: number;
}

// ============================================================
// Check if cloud sync is available
// ============================================================
export function isCloudSyncAvailable(): boolean {
  return isConfigured && db !== null;
}

// ============================================================
// CLIENT: Write own data to cloud (called on payment submit)
// ============================================================
export async function syncClientToCloud(record: CloudUserRecord): Promise<boolean> {
  if (!isConfigured || !db) return false;
  try {
    await set(ref(db, `users/${record.userId}`), {
      ...record,
      lastUpdated: Date.now(),
    });
    console.log(`[CloudSync] Client data synced for ${record.userId}`);
    return true;
  } catch (err) {
    console.warn('[CloudSync] Failed to sync client data:', err);
    return false;
  }
}

// ============================================================
// CLIENT: Listen to own subscription status in real-time
// Returns an unsubscribe function
// ============================================================
export function listenToCloudStatus(
  userId: string,
  onStatusChange: (status: string) => void
): () => void {
  if (!isConfigured || !db) {
    console.log('[CloudSync] Not configured, running in local-only mode');
    return () => {};
  }

  const userRef = ref(db, `users/${userId}/subscriptionStatus`);

  const unsubscribe = onValue(userRef, (snapshot) => {
    const status = snapshot.val();
    if (status && typeof status === 'string') {
      console.log(`[CloudSync] Status update received: ${status}`);
      onStatusChange(status);
    }
  }, (error) => {
    console.warn('[CloudSync] Listener error:', error);
  });

  // Return a cleanup function
  return () => {
    off(userRef);
    unsubscribe();
  };
}

// ============================================================
// ADMIN: Read a specific user's cloud record
// ============================================================
export async function getCloudUserRecord(userId: string): Promise<CloudUserRecord | null> {
  if (!isConfigured || !db) return null;
  try {
    const snapshot = await get(ref(db, `users/${userId}`));
    if (snapshot.exists()) {
      return snapshot.val() as CloudUserRecord;
    }
    return null;
  } catch (err) {
    console.warn('[CloudSync] Failed to read user record:', err);
    return null;
  }
}

// ============================================================
// ADMIN: Update a specific user's subscription status in cloud
// ============================================================
export async function adminCloudSetStatus(
  userId: string,
  newStatus: string
): Promise<boolean> {
  if (!isConfigured || !db) return false;
  try {
    // Update only the subscriptionStatus and lastUpdated fields
    await set(ref(db, `users/${userId}/subscriptionStatus`), newStatus);
    await set(ref(db, `users/${userId}/lastUpdated`), Date.now());
    console.log(`[CloudSync] Admin updated ${userId} → ${newStatus}`);
    return true;
  } catch (err) {
    console.warn('[CloudSync] Admin update failed:', err);
    return false;
  }
}

// ============================================================
// ADMIN: Get all pending users (for admin dashboard)
// ============================================================
export async function getAllCloudUsers(): Promise<CloudUserRecord[]> {
  if (!isConfigured || !db) return [];
  try {
    const snapshot = await get(ref(db, 'users'));
    if (!snapshot.exists()) return [];
    const data = snapshot.val();
    return Object.values(data) as CloudUserRecord[];
  } catch (err) {
    console.warn('[CloudSync] Failed to get all users:', err);
    return [];
  }
}
