import { useState } from 'react';
import { AppData } from '../types';

interface Props {
  data: AppData;
  setData: (d: AppData) => void;
  showToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export default function SavingsPage({ data, setData, showToast }: Props) {
  const [showReturn, setShowReturn] = useState(false);
  const [retWal, setRetWal] = useState<'wahda'|'naqdw'|'emergency'|'shamal'>('wahda');
  const [retAmt, setRetAmt] = useState('');
  const [goalEdit, setGoalEdit] = useState(false);
  const [goalVal, setGoalVal] = useState(String(data.savingsGoal));

  const sym = data.currencySymbol;
  const gw = (k: string) => data.walletNames[k as keyof typeof data.walletNames];
  const shamal = data.wallets.shamal;
  const emergency = data.wallets.emergency;
  const goal = data.savingsGoal;
  const pct = Math.min(100, (shamal / goal) * 100);

  const doReturn = () => {
    const amt = parseFloat(retAmt) || 0;
    if (amt <= 0) { showToast('أدخل مبلغاً', 'error'); return; }
    if (amt > data.wallets.emergency) { showToast('المبلغ أكبر من رصيد الطوارئ', 'error'); return; }
    const newW = { ...data.wallets };
    newW.emergency -= amt;
    newW[retWal] += amt;
    setData({ ...data, wallets: newW });
    setRetAmt('');
    setShowReturn(false);
    showToast(`تم إرجاع ${amt} ${sym} إلى ${gw(retWal).name} ✅`, 'success');
  };

  const saveGoal = () => {
    const g = parseFloat(goalVal) || 6000;
    setData({ ...data, savingsGoal: g });
    setGoalEdit(false);
    showToast('تم تحديث هدف الادخار ✅', 'success');
  };

  const monthly = shamal * 12;
  const bonusProj = data.bonus * 8;
  const totalProj = monthly + bonusProj;

  return (
    <div className="pb-36 px-3 pt-3">
      <div className="text-lg font-black text-white mb-4">💰 المدخرات والاستثمار</div>

      {/* Shamal savings card */}
      <div className="rounded-2xl p-5 mb-3" style={{ background: 'linear-gradient(135deg,#0f2a1a,#1a3d2a)', border: '1px solid #166534' }}>
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xl">{gw('shamal').icon}</span>
          <div className="text-sm font-bold text-green-400">{gw('shamal').name}</div>
        </div>
        <div className="text-5xl font-black text-green-400">{shamal.toLocaleString()}</div>
        <div className="text-sm text-[#aaa] mt-1">رصيد الادخار والاستثمار • {sym}</div>

        {/* Goal bar */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-[#aaa] mb-1">
            <span>التقدم نحو الهدف</span>
            <span>{pct.toFixed(1)}% — هدف {goal.toLocaleString()} {sym}</span>
          </div>
          <div className="h-2 bg-[#243050] rounded-full overflow-hidden">
            <div className="h-full bg-green-500 rounded-full transition-all duration-500" style={{ width: pct + '%' }} />
          </div>
          {!goalEdit ? (
            <button onClick={() => setGoalEdit(true)} className="text-xs text-green-400 mt-1 select-none">✏️ تعديل الهدف</button>
          ) : (
            <div className="flex gap-2 mt-2">
              <input value={goalVal} onChange={e => setGoalVal(e.target.value)} type="number"
                className="flex-1 bg-[#243050] border border-green-700 rounded-xl p-2 text-white text-sm text-center outline-none" />
              <button onClick={saveGoal} className="px-3 py-2 bg-green-800 rounded-xl text-green-300 text-xs font-bold select-none">حفظ</button>
              <button onClick={() => setGoalEdit(false)} className="px-3 py-2 bg-[#243050] rounded-xl text-[#aaa] text-xs select-none">إلغاء</button>
            </div>
          )}
        </div>
      </div>

      {/* Emergency card */}
      <div className="rounded-2xl p-5 mb-3" style={{ background: 'linear-gradient(135deg,#1a1a35,#1e1e4a)' }}>
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xl">{gw('emergency').icon}</span>
          <div className="text-sm font-bold text-purple-400">{gw('emergency').name}</div>
        </div>
        <div className="text-5xl font-black text-purple-400">{emergency.toLocaleString()}</div>
        <div className="text-sm text-[#aaa] mt-1">صندوق الطوارئ • {sym}</div>
        <button
          onClick={() => setShowReturn(true)}
          className="w-full mt-4 py-3 rounded-xl text-purple-300 text-sm font-bold select-none"
          style={{ background: 'rgba(109,40,217,0.2)', border: '1px solid rgba(109,40,217,0.4)' }}
        >
          ↩️ إرجاع مبلغ من الطوارئ
        </button>
      </div>

      {/* Projections */}
      <div className="bg-[#1a2035] rounded-2xl p-4 mb-3">
        <div className="text-xs text-[#aaa] mb-3">📈 توقعات الادخار</div>
        {[
          { label: 'ادخار سنوي (× 12)', val: monthly, color: '#4ade80' },
          { label: 'توقع المكافآت (× 8)', val: bonusProj, color: '#fbbf24' },
          { label: 'الإجمالي المتوقع', val: totalProj, color: '#a78bfa', bold: true },
        ].map((r, i) => (
          <div key={i} className={`flex justify-between py-3 ${i < 2 ? 'border-b border-[#243050]' : ''}`}>
            <span className={`text-sm ${r.bold ? 'text-white font-bold' : 'text-[#aaa]'}`}>{r.label}</span>
            <span className={`font-black text-sm ${r.bold ? 'text-lg' : ''}`} style={{ color: r.color }}>
              {r.val.toLocaleString()} {sym}
            </span>
          </div>
        ))}
      </div>

      {/* Month History */}
      <div className="bg-[#1a2035] rounded-2xl p-4">
        <div className="text-xs text-[#aaa] mb-3">🗂️ سجل الأشهر</div>
        {!data.monthHistory?.length ? (
          <div className="text-center text-[#666] py-6">لا توجد أشهر مسجلة بعد</div>
        ) : [...data.monthHistory].reverse().map((m, i) => (
          <div key={i} className="bg-[#243050] rounded-xl p-4 mb-2">
            <div className="text-purple-400 font-bold text-sm mb-2">📅 {m.monthName}</div>
            {[
              { label: 'الراتب', val: m.salary.toLocaleString(), color: '#60a5fa' },
              { label: 'المصاريف', val: m.totalExpenses.toFixed(2), color: '#f87171' },
              { label: 'المتبقي', val: m.remaining.toFixed(2), color: m.remaining >= 0 ? '#4ade80' : '#f87171' },
              { label: 'العمليات', val: m.expCount + ' عملية', color: '#a78bfa' },
            ].map((r, j) => (
              <div key={j} className="flex justify-between text-xs py-1 border-b border-[#334] last:border-0">
                <span className="text-[#aaa]">{r.label}</span>
                <span className="font-bold" style={{ color: r.color }}>{r.val}{typeof m.salary === 'number' && j < 3 ? ' ' + sym : ''}</span>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Return modal */}
      {showReturn && (
        <div className="fixed inset-0 bg-black/70 z-[300] flex items-end" onClick={e => e.target === e.currentTarget && setShowReturn(false)}>
          <div className="bg-[#1a2035] rounded-t-3xl p-5 w-full">
            <div className="w-10 h-1 bg-[#444] rounded-full mx-auto mb-4" />
            <div className="text-xl font-black text-center mb-4">↩️ إرجاع من الطوارئ</div>
            <div className="text-center text-xs text-[#666] mb-4">رصيد الطوارئ: <span className="text-purple-400 font-bold">{emergency.toLocaleString()} {sym}</span></div>

            <div className="text-xs text-[#aaa] mb-2">إرجاع إلى</div>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {(['wahda','naqdw','shamal'] as const).map(k => (
                <button key={k} onClick={() => setRetWal(k)}
                  className={`py-3 rounded-xl text-xs font-bold text-center select-none border-2 ${retWal === k ? 'border-purple-500 bg-purple-900/30' : 'border-transparent bg-[#243050] text-[#aaa]'}`}>
                  {gw(k).icon}<br />{gw(k).name}
                </button>
              ))}
            </div>

            <input value={retAmt} onChange={e => setRetAmt(e.target.value)} type="number" placeholder="0"
              className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-lg text-center outline-none focus:border-purple-500 mb-4" />

            <div className="flex gap-3">
              <button onClick={doReturn} className="flex-1 py-3 bg-gradient-to-r from-purple-700 to-purple-600 rounded-2xl text-white font-bold select-none">✅ إرجاع</button>
              <button onClick={() => setShowReturn(false)} className="py-3 px-6 bg-[#243050] rounded-2xl text-[#aaa] select-none">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
