import { useEffect, useState } from 'react';

export interface ToastMsg {
  id: number;
  text: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

interface Props {
  toasts: ToastMsg[];
  removeToast: (id: number) => void;
}

const colors = {
  success: 'border-green-500 text-green-400',
  error: 'border-red-400 text-red-400',
  warning: 'border-yellow-400 text-yellow-400',
  info: 'border-blue-400 text-blue-400',
};

const icons = {
  success: '✅',
  error: '❌',
  warning: '⚠️',
  info: 'ℹ️',
};

export default function Toast({ toasts, removeToast }: Props) {
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-2 w-[90%] max-w-sm">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} remove={() => removeToast(t.id)} />
      ))}
    </div>
  );
}

function ToastItem({ toast, remove }: { toast: ToastMsg; remove: () => void }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(remove, 400);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={`
        flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold
        bg-[#1e2a3a] border shadow-2xl
        transition-all duration-400
        ${colors[toast.type]}
        ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}
      `}
    >
      <span className="text-lg">{icons[toast.type]}</span>
      <span className="flex-1 text-right">{toast.text}</span>
    </div>
  );
}
