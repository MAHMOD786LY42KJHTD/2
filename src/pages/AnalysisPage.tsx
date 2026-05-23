import { AppData } from '../types';
import { CAT_ICONS, CAT_COLORS, WAL_COLORS } from '../constants';
import DonutChart from '../components/DonutChart';

interface Props {
  data: AppData;
}

const DAYS = ['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];

export default function AnalysisPage({ data }: Props) {
  const sym = data.currencySymbol;
  const now = new Date();

  const monthExp = data.expenses.filter(e => {
    const d = new Date(e.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const total = monthExp.reduce((s, e) => s + e.amount, 0);

  const catTotals: Record<string, number> = {};
  monthExp.forEach(e => { catTotals[e.cat] = (catTotals[e.cat] || 0) + e.amount; });
  const catSorted = Object.entries(catTotals).sort(([, a], [, b]) => b - a);

  const walTotals: Record<string, number> = {};
  monthExp.forEach(e => { walTotals[e.wallet] = (walTotals[e.wallet] || 0) + e.amount; });
  const walSorted = Object.entries(walTotals).sort(([, a], [, b]) => b - a);

  const catSegments = catSorted.map(([cat, val]) => ({ value: val, color: CAT_COLORS[cat] || '#9ca3af', label: cat }));

  const walUniqueColors: Record<string, string> = { wahda: '#60a5fa', naqdw: '#fbbf24', emergency: '#c084fc', shamal: '#4ade80' };

  const pct = data.salary > 0 ? (total / data.salary) * 100 : 0;
  let score = Math.max(0, Math.min(100, 100 - Math.round(pct * 0.8)));
  let healthLabel = 'ممتاز 🌟', healthColor = '#22c55e', healthBg = 'from-green-900/40 to-green-800/20';
  if (score < 40) { healthLabel = 'خطير جداً 🔴'; healthColor = '#f87171'; healthBg = 'from-red-900/40 to-red-800/20'; }
  else if (score < 60) { healthLabel = 'متوسط ⚠️'; healthColor = '#fbbf24'; healthBg = 'from-yellow-900/40 to-yellow-800/20'; }
  else if (score < 80) { healthLabel = 'جيد 🔵'; healthColor = '#60a5fa'; healthBg = 'from-blue-900/40 to-blue-800/20'; }

  const d7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const ds = d.toDateString();
    const sum = data.expenses.filter(e => new Date(e.date).toDateString() === ds).reduce((s, e) => s + e.amount, 0);
    return { name: DAYS[d.getDay()], sum, isToday: i === 6 };
  });
  const maxD = Math.max(...d7.map(d => d.sum), 1);

  const gw = (k: string) => data.walletNames[k as keyof typeof data.walletNames];

  return (
    <div className="pb-36 px-3 pt-3">
      <div className="text-lg font-black text-white mb-4">📊 تحليل المصاريف</div>

      {/* ===== Premium Health Widget ===== */}
      <div className={`bg-gradient-to-br ${healthBg} rounded-2xl p-5 mb-3 border`} style={{ borderColor: healthColor + '40' }}>
        <div className="text-xs text-[#aaa] mb-3">💓 وضعك المالي</div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-5xl font-black" style={{ color: healthColor }}>{score}</div>
            <div className="text-sm font-bold mt-1" style={{ color: healthColor }}>{healthLabel}</div>
          </div>
          <div className="w-24 h-24 rounded-full border-4 flex items-center justify-center" style={{ borderColor: healthColor + '60' }}>
            <div className="text-3xl">{score >= 80 ? '🌟' : score >= 60 ? '👍' : score >= 40 ? '⚠️' : '🔴'}</div>
          </div>
        </div>
        {/* Custom progress bar */}
        <div className="h-3 bg-[#0d1117] rounded-full overflow-hidden mb-4">
          <div className="h-full rounded-full transition-all duration-700" style={{ width: score + '%', background: `linear-gradient(90deg, ${healthColor}, ${healthColor}99)` }} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: 'المصاريف', val: total.toFixed(2), color: '#f87171', icon: '📉' },
            { label: 'الميزانية', val: data.salary.toFixed(2), color: '#60a5fa', icon: '💰' },
            { label: '% الإنفاق', val: pct.toFixed(1) + '%', color: '#fbbf24', icon: '📊' },
            { label: 'المتبقي', val: (data.salary - total).toFixed(2), color: data.salary - total >= 0 ? '#4ade80' : '#f87171', icon: '💵' },
          ].map((r, i) => (
            <div key={i} className="bg-[#0d1117]/50 rounded-xl p-3 flex items-center gap-2">
              <span className="text-sm">{r.icon}</span>
              <div>
                <div className="text-xs font-black" style={{ color: r.color }}>{r.val} {sym}</div>
                <div className="text-[9px] text-[#666]">{r.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Week Chart */}
      <div className="bg-[#1a2035] rounded-2xl p-4 mb-3">
        <div className="text-xs text-[#aaa] mb-3">📅 الإنفاق آخر 7 أيام</div>
        <div className="flex items-end justify-around h-24 mb-2">
          {d7.map((d, i) => (
            <div key={i} className="flex flex-col items-center gap-1 flex-1 px-0.5">
              <div className="text-[9px] font-bold" style={{ color: d.isToday ? '#a78bfa' : '#666' }}>
                {d.sum > 0 ? d.sum.toFixed(0) : ''}
              </div>
              <div className="w-full max-w-[28px] rounded-t-md" style={{
                height: Math.max(4, (d.sum / maxD) * 80) + 'px',
                background: d.isToday ? 'linear-gradient(180deg,#a78bfa,#6d28d9)' : 'linear-gradient(180deg,#6d28d9aa,#4c1d95)',
                minHeight: '4px'
              }} />
            </div>
          ))}
        </div>
        <div className="flex justify-around">
          {d7.map((d, i) => (
            <div key={i} className="flex-1 text-center text-[9px] font-bold px-0.5" style={{ color: d.isToday ? '#a78bfa' : '#555' }}>
              {d.name}
            </div>
          ))}
        </div>
      </div>

      {/* Category Donut */}
      <div className="bg-[#1a2035] rounded-2xl p-4 mb-3">
        <div className="text-xs text-[#aaa] mb-3">🏷️ تفصيل المصاريف بالفئات</div>
        {catSegments.length === 0 ? (
          <div className="text-center text-[#666] py-8">لا توجد مصاريف هذا الشهر</div>
        ) : (
          <>
            <div className="flex justify-center mb-4">
              <DonutChart segments={catSegments} total={total} centerLabel="إجمالي" />
            </div>
            <div className="space-y-2">
              {catSorted.map(([cat, val]) => {
                const p = total > 0 ? (val / total) * 100 : 0;
                return (
                  <div key={cat} className="flex items-center gap-3">
                    <span className="text-lg">{CAT_ICONS[cat] || '📦'}</span>
                    <span className="text-sm text-white flex-1">{cat}</span>
                    <span className="text-xs font-bold" style={{ color: CAT_COLORS[cat] || '#9ca3af' }}>{val.toFixed(2)} {sym} ({p.toFixed(1)}%)</span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Wallet breakdown */}
      <div className="bg-[#1a2035] rounded-2xl p-4">
        <div className="text-xs text-[#aaa] mb-3">👜 الإنفاق بالمحفظة</div>
        {walSorted.length === 0 ? (
          <div className="text-center text-[#666] py-4">لا توجد بيانات</div>
        ) : (
          <div className="space-y-2">
            {walSorted.map(([wal, val]) => {
              const wn = gw(wal);
              return (
                <div key={wal} className="flex items-center gap-3">
                  <span className="text-lg">{wn?.icon}</span>
                  <span className="text-sm text-white flex-1">{wn?.name || wal}</span>
                  <span className="text-xs font-bold" style={{ color: walUniqueColors[wal] || WAL_COLORS[wal] }}>{val.toFixed(2)} {sym}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
