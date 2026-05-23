import { useState } from 'react';

interface Props {
  correctPin: string;
  onSuccess: () => void;
}

export default function PinLock({ correctPin, onSuccess }: Props) {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);

  const press = (d: string) => {
    if (entered.length >= 4) return;
    const next = entered + d;
    setEntered(next);
    if (next.length === 4) {
      if (next === correctPin) {
        onSuccess();
      } else {
        setError(true);
        setShake(true);
        setTimeout(() => { setEntered(''); setError(false); setShake(false); }, 800);
      }
    }
  };

  const del = () => setEntered(p => p.slice(0, -1));

  const digits: (number | string)[] = [1,2,3,4,5,6,7,8,9,'',0,'←'];

  return (
    <div className="fixed inset-0 bg-[#0d1117] flex flex-col items-center justify-center z-[9999] p-6">
      <div className="text-5xl mb-4">🔐</div>
      <h2 className="text-2xl font-bold text-white mb-1">MyBudget</h2>
      <p className="text-[#aaa] text-sm mb-8">أدخل رمز الحماية للمتابعة</p>
      <div className={`flex gap-4 mb-10 transition-all ${shake ? 'animate-shake' : ''}`}>
        {[0,1,2,3].map(i => (
          <div key={i} className={`w-4 h-4 rounded-full border-2 transition-all ${i < entered.length ? (error ? 'bg-red-500 border-red-500' : 'bg-purple-500 border-purple-500') : 'border-[#444]'}`} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-4 w-72">
        {digits.map((d, i) => (
          <button
            key={d === '' ? `empty-${i}` : String(d)}
            onClick={() => d === '←' ? del() : d !== '' ? press(String(d)) : undefined}
            className={`
              h-16 rounded-2xl text-xl font-bold select-none
              ${d === '' ? 'invisible' : d === '←' ? 'bg-[#243050] text-[#aaa]' : 'bg-[#1e2a3a] text-white active:bg-[#2d3d5a]'}
            `}
          >
            {d}
          </button>
        ))}
      </div>
      {error && <p className="text-red-400 text-sm mt-4 animate-pulse">رمز خاطئ، حاول مجدداً</p>}
    </div>
  );
}
