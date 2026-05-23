import { useState, useCallback, useEffect } from 'react';
import { AppData, PageName } from './types';
import { loadData, saveData } from './storage';
import { ADMIN_SECRET_TOKEN } from './constants';
import { listenToCloudStatus, isCloudSyncAvailable } from './services/syncService';
import Toast, { ToastMsg } from './components/Toast';
import OnboardingModal from './components/OnboardingModal';
import PinLock from './components/PinLock';
import SubscriptionModal from './components/SubscriptionModal';
import HomePage from './pages/HomePage';
import ExpensesPage from './pages/ExpensesPage';
import AnalysisPage from './pages/AnalysisPage';
import SavingsPage from './pages/SavingsPage';
import SettingsPage from './pages/SettingsPage';
import { useNotifications } from './hooks/useNotifications';

const NAV_ITEMS: { id: PageName; icon: string; label: string }[] = [
  { id: 'home', icon: '🏠', label: 'الرئيسية' },
  { id: 'expenses', icon: '📋', label: 'المصاريف' },
  { id: 'analysis', icon: '📊', label: 'تحليل' },
  { id: 'savings', icon: '💰', label: 'مدخرات' },
  { id: 'settings', icon: '⚙️', label: 'الإعدادات' },
];

export default function App() {
  const [data, setDataRaw] = useState<AppData>(() => {
    const loaded = loadData();
    // loadData() already calls generateUserId(), so userId should always be set
    return loaded;
  });
  const [page, setPage] = useState<PageName>('home');
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [showSubscriptionLock, setShowSubscriptionLock] = useState(false);

  const setData = useCallback((d: AppData) => {
    setDataRaw(d);
    saveData(d);
  }, []);

  const showToast = useCallback((text: string, type: ToastMsg['type']) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, text, type }]);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  useNotifications(data, showToast);

  useEffect(() => { saveData(data); }, [data]);

  // ===== REAL-TIME CLOUD SYNC LISTENER =====
  // When Firebase is configured, listen for subscription status changes
  useEffect(() => {
    if (!data.userId || !isCloudSyncAvailable()) return;

    const unsubscribe = listenToCloudStatus(data.userId, (cloudStatus) => {
      // Only update if the cloud status differs from local
      const validStatuses = ['trial', 'pending', 'active', 'rejected', 'expired'];
      if (validStatuses.includes(cloudStatus) && cloudStatus !== data.subscriptionStatus) {
        console.log(`[CloudSync] Updating local status: ${data.subscriptionStatus} → ${cloudStatus}`);
        const newData = { ...data, subscriptionStatus: cloudStatus as AppData['subscriptionStatus'] };
        setDataRaw(newData);
        saveData(newData);

        if (cloudStatus === 'active') {
          showToast('🎉 تم تفعيل اشتراكك Premium! مرحباً بك', 'success');
        } else if (cloudStatus === 'rejected') {
          showToast('❌ تم رفض طلب الاشتراك. يرجى المحاولة مرة أخرى.', 'error');
        }
      }
    });

    return () => { unsubscribe(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.userId]);

  // Handle admin approve/reject via URL hash with SECURE TOKEN VALIDATION
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;

    const params = new URLSearchParams(hash.replace('#', ''));
    const action = params.has('approve') ? 'approve' : params.has('reject') ? 'reject' : null;
    if (!action) return;

    const id = params.get(action) || '';
    const token = params.get('token') || '';

    // SECURITY: Strictly validate the admin secret token
    if (!token || token !== ADMIN_SECRET_TOKEN) {
      showToast('🚫 Unauthorized Action — Invalid or missing security token. Access denied.', 'error');
      window.location.hash = '';
      return;
    }

    // SECURITY: Verify the request exists
    const reqs = [...data.paymentRequests];
    const req = reqs.find(r => r.id === id);
    if (!req) {
      showToast('🚫 Unauthorized Action — Invalid request ID. Access denied.', 'error');
      window.location.hash = '';
      return;
    }

    if (action === 'approve') {
      req.status = 'approved';
      setData({ ...data, paymentRequests: reqs, subscriptionStatus: 'active' });
      showToast('✅ تم تفعيل اشتراكك بنجاح! مرحباً بك في MyBudget Premium', 'success');
    } else if (action === 'reject') {
      req.status = 'rejected';
      setData({ ...data, paymentRequests: reqs, subscriptionStatus: 'rejected' });
      showToast('❌ تم رفض طلب الاشتراك. يرجى المحاولة مرة أخرى.', 'error');
    }
    window.location.hash = '';
  }, []);

  // Check trial expiration
  useEffect(() => {
    if (data.subscriptionStatus === 'active') return;
    const regDate = data.registrationDate ? new Date(data.registrationDate) : data.trialStartDate ? new Date(data.trialStartDate) : null;
    if (!regDate) return;
    const daysSince = Math.floor((Date.now() - regDate.getTime()) / (1000 * 60 * 60 * 24));
    if (daysSince >= 7 && data.subscriptionStatus !== 'pending') {
      setShowSubscriptionLock(true);
    }
  }, [data.subscriptionStatus, data.registrationDate, data.trialStartDate]);

  // PIN lock
  const isPinLocked = data.pinEnabled && data.pin && !unlocked;
  if (isPinLocked) {
    return (
      <>
        <PinLock correctPin={data.pin} onSuccess={() => setUnlocked(true)} />
        <Toast toasts={toasts} removeToast={removeToast} />
      </>
    );
  }

  // Onboarding
  if (data.isFirstTime) {
    return (
      <>
        <OnboardingModal onDone={(partial) => setData({ ...data, ...partial, registrationDate: new Date().toISOString(), trialStartDate: new Date().toISOString() })} />
        <Toast toasts={toasts} removeToast={removeToast} />
      </>
    );
  }

  // Trial expired lock
  if (showSubscriptionLock && data.subscriptionStatus !== 'active' && data.subscriptionStatus !== 'pending') {
    return (
      <div className="min-h-screen bg-[#0d1117] text-white">
        <Toast toasts={toasts} removeToast={removeToast} />
        <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center">
          <div className="text-6xl mb-4">👑</div>
          <h1 className="text-2xl font-black mb-2">انتهت الفترة التجريبية</h1>
          <p className="text-[#aaa] text-sm mb-6">انتهت فترة التجريبية المجانية (7 أيام). اشترك الآن للاستمرار في استخدام التطبيق.</p>
          <SubscriptionModal data={data} setData={setData} onClose={() => {}} showToast={showToast} />
        </div>
      </div>
    );
  }

  const handleAddExpense = () => {
    setPage('expenses');
    setTimeout(() => setExpModalOpen(true), 100);
  };

  return (
    <div className="min-h-screen bg-[#0d1117] text-white" style={{ userSelect: 'none', WebkitUserSelect: 'none' }}>
      <Toast toasts={toasts} removeToast={removeToast} />

      <div className={page === 'home' ? '' : 'hidden'}>
        <HomePage data={data} setData={setData} showToast={showToast} />
      </div>
      <div className={page === 'expenses' ? '' : 'hidden'}>
        <ExpensesPage data={data} setData={setData} showToast={showToast} modalOpen={expModalOpen} setModalOpen={setExpModalOpen} />
      </div>
      <div className={page === 'analysis' ? '' : 'hidden'}>
        <AnalysisPage data={data} />
      </div>
      <div className={page === 'savings' ? '' : 'hidden'}>
        <SavingsPage data={data} setData={setData} showToast={showToast} />
      </div>
      <div className={page === 'settings' ? '' : 'hidden'}>
        <SettingsPage data={data} setData={setData} showToast={showToast} />
      </div>

      {/* Add Expense FAB - navigates to expenses page */}
      {(page === 'home' || page === 'expenses') && (
        <button
          onClick={handleAddExpense}
          className="fixed bottom-20 left-3 right-3 z-50 py-4 rounded-2xl font-black text-white text-base select-none"
          style={{ background: 'linear-gradient(90deg,#6d28d9,#7c3aed)', boxShadow: '0 4px 24px rgba(109,40,217,0.5)' }}
        >
          ➕ إضافة مصروف
        </button>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-[200] flex justify-around items-center py-2 pb-3"
        style={{ background: '#1a2035', borderTop: '1px solid rgba(109,40,217,0.2)' }}>
        {NAV_ITEMS.map(({ id, icon, label }) => (
          <button key={id} onClick={() => { setPage(id); if (id === 'expenses') setExpModalOpen(false); }}
            className={`flex flex-col items-center gap-1 min-w-[56px] py-1 select-none outline-none focus:outline-none ${page === id ? 'text-[#a78bfa]' : 'text-[#666]'}`}
            style={{ WebkitTapHighlightColor: 'transparent' }}>
            <span className="text-2xl">{icon}</span>
            <span className="text-[10px] font-bold">{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
