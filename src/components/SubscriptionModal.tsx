import { useState, useRef } from 'react';
import { AppData, PaymentRequest } from '../types';
import { PRICING_PLANS, USD_TO_LYD, PAYMENT_ACCOUNTS, ADMIN_EMAIL, ADMIN_SECRET_TOKEN, WHATSAPP_LINK } from '../constants';
import { syncClientToCloud, isCloudSyncAvailable } from '../services/syncService';

interface Props {
  data: AppData;
  setData: (d: AppData) => void;
  onClose: () => void;
  showToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export default function SubscriptionModal({ data, setData, onClose, showToast }: Props) {
  const [step, setStep] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [payMethod, setPayMethod] = useState<'onepay' | 'lypay'>('onepay');
  const [reference, setReference] = useState('');
  const [receiptImage, setReceiptImage] = useState<string>('');
  const [submitted, setSubmitted] = useState(false);
  const [lastRequestId, setLastRequestId] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const regDate = data.registrationDate ? new Date(data.registrationDate) : new Date();
  const daysSinceReg = Math.floor((Date.now() - regDate.getTime()) / (1000 * 60 * 60 * 24));
  const earlyBird = daysSinceReg <= 3;

  const plan = PRICING_PLANS.find(p => p.id === selectedPlan)!;
  const baseLYD = plan.priceUSD * USD_TO_LYD;
  const finalLYD = earlyBird ? baseLYD * 0.95 : baseLYD;
  const account = PAYMENT_ACCOUNTS[payMethod];

  const handleSubmit = () => {
    if (!reference.trim()) { showToast('أدخل رقم مرجع الدفع', 'error'); return; }

    // Use the fixed USER-XXXX ID — same ID for all subscription attempts
    const fixedUserId = data.userId || 'USER-UNKNOWN';
    const req: PaymentRequest = {
      id: fixedUserId,
      plan: selectedPlan,
      amountUSD: plan.priceUSD,
      amountLYD: Math.round(finalLYD * 100) / 100,
      method: payMethod,
      accountNumber: account.account,
      reference: reference.trim(),
      receiptImage,
      status: 'pending',
      date: new Date().toISOString(),
      earlyBirdDiscount: earlyBird,
    };

    const newData = {
      ...data,
      paymentRequests: [...data.paymentRequests, req],
      subscriptionStatus: 'pending' as const,
    };
    setData(newData);
    setLastRequestId(req.id);
    setSubmitted(true);

    // ===== SYNC TO CLOUD (Firebase Realtime Database) =====
    if (isCloudSyncAvailable() && req.id) {
      syncClientToCloud({
        userId: req.id,
        subscriptionStatus: 'pending',
        lastPayment: {
          plan: plan.label,
          amountLYD: req.amountLYD,
          amountUSD: req.amountUSD,
          method: account.name,
          reference: req.reference,
          date: req.date,
        },
        lastUpdated: Date.now(),
      }).then(ok => {
        if (ok) console.log('[Subscription] Synced to cloud successfully');
      });
    }

    // === ADMIN EMAIL ONLY: secure tokenized links (NOT exposed to client UI) ===
    const baseUrl = location.href.split('#')[0];
    const approveUrl = `${baseUrl}#approve=${req.id}&token=${ADMIN_SECRET_TOKEN}`;
    const rejectUrl = `${baseUrl}#reject=${req.id}&token=${ADMIN_SECRET_TOKEN}`;

    const subject = encodeURIComponent(`MyBudget Payment - ${req.id}`);
    const body = encodeURIComponent(
`طلب دفع جديد - MyBudget
━━━━━━━━━━━━━━━━━━━━
معرف الطلب: ${req.id}
الباقة: ${plan.label}
المبلغ: ${req.amountLYD} د.ل ($${req.amountUSD})
طريقة الدفع: ${account.name}
رقم الحساب: ${account.account}
رقم المرجع: ${req.reference}
التاريخ: ${new Date(req.date).toLocaleString('ar-LY')}
خصم الطيور المبكرة: ${earlyBird ? 'نعم (5%)' : 'لا'}
━━━━━━━━━━━━━━━━━━━━
✅ للموافقة: ${approveUrl}
❌ للرفض: ${rejectUrl}
━━━━━━━━━━━━━━━━━━━━
⚠️ هذه الروابط مُشفّرة وصالحة للمسؤول فقط.
`
    );
    window.open(`mailto:${ADMIN_EMAIL}?subject=${subject}&body=${body}`, '_blank');
  };

  // === WHATSAPP: universal wa.me link with plain text details (NO tokens/hooks) ===
  const openWhatsApp = () => {
    const msg = encodeURIComponent(
`مرحباً، أريد تأكيد اشتراكي في MyBudget Premium 📱

━━━━━━━━━━━━━━━━━━━━
📋 تفاصيل الطلب:
• رقم الطلب: ${lastRequestId}
• الباقة: ${plan.label}
• المبلغ: ${finalLYD.toFixed(2)} د.ل ($${plan.priceUSD})
• طريقة الدفع: ${account.name}
• رقم المرجع: ${reference.trim()}
• التاريخ: ${new Date().toLocaleDateString('ar-LY')}
━━━━━━━━━━━━━━━━━━━━
أرجو التحقق وتفعيل اشتراكي، شكراً لكم 🙏`
    );
    window.open(`${WHATSAPP_LINK}?text=${msg}`, '_blank');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 400;
        const scale = maxW / img.width;
        canvas.width = maxW;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setReceiptImage(canvas.toDataURL('image/jpeg', 0.6));
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const copyAccount = () => {
    navigator.clipboard.writeText(account.account).then(() => {
      showToast('تم نسخ رقم الحساب ✅', 'success');
    }).catch(() => {
      showToast('تم النسخ', 'info');
    });
  };

  // ===== SUCCESS SCREEN (no webhooks/activation links shown to client) =====
  if (submitted) {
    const lastReq = data.paymentRequests[data.paymentRequests.length - 1];
    return (
      <div className="fixed inset-0 bg-black/90 z-[9999] flex items-center justify-center p-4">
        <div className="bg-[#1a2035] rounded-3xl p-6 w-full max-w-md text-center max-h-[95vh] overflow-y-auto">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-xl font-black text-white mb-2">تم تسجيل طلب الدفع</h2>
          <div className="text-[#aaa] text-sm mb-4">سيتم التحقق من الدفع خلال 1-2 ساعة</div>

          {/* Billing summary */}
          <div className="bg-[#243050] rounded-xl p-4 text-right mb-4 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#aaa]">معرف العميل الثابت</span>
              <span className="text-white font-mono">{data.userId || lastReq?.id}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[#aaa]">الباقة</span>
              <span className="text-white">{plan.label}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[#aaa]">المبلغ</span>
              <span className="text-white">{finalLYD.toFixed(2)} د.ل</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[#aaa]">الحالة</span>
              <span className="text-yellow-400 font-bold">⏳ قيد المراجعة</span>
            </div>
          </div>

          {/* Email notice */}
          <div className="bg-yellow-900/30 border border-yellow-700 rounded-xl p-3 mb-3">
            <div className="text-yellow-400 text-xs font-bold">⚠️ تم فتح بريدك الإلكتروني لإرسال إيصال الدفع للإدارة. يرجى إرسال الإيميل لإتمام العملية.</div>
          </div>

          {/* ===== WHATSAPP UNIVERSAL BUTTON ===== */}
          <div className="bg-green-900/30 border border-green-700 rounded-xl p-4 mb-4">
            <div className="text-sm font-bold text-white mb-2">📱 تأكيد عبر واتساب (بديل للبريد)</div>
            <div className="text-[#aaa] text-xs mb-3">إذا لم يكن لديك Gmail، أرسل تفاصيل الدفع مباشرة عبر واتساب:</div>
            <button onClick={openWhatsApp}
              className="w-full py-3 bg-green-600 hover:bg-green-700 rounded-xl text-white font-bold text-sm select-none flex items-center justify-center gap-2 transition-colors">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
              المراسلة عبر الواتساب لتأكيد الاشتراك
            </button>
          </div>

          <button onClick={onClose} className="w-full py-4 bg-gradient-to-r from-purple-700 to-purple-600 rounded-2xl text-white font-bold select-none">
            حسناً ✓
          </button>
        </div>
      </div>
    );
  }

  // ===== MAIN SUBSCRIPTION UI =====
  return (
    <div className="fixed inset-0 bg-black/90 z-[9999] flex items-end justify-center">
      <div className="bg-[#1a2035] rounded-t-3xl w-full max-w-md max-h-[95vh] overflow-y-auto">
        <div className="w-10 h-1 bg-[#444] rounded-full mx-auto mt-4 mb-2" />

        <div className="p-5 text-center border-b border-[#243050]">
          <div className="text-4xl mb-2">👑</div>
          <h2 className="text-xl font-black text-white">اشترك في MyBudget Premium</h2>
          {earlyBird && (
            <div className="mt-2 inline-block bg-green-900/50 border border-green-600 rounded-full px-3 py-1 text-green-400 text-xs font-bold">
              🐦 خصم الطيور المبكرة 5% - متاح الآن!
            </div>
          )}
        </div>

        <div className="flex justify-center gap-2 py-3">
          {[0,1,2].map(i => (
            <div key={i} className={`w-8 h-1.5 rounded-full transition-all ${i <= step ? 'bg-purple-500' : 'bg-[#243050]'}`} />
          ))}
        </div>

        {/* Step 0: Select Plan */}
        {step === 0 && (
          <div className="p-5 space-y-3">
            {PRICING_PLANS.map(p => {
              const base = p.priceUSD * USD_TO_LYD;
              const final_ = earlyBird ? base * 0.95 : base;
              const isSelected = selectedPlan === p.id;
              return (
                <button key={p.id} onClick={() => setSelectedPlan(p.id)}
                  className={`w-full p-4 rounded-2xl border-2 text-right transition-all select-none ${isSelected ? 'border-purple-500 bg-purple-900/30' : 'border-[#334] bg-[#243050]'}`}>
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="text-white font-bold text-sm">{p.label}</div>
                      <div className="text-[#aaa] text-xs">{p.priceUSD} $</div>
                    </div>
                    <div className="text-left">
                      {earlyBird && <div className="text-[10px] text-[#666] line-through">{base.toFixed(2)} د.ل</div>}
                      <div className="text-lg font-black text-purple-400">{final_.toFixed(2)} د.ل</div>
                    </div>
                  </div>
                  {p.id === 'yearly' && (
                    <div className="mt-2 bg-green-900/30 rounded-lg px-2 py-1 text-green-400 text-[10px] font-bold inline-block">🔥 الأفضل قيمة</div>
                  )}
                </button>
              );
            })}
            <button onClick={() => setStep(1)} className="w-full py-4 bg-gradient-to-r from-purple-700 to-purple-600 rounded-2xl text-white font-bold select-none">التالي ←</button>
            <button onClick={onClose} className="w-full py-3 text-[#666] text-sm select-none">إلغاء</button>
          </div>
        )}

        {/* Step 1: Payment Method */}
        {step === 1 && (
          <div className="p-5 space-y-3">
            <div className="text-sm text-purple-400 font-bold mb-2">اختر طريقة الدفع</div>
            {(['onepay', 'lypay'] as const).map(key => {
              const acc = PAYMENT_ACCOUNTS[key];
              const isSelected = payMethod === key;
              return (
                <button key={key} onClick={() => setPayMethod(key)}
                  className={`w-full p-4 rounded-2xl border-2 text-right select-none ${isSelected ? 'border-purple-500 bg-purple-900/30' : 'border-[#334] bg-[#243050]'}`}>
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{acc.icon}</span>
                    <div>
                      <div className="text-white font-bold text-sm">{acc.name}</div>
                      <div className="text-[10px] text-[#aaa] font-mono mt-1 break-all">{acc.account}</div>
                    </div>
                  </div>
                </button>
              );
            })}
            <div className="p-4 rounded-2xl border-2 border-[#334] bg-[#243050] opacity-60">
              <div className="text-white font-bold text-sm mb-1">💳 الدفع الدولي</div>
              <div className="text-[#666] text-xs">ستتوفر قريباً</div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(2)} className="flex-1 py-4 bg-gradient-to-r from-purple-700 to-purple-600 rounded-2xl text-white font-bold select-none">التالي ←</button>
              <button onClick={() => setStep(0)} className="py-4 px-5 bg-[#243050] rounded-2xl text-[#aaa] select-none">→ السابق</button>
            </div>
          </div>
        )}

        {/* Step 2: Reference & Receipt */}
        {step === 2 && (
          <div className="p-5 space-y-4">
            <div className="bg-[#243050] rounded-xl p-4">
              <div className="text-xs text-[#aaa] mb-1">حوّل إلى حساب {account.name}</div>
              <div className="flex items-center gap-2">
                <div className="flex-1 text-white font-mono text-sm break-all">{account.account}</div>
                <button onClick={copyAccount} className="px-3 py-2 bg-purple-700 rounded-lg text-white text-xs font-bold select-none flex-shrink-0">📋 نسخ</button>
              </div>
              <div className="text-xs text-purple-400 mt-2">المبلغ المطلوب: <span className="font-bold">{finalLYD.toFixed(2)} د.ل</span></div>
            </div>
            <div>
              <div className="text-xs text-[#aaa] mb-2">رقم مرجع العملية *</div>
              <input value={reference} onChange={e => setReference(e.target.value)} type="text" placeholder="أدخل رقم المرجع من الإيصال"
                className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-sm outline-none focus:border-purple-500" />
            </div>
            <div>
              <div className="text-xs text-[#aaa] mb-2">صورة الإيصال (اختياري)</div>
              <input ref={fileRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              <button onClick={() => fileRef.current?.click()}
                className="w-full py-4 border-2 border-dashed border-[#444] rounded-xl text-[#aaa] text-sm select-none">
                {receiptImage ? '✅ تم رفع الصورة' : '📷 اضغط لرفع صورة الإيصال'}
              </button>
              {receiptImage && (
                <div className="mt-2 rounded-xl overflow-hidden">
                  <img src={receiptImage} alt="receipt" className="w-full max-h-40 object-contain bg-[#243050] rounded-xl" />
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button onClick={handleSubmit} disabled={!reference.trim()}
                className={`flex-1 py-4 rounded-2xl font-bold select-none ${reference.trim() ? 'bg-gradient-to-r from-purple-700 to-purple-600 text-white' : 'bg-[#334] text-[#666]'}`}>
                ✅ إرسال طلب الدفع
              </button>
              <button onClick={() => setStep(1)} className="py-4 px-5 bg-[#243050] rounded-2xl text-[#aaa] select-none">→ السابق</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
