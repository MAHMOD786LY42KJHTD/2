import { useState } from 'react';
import { AppData } from '../types';
import { CURRENCIES, DEFAULT_WALLET_NAMES, ADMIN_PASSWORD } from '../constants';
import { resetFinancialData } from '../storage';
import { adminCloudSetStatus, getCloudUserRecord, isCloudSyncAvailable } from '../services/syncService';
import ConfirmModal from '../components/ConfirmModal';
import SubscriptionModal from '../components/SubscriptionModal';

interface Props {
  data: AppData;
  setData: (d: AppData) => void;
  showToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

const wKeys = ['wahda', 'naqdw', 'emergency', 'shamal'] as const;

export default function SettingsPage({ data, setData, showToast }: Props) {
  const [walNames, setWalNames] = useState({ ...data.walletNames });
  const [confirmReset, setConfirmReset] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinSection, setPinSection] = useState(false);
  const [notifSection, setNotifSection] = useState(false);
  const [showSubscription, setShowSubscription] = useState(false);

  // === HIDDEN ADMIN PANEL STATE ===
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [adminOrderId, setAdminOrderId] = useState('');
  const [adminStatus, setAdminStatus] = useState<'pending' | 'active' | 'rejected'>('active');

  const sym = data.currencySymbol;

  const applyWalletNames = () => {
    setData({ ...data, walletNames: walNames });
    showToast('تم تحديث أسماء المحافظ ✅', 'success');
  };

  const handleCurrencyChange = (code: string) => {
    const c = CURRENCIES.find(x => x.code === code);
    if (c) { setData({ ...data, currency: c.code, currencySymbol: c.symbol }); showToast('تم تغيير العملة', 'success'); }
  };

  const savePin = () => {
    if (pinInput.length !== 4) { showToast('رمز الحماية يجب أن يكون 4 أرقام', 'error'); return; }
    if (pinInput !== pinConfirm) { showToast('الرمزين غير متطابقين', 'error'); return; }
    setData({ ...data, pin: pinInput, pinEnabled: true });
    setPinInput(''); setPinConfirm('');
    showToast('تم تفعيل رمز الحماية ✅', 'success');
  };

  const disablePin = () => {
    setData({ ...data, pin: '', pinEnabled: false });
    showToast('تم إلغاء رمز الحماية', 'info');
  };

  const doReset = () => {
    setData(resetFinancialData(data));
    showToast('تم مسح البيانات المالية - الإعدادات والاشتراك محفوظة', 'info');
  };

  const toggleNotifType = (key: keyof typeof data.notifTypes) => {
    setData({ ...data, notifTypes: { ...data.notifTypes, [key]: !data.notifTypes[key] } });
  };

  // === ADMIN PANEL LOGIC ===
  const handleAdminLogin = () => {
    if (adminPassword === ADMIN_PASSWORD) {
      setAdminAuthenticated(true);
      setAdminPassword('');
      showToast('تم الدخول إلى لوحة الإدارة ✅', 'success');
    } else {
      showToast('🚫 كلمة المرور خاطئة. تم رفض الوصول.', 'error');
      setAdminPassword('');
    }
  };

  // Cloud sync helper — fire-and-forget cloud write after local update
  const syncStatusToCloud = async (userId: string, status: string) => {
    if (isCloudSyncAvailable()) {
      const ok = await adminCloudSetStatus(userId, status);
      if (ok) {
        showToast(`☁️ تمت المزامنة السحابية لـ ${userId}`, 'info');
      }
    }
  };

