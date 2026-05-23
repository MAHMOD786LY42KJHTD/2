import { useState } from 'react';
import { CURRENCIES, DEFAULT_WALLET_NAMES } from '../constants';
import { AppData } from '../types';

interface Props {
  onDone: (data: Partial<AppData>) => void;
}

export default function OnboardingModal({ onDone }: Props) {
  const [step, setStep] = useState(0);
  const [currency, setCurrency] = useState('LYD');
  const [currencySymbol, setCurrencySymbol] = useState('د.ل');
  const [walletNames, setWalletNames] = useState({ ...DEFAULT_WALLET_NAMES });
  const [savingsGoal, setSavingsGoal] = useState('6000');

  const useDefaults = () => {
    onDone({
      currency: 'LYD',
      currencySymbol: 'د.ل',
      walletNames: { ...DEFAULT_WALLET_NAMES },
      savingsGoal: 6000,
      isFirstTime: false,
    });
  };

  const handleCurrencyChange = (code: string) => {
    const c = CURRENCIES.find(x => x.code === code);
    if (c) { setCurrency(c.code); setCurrencySymbol(c.symbol); }
  };

  const updateWallet = (key: keyof typeof walletNames, field: 'name' | 'icon' | 'desc', value: string) => {
    setWalletNames(prev => ({ ...prev, [key]: { ...prev[key], [field]: value } }));
  };

  const handleDone = () => {
    onDone({
      currency,
      currencySymbol,
      walletNames,
      savingsGoal: parseFloat(savingsGoal) || 6000,
      isFirstTime: false,
    });
  };

  const walletKeys: Array<keyof typeof walletNames> = ['wahda', 'naqdw', 'emergency', 'shamal'];

  return (
    <div className="fixed inset-0 bg-black/90 z-[9999] flex items-end justify-center">
      <div className="bg-[#1a2035] rounded-t-3xl w-full max-w-md max-h-[95vh] overflow-y-auto">
        <div className="w-10 h-1 bg-[#444] rounded-full mx-auto mt-4 mb-4" />

        {/* Header */}
        <div className="p-6 text-center border-b border-[#243050]">
          <div className="text-5xl mb-3">👋</div>
          <h1 className="text-2xl font-black text-white">مرحباً بك في MyBudget</h1>
          <p className="text-[#aaa] text-sm mt-2">دعنا نضبط إعداداتك قبل البدء</p>
          <div className="flex justify-center gap-2 mt-4">
            {[0,1].map(i => (
              <div key={i} className={`w-8 h-1.5 rounded-full ${i === step ? 'bg-purple-500' : 'bg-[#243050]'}`} />
            ))}
          </div>
        </div>

        {step === 0 && (
          <div className="p-5 space-y-5">
            {/* Currency */}
            <div>
              <div className="text-purple-400 text-sm font-bold mb-3">💱 نوع العملة</div>
              <div className="grid grid-cols-3 gap-2">
                {CURRENCIES.map(c => (
                  <button
                    key={c.code}
                    onClick={() => handleCurrencyChange(c.code)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold border-2 select-none ${currency === c.code ? 'border-purple-500 bg-purple-900/30 text-purple-300' : 'border-[#334] bg-[#243050] text-[#aaa]'}`}
                  >
                    <div className="text-lg">{c.symbol}</div>
                    <div>{c.name.split(' ')[0]}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Savings Goal */}
            <div>
              <div className="text-purple-400 text-sm font-bold mb-2">🎯 هدف الادخار السنوي</div>
              <input
                type="number"
                value={savingsGoal}
                onChange={e => setSavingsGoal(e.target.value)}
                className="w-full bg-[#243050] border border-[#334] rounded-xl p-3 text-white text-center text-lg outline-none focus:border-purple-500"
                placeholder="6000"
              />
              <p className="text-[#666] text-xs text-center mt-1">المبلغ الذي تريد ادخاره سنوياً</p>
            </div>

            <div className="flex gap-3 pt-2">
              <button onClick={() => setStep(1)} className="flex-1 py-4 bg-gradient-to-r from-purple-700 to-purple-600 rounded-2xl text-white font-bold select-none">
                التالي ←
              </button>
              <button onClick={useDefaults} className="flex-1 py-4 bg-[#243050] rounded-2xl text-[#aaa] font-bold text-sm select-none">
                استخدام الافتراضي
              </button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="p-5 space-y-4">
            <div className="text-purple-400 text-sm font-bold mb-1">👛 أسماء المحافظ</div>
            <p className="text-[#666] text-xs mb-3">يمكنك تخصيص أسماء محافظك (اختياري)</p>
            {walletKeys.map(key => (
              <div key={key} className="bg-[#243050] rounded-xl p-4">
                <div className="text-[#aaa] text-xs mb-2">{DEFAULT_WALLET_NAMES[key].name}</div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={walletNames[key].icon}
                    onChange={e => updateWallet(key, 'icon', e.target.value)}
                    className="w-12 bg-[#1a2035] border border-[#334] rounded-lg p-2 text-white text-center outline-none focus:border-purple-500"
                    maxLength={2}
                  />
                  <input
                    type="text"
                    value={walletNames[key].name}
                    onChange={e => updateWallet(key, 'name', e.target.value)}
                    className="flex-1 bg-[#1a2035] border border-[#334] rounded-lg p-2 text-white text-sm outline-none focus:border-purple-500"
                    placeholder="اسم المحفظة"
                  />
                </div>
              </div>
            ))}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setStep(0)} className="flex-1 py-4 bg-[#243050] rounded-2xl text-[#aaa] font-bold select-none">
                → السابق
              </button>
              <button onClick={handleDone} className="flex-1 py-4 bg-gradient-to-r from-purple-700 to-purple-600 rounded-2xl text-white font-bold select-none">
                ✅ ابدأ الآن
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
