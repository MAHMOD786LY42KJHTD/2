import { useState } from 'react';
import { AppData } from '../types';
import { CAT_ICONS } from '../constants';
import ConfirmModal from '../components/ConfirmModal';

interface Props {
  data: AppData;
  setData: (d: AppData) => void;
  showToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  modalOpen: boolean;
  setModalOpen: (v: boolean) => void;
}

const CATS = ['أكل','مواصلات','تسوق','صحة','ترفيه','فواتير','تعليم','ملابس','منزل','اتصالات','رياضة','سفر','هدايا','ادخار','طفل','أخرى'];
const wColors: Record<string, string> = { wahda: '#60a5fa', naqdw: '#fbbf24', emergency: '#a78bfa', shamal: '#4ade80' };

export default function ExpensesPage({ data, setData, showToast, modalOpen, setModalOpen }: Props) {
  const [selCat, setSelCat] = useState('أكل');
  const [selWal, setSelWal] = useState<'wahda'|'naqdw'|'emergency'|'shamal'>('wahda');
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [filter, setFilter] = useState('all');
  const [confirm, setConfirm] = useState<{ open: boolean; idx: number }>({ open: false, idx: -1 });

  const sym = data.currencySymbol;
  const gw = (k: string) => data.walletNames[k as keyof typeof data.walletNames];

  const saveExpense = () => {
    const amt = parseFloat(amount) || 0;
    if (amt <= 0) { showToast('أدخل مبلغاً صحيحاً للخصم', 'error'); return; }
    if (data.wallets[selWal] < amt) { showToast('الرصيد غير كافٍ في ' + gw(selWal).name, 'error'); return; }
    const newW = { ...data.wallets };
    newW[selWal] -= amt;
    const newExp = [...data.expenses, { id: Date.now().toString(), amount: amt, cat: selCat, desc, wallet: selWal as any, date: new Date().toISOString() }];
    setData({ ...data, wallets: newW, expenses: newExp });
    setAmount(''); setDesc('');
    setModalOpen(false);
    showToast('تم إضافة المصروف بنجاح ✅', 'success');
  };

  const deleteExpense = (i: number) => {
    const e = data.expenses[i];
    const newW = { ...data.wallets };
    newW[e.wallet] += e.amount;
    const newExp = [...data.expenses];
    newExp.splice(i, 1);
    setData({ ...data, wallets: newW, expenses: newExp });
    showToast('تم حذف المصروف وإرجاع المبلغ للمحفظة', 'info');
  };

  const filtered = filter === 'all' ? [...data.expenses].reverse() : [...data.expenses].filter(e => e.cat === filter).reverse();
  const cats = ['all', ...CATS];

  return (
    <div className="pb-36">
      <div className="px-3 pt-3 pb-2">
        <div className="text-lg font-black text-white mb-3">📋 سجل المصاريف</div>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {cats.map(c => (
            <button key={c} onClick={() => setFilter(c)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold select-none ${filter === c ? 'bg-purple-700 text-white' : 'bg-[#243050] text-[#aaa]'}`}>
              {c === 'all' ? 'الكل' : (CAT_ICONS[c] || '') + ' ' + c}
            </button>
          ))}
        </div>
      </div>

      <div className="px-3">
        {filtered.length === 0 ? (
          <div className="text-center text-[#666] py-16">
            <div className="text-5xl mb-4">📭</div>
            <div>لا توجد مصاريف بعد</div>
          </div>
        ) : filtered.map((e, ri) => {
          const origIdx = data.expenses.length - 1 - ri;
          const wn = gw(e.wallet);
          return (
            <div key={e.id || ri} className="bg-[#1a2035] rounded-2xl p-4 mb-2 flex justify-between items-center">
              <div className="flex-1 min-w-0">
                <div className="text-xs text-[#aaa]">{CAT_ICONS[e.cat] || '📦'} {e.cat}</div>
                <div className="text-base font-bold text-white truncate">{e.desc || '—'}</div>
                <div className="text-[10px] text-[#666]">{new Date(e.date).toLocaleDateString('ar-LY')}</div>
              </div>
              <div className="flex items-center gap-2 mr-3">
                <div className="text-left">
                  <div className="text-lg font-black text-red-400">- {e.amount.toFixed(2)} {sym}</div>
                  <div className="text-[10px] whitespace-nowrap" style={{ color: wColors[e.wallet] }}>{wn?.icon} {wn?.name}</div>
                </div>
                <button onClick={() => setConfirm({ open: true, idx: origIdx })}
                  className="bg-red-900 rounded-xl p-2 text-red-400 text-base select-none flex-shrink-0">🗑️</button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add expense modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/70 z-[300] flex items-end" onClick={e => e.target === e.currentTarget && setModalOpen(false)}>
          <div className="bg-[#1a2035] rounded-t-3xl p-5 w-full max-h-[95vh] overflow-y-auto">
            <div className="w-10 h-1 bg-[#444] rounded-full mx-auto mb-4" />
            <div className="text-xl font-black text-center mb-4">➕ مصروف جديد</div>

            <div className="text-xs text-[#aaa] mb-2">الفئة</div>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {CATS.map(c => (
                <button key={c} onClick={() => setSelCat(c)}
                  className={`py-3 rounded-xl text-center select-none border-2 ${selCat === c ? 'border-purple-500 bg-purple-900/30' : 'border-transparent bg-[#243050]'}`}>
                  <div className="text-2xl">{CAT_ICONS[c] || '📦'}</div>
                  <div className="text-[10px] text-[#aaa] mt-1">{c}</div>
                </button>
              ))}
            </div>

            <div className="text-xs text-[#aaa] mb-2">المبلغ</div>
            <input value={amount} onChange={e => setAmount(e.target.value)} type="number" placeholder="0.00"
              className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-xl text-center outline-none focus:border-purple-500 mb-3" />

            <div className="text-xs text-[#aaa] mb-2">الوصف (اختياري)</div>
            <input value={desc} onChange={e => setDesc(e.target.value)} type="text" placeholder="ماذا اشتريت؟"
              className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-sm outline-none focus:border-purple-500 mb-3" />

            <div className="text-xs text-[#aaa] mb-2">الدفع من</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              {(['wahda','naqdw','emergency','shamal'] as const).map(k => (
                <button key={k} onClick={() => setSelWal(k)}
                  className={`py-3 rounded-xl text-xs font-bold text-center select-none border-2 ${selWal === k ? 'border-purple-500 bg-purple-900/30' : 'border-transparent bg-[#243050] text-[#aaa]'}`}>
                  <span className="text-xl">{gw(k).icon}</span>
                  <div>{gw(k).name}</div>
                  <div className="text-[10px] text-[#666] mt-1">{data.wallets[k].toLocaleString()} {sym}</div>
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <button onClick={saveExpense} className="flex-1 py-4 bg-gradient-to-r from-purple-700 to-purple-600 rounded-2xl text-white font-bold select-none">✅ إضافة</button>
              <button onClick={() => setModalOpen(false)} className="flex-1 py-4 bg-[#243050] rounded-2xl text-[#aaa] font-bold select-none">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal open={confirm.open} icon="🗑️" title="حذف المصروف"
        message="هل أنت متأكد؟ سيتم إرجاع المبلغ للمحفظة."
        onConfirm={() => { deleteExpense(confirm.idx); setConfirm({ open: false, idx: -1 }); }}
        onCancel={() => setConfirm({ open: false, idx: -1 })}
      />
    </div>
  );
}