  const handleAdminAction = () => {
    const searchId = adminOrderId.trim().toUpperCase();
    if (!searchId) { showToast('أدخل معرف طلب العميل', 'error'); return; }

    const statusLabels: Record<string, string> = {
      'pending': '⏳ قيد المراجعة',
      'active': '✅ تم الدفع وتجديد الباقة',
      'rejected': '❌ مرفوض',
    };
    const toastType = adminStatus === 'active' ? 'success' : adminStatus === 'rejected' ? 'error' : 'warning';

    const reqs = [...data.paymentRequests];
    const matchingReqs = reqs.filter(r => r.id.toUpperCase() === searchId);

    if (matchingReqs.length === 0) {
      // Direct activation by USER-XXXX ID (even without a prior request)
      if (searchId.startsWith('USER-')) {
        const newReq: import('../types').PaymentRequest = {
          id: searchId,
          plan: 'monthly',
          amountUSD: 0,
          amountLYD: 0,
          method: 'onepay',
          accountNumber: '',
          reference: 'ADMIN-MANUAL',
          status: adminStatus === 'active' ? 'approved' : adminStatus,
          date: new Date().toISOString(),
          earlyBirdDiscount: false,
        };
        setData({
          ...data,
          paymentRequests: [...reqs, newReq],
          subscriptionStatus: adminStatus as AppData['subscriptionStatus'],
        });
        showToast(`تم تفعيل الاشتراك لـ ${searchId} → ${statusLabels[adminStatus]}`, toastType as 'success' | 'error' | 'warning' | 'info');

        // ===== SYNC TO CLOUD =====
        syncStatusToCloud(searchId, adminStatus);
        // Also check cloud for any existing record
        if (isCloudSyncAvailable()) {
          getCloudUserRecord(searchId).then(rec => {
            if (rec) showToast(`☁️ وُجد سجل سحابي لـ ${searchId}`, 'info');
          });
        }
        setAdminOrderId('');
        return;
      }
      showToast('🚫 لم يتم العثور على طلب بهذا المعرف', 'error');
      return;
    }

    // Update the latest matching request
    const latestReq = matchingReqs[matchingReqs.length - 1];
    const reqIdx = reqs.indexOf(latestReq);
    reqs[reqIdx] = {
      ...latestReq,
      status: adminStatus === 'active' ? 'approved' : adminStatus,
    };

    setData({ ...data, paymentRequests: reqs, subscriptionStatus: adminStatus as AppData['subscriptionStatus'] });
    showToast(`تم تحديث حالة ${searchId} إلى: ${statusLabels[adminStatus]}`, toastType as 'success' | 'error' | 'warning' | 'info');

    // ===== SYNC TO CLOUD =====
    syncStatusToCloud(searchId, adminStatus);

    setAdminOrderId('');
  };

