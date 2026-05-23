import { useState } from 'react';
import { AppData } from '../types';
import { MONTHS } from '../constants';

interface Props {
  data: AppData;
  setData: (d: AppData) => void;
  showToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  onOpenExpense?: () => void;
}

const wKeys = ['wahda', 'naqdw', 'emergency', 'shamal'] as const;
const wColors: Record<string, string> = {
  wahda: '#60a5fa', naqdw: '#fbbf24', emergency: '#a78bfa', shamal: '#4ade80'
};
const wBar: Record<string, string> = {
  wahda: 'bg-blue-400', naqdw: 'bg-yellow-400', emergency: 'bg-purple-400', shamal: 'bg-green-400'
};

export default function HomePage({ data, setData, showToast }: Props) {
  const [showSalaryModal, setShowSalaryModal] = useState(false);
  const [showBonusModal, setShowBonusModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showCloseMonth, setShowCloseMonth] = useState(false);

  const [salTotal, setSalTotal] = useState('');
  const [salDist, setSalDist] = useState({ wahda: '', shamal: '', naqdw: '', emergency: '' });
  const [budgetLimit, setBudgetLimit] = useState('');

  const [bonTotal, setBonTotal] = useState('');
  const [bonDist, setBonDist] = useState({ wahda: '', shamal: '', naqdw: '', emergency: '' });

  const [trFrom, setTrFrom] = useState<typeof wKeys[number]>('wahda');
  const [trTo, setTrTo] = useState<typeof wKeys[number]>('naqdw');
  const [trAmount, setTrAmount] = useState('');
  const [trNote, setTrNote] = useState('');

  const [pendingClose, setPendingClose] = useState<any>(null);

  const sym = data.currencySymbol;
  const gw = (k: string) => data.walletNames[k as keyof typeof data.walletNames];

  const now = new Date();
  const dateStr = now.toLocaleDateString('ar-LY', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const monthStr = MONTHS[now.getMonth()] + ' ' + now.getFullYear();

  const getMonthExp = () => {
    const n = new Date();
    return data.expenses.filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
    });
  };

  const todayExp = data.expenses.filter(e => new Date(e.date).toDateString() === now.toDateString());
  const monthExp = getMonthExp();
  const todayTotal = todayExp.reduce((s, e) => s + e.amount, 0);
  const monthTotal = monthExp.reduce((s, e) => s + e.amount, 0);

  const salSum = Object.values(salDist).reduce((s, v) => s + (parseFloat(v) || 0), 0);
  const salRem = (parseFloat(salTotal) || 0) - salSum;
  const salIsValid = salRem === 0 && parseFloat(salTotal) > 0;

  const bonSum = Object.values(bonDist).reduce((s, v) => s + (parseFloat(v) || 0), 0);
  const bonRem = (parseFloat(bonTotal) || 0) - bonSum;
  const bonIsValid = bonRem === 0 && parseFloat(bonTotal) > 0;

  const checkNewMonth = (newSal: number, dist: Record<string, number>, bLimit: number): boolean => {
    if (data.salary > 0 && data.expenses.length > 0) {
      const mE = getMonthExp();
      const totE = mE.reduce((s, e) => s + e.amount, 0);
      const pm = MONTHS[now.getMonth() === 0 ? 11 : now.getMonth() - 1];
      const py = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
      const catBreak: Record<string, number> = {};
      const walBreak: Record<string, number> = {};
      mE.forEach(e => {
        catBreak[e.cat] = (catBreak[e.cat] || 0) + e.amount;
        walBreak[e.wallet] = (walBreak[e.wallet] || 0) + e.amount;
      });
      setPendingClose({ newSal, dist, bLimit, monthName: pm + ' ' + py, salary: data.salary, totalExpenses: totE, remaining: data.salary - totE, expCount: mE.length, categoryBreakdown: catBreak, walletBreakdown: walBreak });
      setShowSalaryModal(false);
      setShowCloseMonth(true);
      return true;
    }
    return false;
  };

  const confirmCloseMonth = () => {
    if (!pendingClose) return;
    const p = pendingClose;
    const newHistory = { monthName: p.monthName, salary: p.salary, totalExpenses: p.totalExpenses, remaining: p.remaining, expCount: p.expCount, date: new Date().toISOString(), categoryBreakdown: p.categoryBreakdown, walletBreakdown: p.walletBreakdown, budgetLimit: data.budgetLimit };
    const newW = { ...data.wallets };
    Object.keys(p.dist).forEach(k => { newW[k as keyof typeof newW] += p.dist[k] || 0; });
    const newLim = { ...data.limits };
    Object.keys(p.dist).forEach(k => { newLim[k as keyof typeof newLim] = Math.max(newLim[k as keyof typeof newLim], p.dist[k] || 0); });
    setData({ ...data, expenses: [], salary: p.newSal, bonus: 0, budgetLimit: p.bLimit, wallets: newW, limits: newLim, monthHistory: [...(data.monthHistory || []), newHistory] });
    setPendingClose(null);
    setShowCloseMonth(false);
    showToast('تم إقفال الشهر وتوزيع الراتب الجديد بنجاح 🎉', 'success');
  };

  const saveSalary = () => {
    if (!salIsValid) return;
    const w = parseFloat(salDist.wahda) || 0;
    const s = parseFloat(salDist.shamal) || 0;
    const n = parseFloat(salDist.naqdw) || 0;
    const em = parseFloat(salDist.emergency) || 0;
    const t = parseFloat(salTotal)!;
    const bLimit = parseFloat(budgetLimit) || 0;
    if (checkNewMonth(t, { wahda: w, shamal: s, naqdw: n, emergency: em }, bLimit)) return;
    const newW = { ...data.wallets, wahda: data.wallets.wahda + w, shamal: data.wallets.shamal + s, naqdw: data.wallets.naqdw + n, emergency: data.wallets.emergency + em };
    const newLim = { ...data.limits };
    newLim.wahda = Math.max(newLim.wahda, w); newLim.shamal = Math.max(newLim.shamal, s); newLim.naqdw = Math.max(newLim.naqdw, n); newLim.emergency = Math.max(newLim.emergency, em);
    setData({ ...data, salary: t, wallets: newW, limits: newLim, budgetLimit: bLimit });
    setSalTotal(''); setSalDist({ wahda: '', shamal: '', naqdw: '', emergency: '' }); setBudgetLimit('');
    setShowSalaryModal(false);
    showToast('تم إدراج الراتب وتوزيعه ✅', 'success');
  };

  const saveBonus = () => {
    if (!bonIsValid) return;
    const t = parseFloat(bonTotal)!;
    const newW = { ...data.wallets };
    (Object.keys(bonDist) as Array<keyof typeof newW>).forEach(k => { newW[k] += parseFloat(bonDist[k]) || 0; });
    setData({ ...data, wallets: newW, bonus: data.bonus + t });
    setBonTotal(''); setBonDist({ wahda: '', shamal: '', naqdw: '', emergency: '' });
    setShowBonusModal(false);
    showToast('تم إدراج المكافأة ✅', 'success');
  };

  const saveTransfer = () => {
    const amt = parseFloat(trAmount) || 0;
    if (amt <= 0) { showToast('أدخل مبلغ التحويل', 'error'); return; }
    if (trFrom === trTo) { showToast('لا يمكن التحويل لنفس المحفظة', 'error'); return; }
    if (data.wallets[trFrom] < amt) { showToast('رصيد غير كافٍ في ' + gw(trFrom).name, 'error'); return; }
    const newW = { ...data.wallets }; newW[trFrom] -= amt; newW[trTo] += amt;
    setData({ ...data, wallets: newW, transfers: [...data.transfers, { id: Date.now().toString(), from: trFrom, to: trTo, amount: amt, note: trNote, date: new Date().toISOString() }] });
    setTrAmount(''); setTrNote('');
    setShowTransferModal(false);
    showToast(`تم التحويل من ${gw(trFrom).name} إلى ${gw(trTo).name} ✅`, 'success');
  };

  return (
    <div className="pb-36">
      {/* Dev credit */}
      <div className="px-3 pt-2">
        <div className="text-[10px] text-[#444] text-center">Developed with Precision by Mahmoud</div>
      </div>

      {/* Main header - no redundant buttons */}
      <div className="flex items-center justify-center px-3 py-3">
        <div className="text-center">
          <div className="text-xs text-[#666] tracking-widest">✦ MY BUDGET ✦</div>
          <div className="flex items-center justify-center gap-1 mt-1">
            <span className="text-lg">💼</span>
            <span className="text-sm font-bold text-white">ميزانيتي</span>
          </div>
        </div>
      </div>

      {/* Date & Month row */}
      <div className="flex justify-between items-center px-3 py-2">
        <div className="flex items-center gap-1 text-xs text-[#aaa]">
          <span>🗓️</span>
          <span>اليوم: {dateStr}</span>
        </div>
        <div className="flex items-center gap-1 text-xs text-purple-400 font-bold">
          <span>📅</span>
          <span>{monthStr}</span>
        </div>
      </div>

      {/* ===== Premium Daily Summary ===== */}
      <div className="px-3 mb-3">
        <div className="bg-[#1a2035] rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg">📋</span>
            <span className="text-sm font-bold text-white">ملخص اليوم</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-[#243050] rounded-xl p-3 text-center">
              <div className="text-xl font-black" style={{ color: '#a78bfa' }}>{todayExp.length}</div>
              <div className="text-[10px] text-[#aaa] mt-0.5">عملية</div>
            </div>
            <div className="bg-[#243050] rounded-xl p-3 text-center">
              <div className="text-xl font-black" style={{ color: '#f87171' }}>{todayTotal.toFixed(0)}</div>
              <div className="text-[10px] text-[#aaa] mt-0.5">مصاريف اليوم {sym}</div>
            </div>
            <div className="bg-[#243050] rounded-xl p-3 text-center">
              <div className="text-xl font-black" style={{ color: '#fbbf24' }}>{monthTotal.toFixed(0)}</div>
              <div className="text-[10px] text-[#aaa] mt-0.5">مصاريف الشهر {sym}</div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== SALARY CARD ===== */}
      <div className="px-3 mb-3">
        <div className="bg-[#1a2035] rounded-2xl p-4 cursor-pointer select-none" onClick={() => setShowSalaryModal(true)}>
          <div className="text-xs text-[#aaa] mb-1">💰 الراتب الشهري</div>
          <div className="text-3xl font-black text-white">{data.salary.toLocaleString()} {sym}</div>
          {data.budgetLimit > 0 && (
            <div className="mt-2 text-xs text-[#aaa]">
              الميزانية المحددة: <span className="font-bold text-white">{data.budgetLimit.toLocaleString()} {sym}</span>
              <span className="mr-2" style={{ color: monthTotal > data.budgetLimit ? '#f87171' : '#4ade80' }}>
                {monthTotal > data.budgetLimit ? '⚠️ تجاوزت' : '✅ ضمن الحد'}
              </span>
            </div>
          )}
          <div className="text-[10px] text-[#555] mt-2">اضغط للإضافة أو التوزيع</div>
        </div>
      </div>

      {/* ===== BONUS CARD ===== */}
      <div className="px-3 mb-3">
        <div className="bg-[#1a2035] rounded-2xl p-4 cursor-pointer select-none" onClick={() => setShowBonusModal(true)}>
          <div className="text-xs text-[#aaa] mb-1">🎁 المكافأة الإضافية</div>
          <div className="text-2xl font-black text-yellow-400">{data.bonus.toLocaleString()} {sym}</div>
        </div>
      </div>

      {/* ===== DISTRIBUTION GRID ===== */}
      <div className="px-3 mb-3">
        <div className="text-xs text-[#aaa] mb-2 font-bold">📊 توزيع الراتب</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {wKeys.map(k => {
            const wn = gw(k);
            return (
              <div key={k} className="bg-[#1a2035] rounded-xl p-3 text-center">
                <div className="text-xl mb-1">{wn.icon}</div>
                <div className="text-[10px] text-[#aaa] leading-tight">{wn.name}</div>
                <div className="text-sm font-black text-white mt-1">{data.wallets[k].toLocaleString()}</div>
                <div className="text-[10px] text-[#666]">{sym}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ===== WALLETS BALANCE ===== */}
      <div className="px-3 mb-3">
        <div className="text-xs text-[#aaa] mb-2 font-bold">👜 رصيد المحافظ</div>
        {wKeys.map(k => {
          const wn = gw(k);
          const bal = data.wallets[k];
          const lim = data.limits[k] || 1;
          const pct = Math.min(100, (bal / lim) * 100);
          return (
            <div key={k} className="bg-[#1a2035] rounded-2xl p-4 mb-2">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-lg font-black" style={{ color: wColors[k] }}>{bal.toLocaleString()} <span className="text-xs text-[#666]">{sym}</span></div>
                  <div className="text-xs mt-1">
                    <span className="text-white font-bold">{wn.icon} {wn.name}</span>
                    <span className="text-[#666] block">{wn.desc}</span>
                  </div>
                </div>
              </div>
              <div className="mt-2 h-1.5 bg-[#243050] rounded-full overflow-hidden">
                <div className={`h-full ${wBar[k]} rounded-full transition-all duration-500`} style={{ width: pct + '%' }} />
              </div>
              <div className="text-[10px] text-[#555] mt-1">من {lim.toLocaleString()} {sym}</div>
            </div>
          );
        })}
      </div>

      {/* ===== TRANSFER BUTTON ===== */}
      <div className="px-3 mb-3">
        <button onClick={() => setShowTransferModal(true)}
          className="w-full py-3 bg-[#1a2035] rounded-2xl text-purple-400 font-bold text-sm border border-[#334] select-none">
          ↔️ تحويل بين المحافظ
        </button>
      </div>

      {/* ===== SALARY MODAL ===== */}
      {showSalaryModal && (
        <div className="fixed inset-0 bg-black/70 z-[300] flex items-end" onClick={e => e.target === e.currentTarget && setShowSalaryModal(false)}>
          <div className="bg-[#1a2035] rounded-t-3xl p-5 w-full max-h-[95vh] overflow-y-auto">
            <div className="w-10 h-1 bg-[#444] rounded-full mx-auto mb-4" />
            <div className="text-xl font-black text-center mb-4">💰 إدراج الراتب وتوزيعه</div>

            <div className="text-xs text-[#aaa] mb-2">إجمالي الراتب</div>
            <input value={salTotal} onChange={e => setSalTotal(e.target.value)} type="number" placeholder="0"
              className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-lg text-center outline-none focus:border-purple-500 mb-3" />

            <div className="text-xs text-purple-400 mb-2">🎯 الميزانية المقدرة (اختياري)</div>
            <input value={budgetLimit} onChange={e => setBudgetLimit(e.target.value)} type="number" placeholder="0"
              className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-sm text-center outline-none focus:border-purple-500 mb-3" />

            <div className="text-xs text-[#aaa] mb-2">توزيع على المحافظ</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {wKeys.map(k => (
                <div key={k} className="flex items-center gap-2 bg-[#243050] rounded-xl p-3">
                  <span className="text-lg">{gw(k).icon}</span>
                  <span className="text-xs text-[#aaa] min-w-[60px]">{gw(k).name}</span>
                  <input value={salDist[k]} onChange={e => setSalDist(p => ({ ...p, [k]: e.target.value }))} type="number" placeholder="0"
                    className="flex-1 bg-[#1a2035] border border-[#334] rounded-lg p-2.5 text-white text-center outline-none focus:border-purple-500 min-w-0" />
                </div>
              ))}
            </div>

            {parseFloat(salTotal) > 0 && (
              <div className="bg-[#243050] rounded-xl p-3 mt-3 space-y-1 text-xs">
                <div className="flex justify-between"><span className="text-[#aaa]">إجمالي الراتب</span><span className="text-white font-bold">{salTotal} {sym}</span></div>
                <div className="flex justify-between"><span className="text-[#aaa]">مجموع التوزيع</span><span className="text-white font-bold">{salSum.toFixed(0)} {sym}</span></div>
                <div className="flex justify-between"><span className="text-[#aaa]">المتبقي</span>
                  <span className={`font-bold ${salRem === 0 ? 'text-green-400' : salRem > 0 ? 'text-yellow-400' : 'text-red-400'}`}>
                    {salRem === 0 ? '✅ مكتمل' : `${salRem.toFixed(0)} ${sym}`}
                  </span>
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-4">
              <button onClick={saveSalary} disabled={!salIsValid}
                className={`flex-1 py-4 rounded-2xl font-bold select-none ${salIsValid ? 'bg-gradient-to-r from-purple-700 to-purple-600 text-white' : 'bg-[#334] text-[#555]'}`}>
                ✅ توزيع الراتب
              </button>
              <button onClick={() => setShowSalaryModal(false)} className="py-4 px-5 bg-[#243050] rounded-2xl text-[#aaa] select-none">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== BONUS MODAL ===== */}
      {showBonusModal && (
        <div className="fixed inset-0 bg-black/70 z-[300] flex items-end" onClick={e => e.target === e.currentTarget && setShowBonusModal(false)}>
          <div className="bg-[#1a2035] rounded-t-3xl p-5 w-full max-h-[95vh] overflow-y-auto">
            <div className="w-10 h-1 bg-[#444] rounded-full mx-auto mb-4" />
            <div className="text-xl font-black text-center mb-4">🎁 إدراج المكافأة</div>
            <div className="text-xs text-[#aaa] mb-2">إجمالي المكافأة</div>
            <input value={bonTotal} onChange={e => setBonTotal(e.target.value)} type="number" placeholder="0"
              className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-lg text-center outline-none focus:border-purple-500 mb-3" />
            <div className="text-xs text-[#aaa] mb-2">توزيع على المحافظ</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {wKeys.map(k => (
                <div key={k} className="flex items-center gap-2 bg-[#243050] rounded-xl p-3">
                  <span className="text-lg">{gw(k).icon}</span>
                  <span className="text-xs text-[#aaa] min-w-[60px]">{gw(k).name}</span>
                  <input value={bonDist[k]} onChange={e => setBonDist(p => ({ ...p, [k]: e.target.value }))} type="number" placeholder="0"
                    className="flex-1 bg-[#1a2035] border border-[#334] rounded-lg p-2.5 text-white text-center outline-none focus:border-purple-500 min-w-0" />
                </div>
              ))}
            </div>
            {parseFloat(bonTotal) > 0 && (
              <div className="text-xs mt-3 text-center bg-[#243050] rounded-xl p-2">
                المتبقي: <span className={`font-bold ${bonRem === 0 ? 'text-green-400' : bonRem > 0 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {bonRem === 0 ? '✅ مكتمل' : `${bonRem.toFixed(0)} ${sym}`}
                </span>
              </div>
            )}
            <div className="flex gap-3 mt-4">
              <button onClick={saveBonus} disabled={!bonIsValid}
                className={`flex-1 py-4 rounded-2xl font-bold select-none ${bonIsValid ? 'bg-gradient-to-r from-yellow-700 to-yellow-600 text-white' : 'bg-[#334] text-[#555]'}`}>
                ✅ إضافة المكافأة
              </button>
              <button onClick={() => setShowBonusModal(false)} className="py-4 px-5 bg-[#243050] rounded-2xl text-[#aaa] select-none">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== TRANSFER MODAL ===== */}
      {showTransferModal && (
        <div className="fixed inset-0 bg-black/70 z-[300] flex items-end" onClick={e => e.target === e.currentTarget && setShowTransferModal(false)}>
          <div className="bg-[#1a2035] rounded-t-3xl p-5 w-full max-h-[95vh] overflow-y-auto">
            <div className="w-10 h-1 bg-[#444] rounded-full mx-auto mb-4" />
            <div className="text-xl font-black text-center mb-2">↔️ تحويل بين المحافظ</div>
            <div className="text-[10px] text-[#666] text-center mb-4">التحويل لا يؤثر على الميزانية</div>

            <div className="text-xs text-[#aaa] mb-2">من محفظة</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
              {wKeys.map(k => (
                <button key={k} onClick={() => setTrFrom(k)}
                  className={`py-2 px-3 rounded-xl text-right select-none border-2 ${trFrom === k ? 'border-red-500 bg-red-900/30' : 'border-transparent bg-[#243050]'}`}>
                  <span className="text-lg ml-1">{gw(k).icon}</span>
                  <span className="text-sm text-white">{gw(k).name}</span>
                </button>
              ))}
            </div>

            <div className="text-xs text-[#aaa] mb-2">إلى محفظة</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
              {wKeys.map(k => (
                <button key={k} onClick={() => setTrTo(k)}
                  className={`py-2 px-3 rounded-xl text-right select-none border-2 ${trTo === k ? 'border-green-500 bg-green-900/30' : 'border-transparent bg-[#243050]'}`}>
                  <span className="text-lg ml-1">{gw(k).icon}</span>
                  <span className="text-sm text-white">{gw(k).name}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-center gap-3 my-3 text-sm">
              <span className="text-white font-bold">{gw(trFrom).icon} {gw(trFrom).name}</span>
              <span className="text-purple-400 text-xl">→</span>
              <span className="text-white font-bold">{gw(trTo).icon} {gw(trTo).name}</span>
            </div>

            <div className="text-xs text-[#aaa] mb-2">المبلغ</div>
            <input value={trAmount} onChange={e => setTrAmount(e.target.value)} type="number" placeholder="0"
              className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-lg text-center outline-none focus:border-purple-500 mb-3" />
            <div className="text-xs text-[#aaa] mb-2">ملاحظة (اختياري)</div>
            <input value={trNote} onChange={e => setTrNote(e.target.value)} type="text" placeholder="سبب التحويل..."
              className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-sm outline-none focus:border-purple-500 mb-4" />
            <div className="flex gap-3">
              <button onClick={saveTransfer} className="flex-1 py-4 bg-gradient-to-r from-purple-700 to-purple-600 rounded-2xl text-white font-bold select-none">✅ تحويل</button>
              <button onClick={() => setShowTransferModal(false)} className="py-4 px-5 bg-[#243050] rounded-2xl text-[#aaa] select-none">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== CLOSE MONTH MODAL ===== */}
      {showCloseMonth && pendingClose && (
        <div className="fixed inset-0 bg-black/80 z-[400] flex items-end justify-center">
          <div className="bg-[#1a2035] rounded-t-3xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-5">
              <div className="w-10 h-1 bg-[#444] rounded-full mx-auto mb-4" />
              <div className="text-center text-5xl mb-2">📊</div>
              <div className="text-xl font-black text-center mb-1">تقرير إقفال الشهر</div>
              <div className="text-sm text-purple-400 text-center mb-4">{pendingClose.monthName}</div>
              <div className="bg-[#243050] rounded-xl p-4 mb-3">
                <div className="text-xs text-[#aaa] mb-3">💰 الوضع المالي</div>
                {[
                  { label: 'الراتب', val: pendingClose.salary, color: '#60a5fa' },
                  { label: 'إجمالي المصاريف', val: pendingClose.totalExpenses.toFixed(2), color: '#f87171' },
                  { label: 'المتبقي', val: pendingClose.remaining.toFixed(2), color: pendingClose.remaining >= 0 ? '#4ade80' : '#f87171' },
                  { label: 'عدد العمليات', val: pendingClose.expCount + ' عملية', color: '#a78bfa' },
                ].map((r, i) => (
                  <div key={i} className="flex justify-between py-2 border-b border-[#334] last:border-0">
                    <span className="text-[#aaa] text-sm">{r.label}</span>
                    <span className="font-bold text-sm" style={{ color: r.color }}>{r.val} {typeof r.val === 'number' ? sym : ''}</span>
                  </div>
                ))}
              </div>
              {Object.keys(pendingClose.categoryBreakdown).length > 0 && (
                <div className="bg-[#243050] rounded-xl p-4 mb-3">
                  <div className="text-xs text-[#aaa] mb-3">🏷️ تفصيل المصاريف بالفئات</div>
                  {Object.entries(pendingClose.categoryBreakdown).sort(([, a], [, b]) => (b as number) - (a as number)).map(([cat, amt]: [string, any]) => {
                    const p = pendingClose.totalExpenses > 0 ? (amt / pendingClose.totalExpenses) * 100 : 0;
                    return (<div key={cat} className="flex justify-between py-2 border-b border-[#334] last:border-0"><span className="text-sm text-white">{cat}</span><span className="text-xs font-bold" style={{ color: '#f87171' }}>{amt.toFixed(2)} {sym} ({p.toFixed(1)}%)</span></div>);
                  })}
                </div>
              )}
              {Object.keys(pendingClose.walletBreakdown).length > 0 && (
                <div className="bg-[#243050] rounded-xl p-4 mb-3">
                  <div className="text-xs text-[#aaa] mb-3">👜 الإنفاق بالمحفظة</div>
                  {Object.entries(pendingClose.walletBreakdown).sort(([, a], [, b]) => (b as number) - (a as number)).map(([wal, amt]: [string, any]) => {
                    const wn = gw(wal);
                    return (<div key={wal} className="flex justify-between py-2 border-b border-[#334] last:border-0"><span className="text-sm text-white">{wn?.icon} {wn?.name || wal}</span><span className="text-xs font-bold text-[#f87171]">{amt.toFixed(2)} {sym}</span></div>);
                  })}
                </div>
              )}
              <div className="flex gap-3 mt-4">
                <button onClick={confirmCloseMonth} className="flex-1 py-4 bg-gradient-to-r from-purple-700 to-purple-600 rounded-2xl text-white font-bold select-none">✅ تأكيد وإقفال الشهر</button>
                <button onClick={() => { setShowCloseMonth(false); setPendingClose(null); }} className="py-4 px-5 bg-[#243050] rounded-2xl text-[#aaa] select-none">إلغاء</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
