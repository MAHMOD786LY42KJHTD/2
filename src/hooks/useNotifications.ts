import { useEffect, useRef } from 'react';
import { AppData } from '../types';
import { NOTIF_TIPS, SAVINGS_MOTIVATIONS } from '../constants';

export function useNotifications(
  data: AppData,
  showToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void
) {
  const notifiedRef = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const eveningReminderRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!data.notificationsEnabled || notifiedRef.current) return;
    notifiedRef.current = true;

    const now = new Date();
    const hour = now.getHours();

    // 1. Time-based greeting
    setTimeout(() => {
      if (data.notifTypes.daily) {
        if (hour >= 6 && hour < 12) {
          showToast('🌅 صباح الخير! لا تنسَ تسجيل مصاريفك اليومية 💰', 'info');
        } else if (hour >= 12 && hour < 18) {
          showToast('☀️ نصف اليوم مضى، راقب مصاريفك وابقَ ضمن الميزانية 📊', 'info');
        } else {
          showToast('🌙 مساء النور، وقت مراجعة مصاريف اليوم 📋', 'info');
        }
      }
    }, 2000);

    // 2. Budget warning
    setTimeout(() => {
      if (data.notifTypes.budget && data.budgetLimit > 0 && data.salary > 0) {
        const monthExp = data.expenses.filter(e => {
          const d = new Date(e.date);
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        });
        const total = monthExp.reduce((s, e) => s + e.amount, 0);
        const pct = (total / data.budgetLimit) * 100;
        if (pct >= 80 && pct < 100) {
          showToast(`⚠️ تنبيه: استخدمت ${pct.toFixed(0)}% من ميزانيتك!`, 'warning');
        } else if (pct >= 100) {
          showToast('🚨 تجاوزت الميزانية المحددة! راجع مصاريفك', 'error');
        }
      }
    }, 3000);

    // 3. Daily expense reminder - check if no expenses today
    setTimeout(() => {
      if (data.notifTypes.daily) {
        const todayStr = now.toDateString();
        const todayExp = data.expenses.filter(e => new Date(e.date).toDateString() === todayStr);
        if (todayExp.length === 0) {
          showToast('📝 لا تنسى إضافة مصروفك اليومي للحفاظ على دقة ميزانيتك!', 'info');
        }
      }
    }, 4000);

    // 4. Savings motivation based on weekly performance
    setTimeout(() => {
      if (data.notifTypes.savings) {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const weekExp = data.expenses.filter(e => new Date(e.date) >= weekAgo);
        const weekTotal = weekExp.reduce((s, e) => s + e.amount, 0);
        if (data.salary > 0 && weekTotal < data.salary * 0.5) {
          const msg = SAVINGS_MOTIVATIONS[Math.floor(Math.random() * SAVINGS_MOTIVATIONS.length)];
          showToast(msg, 'success');
        }
      }
    }, 5000);

    // 5. Random tip
    setTimeout(() => {
      if (data.notifTypes.tips) {
        const tip = NOTIF_TIPS[Math.floor(Math.random() * NOTIF_TIPS.length)];
        showToast(tip, 'info');
      }
    }, 7000);

    // 6. Evening reminder - auto trigger at ~7pm if app is open
    const eveningHour = 19;
    if (hour < eveningHour) {
      const msUntilEvening = ((eveningHour - hour) * 60 - now.getMinutes()) * 60 * 1000;
      eveningReminderRef.current = setTimeout(() => {
        if (data.notifTypes.daily) {
          const todayStr = new Date().toDateString();
          const todayExp = data.expenses.filter(e => new Date(e.date).toDateString() === todayStr);
          if (todayExp.length === 0) {
            showToast('⏰ تذكير مسائي: لم تسجّل أي مصاريف اليوم بعد! سجّلها الآن 📝', 'warning');
            // Also trigger browser notification
            if ('Notification' in window && Notification.permission === 'granted') {
              try {
                new Notification('MyBudget - تذكير ⏰', {
                  body: 'لم تسجّل أي مصاريف اليوم بعد! سجّلها الآن 📝',
                  icon: 'https://img.icons8.com/emoji/192/money-bag.png',
                });
              } catch {}
            }
          }
        }
      }, msUntilEvening);
    }

  }, []);

  // Periodic notifications
  useEffect(() => {
    if (!data.notificationsEnabled) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      if (data.notifTypes.tips) {
        const msgs = [...NOTIF_TIPS, ...SAVINGS_MOTIVATIONS];
        const msg = msgs[Math.floor(Math.random() * msgs.length)];
        showToast(msg, 'info');
      }
    }, 5 * 60 * 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (eveningReminderRef.current) clearTimeout(eveningReminderRef.current);
    };
  }, [data.notificationsEnabled, data.notifTypes.tips]);

  // Request browser notification permission for background notifications
  useEffect(() => {
    if (data.notificationsEnabled && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission().then(perm => {
          if (perm === 'granted') scheduleBgNotif(data);
        });
      } else if (Notification.permission === 'granted') {
        scheduleBgNotif(data);
      }
    }
  }, [data.notificationsEnabled]);
}

function scheduleBgNotif(data: AppData) {
  if (!data.notificationsEnabled || Notification.permission !== 'granted') return;

  try {
    const tip = NOTIF_TIPS[Math.floor(Math.random() * NOTIF_TIPS.length)];
    new Notification('MyBudget - ميزانيتي 💰', {
      body: tip,
      icon: 'https://img.icons8.com/emoji/192/money-bag.png',
      badge: 'https://img.icons8.com/emoji/192/money-bag.png',
    });
  } catch {}

  const last = localStorage.getItem('mybudget_last_notif');
  const now = Date.now();
  if (!last || now - parseInt(last) > 12 * 60 * 60 * 1000) {
    localStorage.setItem('mybudget_last_notif', String(now));
    try {
      setTimeout(() => {
        if (Notification.permission === 'granted') {
          const tip2 = NOTIF_TIPS[Math.floor(Math.random() * NOTIF_TIPS.length)];
          new Notification('تذكير MyBudget 📊', {
            body: data.notifTypes.daily ? 'هل سجّلت مصاريف اليوم؟ ' + tip2 : tip2,
            icon: 'https://img.icons8.com/emoji/192/money-bag.png',
          });
        }
      }, 8 * 60 * 60 * 1000);
    } catch {}
  }
}