  // Trial info
  const regDate = data.registrationDate ? new Date(data.registrationDate) : data.trialStartDate ? new Date(data.trialStartDate) : new Date();
  const trialEnd = new Date(regDate); trialEnd.setDate(trialEnd.getDate() + 7);
  const daysLeft = Math.max(0, Math.ceil((trialEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));

  const statusConfig: Record<string, { label: string; color: string; bg: string; icon: string }> = {
    trial: { label: 'فترة تجريبية', color: 'text-blue-400', bg: 'bg-blue-900/30 border-blue-700', icon: '🎁' },
    pending: { label: 'قيد المراجعة', color: 'text-yellow-400', bg: 'bg-yellow-900/30 border-yellow-700', icon: '⏳' },
    active: { label: 'تم الدفع وتجديد الباقة', color: 'text-green-400', bg: 'bg-green-900/30 border-green-700', icon: '✅' },
    rejected: { label: 'مرفوض', color: 'text-red-400', bg: 'bg-red-900/30 border-red-700', icon: '❌' },
    expired: { label: 'منتهي الصلاحية', color: 'text-red-400', bg: 'bg-red-900/30 border-red-700', icon: '⏰' },
  };
  const currentStatus = statusConfig[data.subscriptionStatus] || statusConfig.trial;

  return (
    <div className="pb-36 px-3 pt-3">
      <div className="text-lg font-black text-white mb-4">⚙️ الإعدادات</div>

      {/* ===== Subscription Status Widget ===== */}
      <div className={`rounded-2xl p-4 mb-3 border ${currentStatus.bg}`}>
        {isCloudSyncAvailable() && (
          <div className="flex items-center gap-1 mb-2">
            <span className="text-[9px] bg-green-900/40 text-green-400 px-2 py-0.5 rounded-full border border-green-800">☁️ مزامنة سحابية مفعّلة</span>
          </div>
        )}
        <div className="text-xs text-[#aaa] mb-2">👑 حالة الاشتراك / الدفع</div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{currentStatus.icon}</span>
            <div>
              <div className={`text-sm font-bold ${currentStatus.color}`}>{currentStatus.label}</div>
              {data.subscriptionStatus === 'trial' && (
                <div className="text-[10px] text-[#aaa]">متبقي {daysLeft} يوم من التجربة</div>
              )}
              {data.subscriptionStatus === 'pending' && (
                <div className="text-[10px] text-[#aaa]">يتم التحقق خلال 1-2 ساعة</div>
              )}
              {data.subscriptionStatus === 'active' && (
                <div className="text-[10px] text-[#aaa]">جميع الميزات مفعّلة</div>
              )}
              {data.userId && (
                <div className="text-[10px] text-[#444] mt-0.5 font-mono">معرف العميل: {data.userId}</div>
              )}
            </div>
          </div>
          {data.subscriptionStatus !== 'active' && (
            <button onClick={() => setShowSubscription(true)}
              className="px-4 py-2 bg-gradient-to-r from-purple-700 to-purple-600 rounded-xl text-white text-xs font-bold select-none">
              اشترك الآن
            </button>
          )}
        </div>
        {data.subscriptionStatus === 'trial' && (
          <div className="mt-3 h-1.5 bg-[#0d1117] rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: Math.max(0, ((7 - daysLeft) / 7) * 100) + '%' }} />
          </div>
        )}
      </div>

      {/* Currency */}
      <div className="bg-[#1a2035] rounded-2xl p-4 mb-3">
        <div className="text-xs text-purple-400 font-bold mb-3">💱 نوع العملة: {sym}</div>
        <div className="grid grid-cols-3 gap-2">
          {CURRENCIES.map(c => (
            <button key={c.code} onClick={() => handleCurrencyChange(c.code)}
              className={`py-2 px-2 rounded-xl text-xs font-bold border-2 select-none ${data.currency === c.code ? 'border-purple-500 bg-purple-900/30 text-purple-300' : 'border-[#334] bg-[#243050] text-[#aaa]'}`}>
              <div className="text-base">{c.symbol}</div>
              <div>{c.name.split(' ')[0]}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Wallet Names */}
      <div className="bg-[#1a2035] rounded-2xl p-4 mb-3">
        <div className="text-xs text-purple-400 font-bold mb-3">👛 تخصيص المحافظ</div>
        {wKeys.map(k => (
          <div key={k} className="bg-[#243050] rounded-xl p-3 mb-2">
            <div className="text-[10px] text-[#666] mb-2">({DEFAULT_WALLET_NAMES[k].name})</div>
            <div className="flex gap-2">
              <input value={walNames[k].icon} onChange={e => setWalNames(p => ({ ...p, [k]: { ...p[k], icon: e.target.value } }))}
                className="w-12 bg-[#1a2035] border border-[#334] rounded-lg p-2 text-white text-center outline-none focus:border-purple-500" maxLength={2} />
              <input value={walNames[k].name} onChange={e => setWalNames(p => ({ ...p, [k]: { ...p[k], name: e.target.value } }))}
                className="flex-1 bg-[#1a2035] border border-[#334] rounded-lg p-2 text-white text-sm outline-none focus:border-purple-500" placeholder="اسم المحفظة" />
            </div>
            <input value={walNames[k].desc} onChange={e => setWalNames(p => ({ ...p, [k]: { ...p[k], desc: e.target.value } }))}
              className="w-full mt-2 bg-[#1a2035] border border-[#334] rounded-lg p-2 text-white text-xs outline-none focus:border-purple-500" placeholder="الوصف" />
          </div>
        ))}
        <button onClick={applyWalletNames} className="w-full py-3 bg-purple-700 rounded-xl text-white font-bold text-sm mt-2 select-none">💾 حفظ الأسماء</button>
      </div>

      {/* PIN */}
      <div className="bg-[#1a2035] rounded-2xl mb-3 overflow-hidden">
        <button onClick={() => setPinSection(!pinSection)} className="w-full flex justify-between items-center p-4 select-none">
          <span className="text-sm font-bold text-white">🔐 رمز الحماية</span>
          <span className="text-[#666] text-lg">{pinSection ? '∨' : '∧'}</span>
        </button>
        {pinSection && (
          <div className="px-4 pb-4">
            {data.pinEnabled ? (
              <div className="text-center">
                <div className="text-green-400 text-sm mb-3">✅ رمز الحماية مفعّل</div>
                <button onClick={disablePin} className="w-full py-3 bg-red-900/50 rounded-xl text-red-400 text-sm font-bold select-none">إلغاء رمز الحماية</button>
              </div>
            ) : (
              <div>
                <input value={pinInput} onChange={e => setPinInput(e.target.value)} type="password" maxLength={4} placeholder="أدخل 4 أرقام"
                  className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-center text-lg outline-none focus:border-purple-500 mb-2" />
                <input value={pinConfirm} onChange={e => setPinConfirm(e.target.value)} type="password" maxLength={4} placeholder="أعد إدخال الرمز"
                  className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-center text-lg outline-none focus:border-purple-500 mb-3" />
                <button onClick={savePin} className="w-full py-3 bg-purple-700 rounded-xl text-white font-bold text-sm select-none">تفعيل</button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Notifications */}
      <div className="bg-[#1a2035] rounded-2xl mb-3 overflow-hidden">
        <button onClick={() => setNotifSection(!notifSection)} className="w-full flex justify-between items-center p-4 select-none">
          <span className="text-sm font-bold text-white">🔔 الإشعارات</span>
          <span className="text-[#666] text-lg">{notifSection ? '∨' : '∧'}</span>
        </button>
        {notifSection && (
          <div className="px-4 pb-4">
            <div className="flex justify-between items-center py-2">
              <span className="text-sm text-white">الإشعارات</span>
              <button onClick={() => setData({ ...data, notificationsEnabled: !data.notificationsEnabled })}
                className={`w-12 h-6 rounded-full transition-all ${data.notificationsEnabled ? 'bg-purple-600' : 'bg-[#334]'}`}>
                <div className={`w-5 h-5 bg-white rounded-full transition-all ${data.notificationsEnabled ? 'translate-x-6' : 'translate-x-0.5'}`} />
              </button>
            </div>
            {data.notificationsEnabled && (Object.entries(data.notifTypes) as [keyof typeof data.notifTypes, boolean][]).map(([key, val]) => (
              <div key={key} className="flex justify-between items-center py-2">
                <span className="text-sm text-[#aaa]">{key === 'daily' ? 'يومي' : key === 'savings' ? 'ادخار' : key === 'tips' ? 'نصائح' : 'ميزانية'}</span>
                <button onClick={() => toggleNotifType(key)}
                  className={`w-12 h-6 rounded-full transition-all ${val ? 'bg-purple-600' : 'bg-[#334]'}`}>
                  <div className={`w-5 h-5 bg-white rounded-full transition-all ${val ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reset */}
      <div className="mt-4">
        <button onClick={() => setConfirmReset(true)} className="w-full py-4 bg-red-900/30 border border-red-800 rounded-2xl text-red-400 font-bold select-none">
          🗑️ مسح البيانات المالية
        </button>
        <div className="text-[10px] text-[#444] text-center mt-1">لن يتم حذف حالة الاشتراك أو الإعدادات</div>
      </div>

      {/* ===== HIDDEN ADMIN PORTAL ===== */}
      <div className="mt-4">
        {!adminPanelOpen ? (
          <button onClick={() => setAdminPanelOpen(true)} className="w-full py-2 text-[10px] text-[#222] select-none">
            الإصدار {new Date().getFullYear()}.{1}
          </button>
        ) : !adminAuthenticated ? (
          <div className="bg-[#1a2035] rounded-2xl p-5 border border-[#334]">
            <div className="flex items-center gap-2 mb-4">
              <div className="text-sm font-bold text-white">🛡️ لوحة إدارة الاشتراكات</div>
              {isCloudSyncAvailable() ? (
                <span className="text-[9px] bg-green-900/50 text-green-400 px-2 py-0.5 rounded-full border border-green-700">☁️ متصل بالسحابة</span>
              ) : (
                <span className="text-[9px] bg-[#334] text-[#666] px-2 py-0.5 rounded-full">📴 محلي فقط</span>
              )}
            </div>
            <div className="text-xs text-[#aaa] mb-3">أدخل كلمة مرور الإدارة للوصول</div>
            <div className="flex gap-2">
              <input value={adminPassword} onChange={e => setAdminPassword(e.target.value)} type="password" placeholder="كلمة المرور"
                className="flex-1 bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-sm outline-none focus:border-purple-500" />
              <button onClick={handleAdminLogin} className="px-5 py-3 bg-purple-700 rounded-xl text-white text-sm font-bold select-none">دخول</button>
            </div>
            <button onClick={() => { setAdminPanelOpen(false); setAdminPassword(''); }} className="w-full mt-2 text-[#555] text-xs select-none">إلغاء</button>
          </div>
        ) : (
          <div className="bg-[#1a2035] rounded-2xl p-5 border border-purple-800/50">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-bold text-white">🛡️ لوحة إدارة الاشتراكات</div>
              <button onClick={() => { setAdminAuthenticated(false); setAdminPanelOpen(false); }}
                className="text-[#555] text-xs select-none">✕ إغلاق</button>
            </div>

            {/* Current requests list */}
            {data.paymentRequests.length > 0 && (
              <div className="bg-[#243050] rounded-xl p-3 mb-4 max-h-40 overflow-y-auto scrollbar-hide">
                <div className="text-[10px] text-[#aaa] mb-2">طلبات الدفع المسجلة:</div>
                {data.paymentRequests.map((req, i) => (
                  <div key={i} className="flex justify-between items-center py-1.5 border-b border-[#334] last:border-0">
                    <div>
                      <span className="text-white text-[11px] font-mono">{req.id}</span>
                      <span className="text-[#555] text-[10px] mr-1">• {req.amountLYD} د.ل</span>
                    </div>
                    <span className={`text-[10px] font-bold ${['approved','active'].includes(req.status) ? 'text-green-400' : req.status === 'rejected' ? 'text-red-400' : 'text-yellow-400'}`}>
                      {['approved','active'].includes(req.status) ? '✅' : req.status === 'rejected' ? '❌' : '⏳'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Action form */}
            <div className="space-y-3">
              <div>
                <div className="text-xs text-[#aaa] mb-2">أدخل معرف طلب العميل</div>
                <input value={adminOrderId} onChange={e => setAdminOrderId(e.target.value)} type="text" placeholder="مثال: USER-A1B2C3D4"
                  className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-sm font-mono outline-none focus:border-purple-500" />
              </div>

              <div>
                <div className="text-xs text-[#aaa] mb-2">حالة الدفع</div>
                <select value={adminStatus} onChange={e => setAdminStatus(e.target.value as 'pending' | 'active' | 'rejected')}
                  className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-sm outline-none focus:border-purple-500 appearance-none">
                  <option value="pending">⏳ قيد المراجعة</option>
                  <option value="active">✅ تم الدفع وتجديد الباقة</option>
                  <option value="rejected">❌ مرفوض</option>
                </select>
              </div>

              <button onClick={handleAdminAction}
                className="w-full py-4 bg-gradient-to-r from-purple-700 to-purple-600 rounded-2xl text-white font-bold select-none">
                ⚡ تحديد حالة الاشتراك فوراً
              </button>
            </div>

            {/* Quick actions */}
            <div className="mt-3 pt-3 border-t border-[#334]">
              <div className="text-[10px] text-[#666] mb-2">إجراءات سريعة:</div>
              <div className="flex gap-2">
                <button onClick={() => { setData({ ...data, subscriptionStatus: 'active' }); showToast('✅ تم تفعيل الاشتراك Premium مباشرة', 'success'); }}
                  className="flex-1 py-2 bg-green-900/40 border border-green-700 rounded-lg text-green-400 text-[10px] font-bold select-none">
                  تفعيل Premium مباشرة
                </button>
                <button onClick={() => { setData({ ...data, subscriptionStatus: 'expired' }); showToast('⏰ تم إلغاء الاشتراك', 'warning'); }}
                  className="flex-1 py-2 bg-red-900/40 border border-red-700 rounded-lg text-red-400 text-[10px] font-bold select-none">
                  إلغاء الاشتراك
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="text-center text-[#444] text-xs mt-4 pb-4">Developed with Precision by Mahmoud ❤️</div>

      <ConfirmModal open={confirmReset} icon="⚠️" title="مسح البيانات المالية"
        message="سيتم مسح جميع البيانات المالية (الرواتب، المصاريف، المحافظ). لن يتم حذف حالة الاشتراك أو رمز الحماية."
        onConfirm={() => { doReset(); setConfirmReset(false); }}
        onCancel={() => setConfirmReset(false)}
      />

      {showSubscription && (
        <SubscriptionModal data={data} setData={setData} onClose={() => setShowSubscription(false)} showToast={showToast} />
      )}
    </div>
  );
}
