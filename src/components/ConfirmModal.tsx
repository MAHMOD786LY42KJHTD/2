interface Props {
  open: boolean;
  icon: string;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

export default function ConfirmModal({
  open, icon, title, message, onConfirm, onCancel,
  confirmText = 'تأكيد', cancelText = 'إلغاء', danger = true
}: Props) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/70 z-[400] flex items-end justify-center" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="bg-[#1a2035] rounded-t-3xl p-6 w-full max-w-md animate-slide-up">
        <div className="w-10 h-1 bg-[#444] rounded-full mx-auto mb-4" />
        <div className="text-5xl text-center mb-3">{icon}</div>
        <div className="text-xl font-bold text-center mb-2">{title}</div>
        <div className="text-[#aaa] text-sm text-center mb-6 leading-relaxed">{message}</div>
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            className={`flex-1 py-4 rounded-2xl font-bold text-base select-none ${danger ? 'bg-red-900 text-red-400' : 'bg-purple-800 text-purple-200'}`}
          >
            {confirmText}
          </button>
          <button onClick={onCancel} className="flex-1 py-4 rounded-2xl font-bold text-base bg-[#243050] text-[#aaa] select-none">
            {cancelText}
          </button>
        </div>
      </div>
    </div>
  );
}
