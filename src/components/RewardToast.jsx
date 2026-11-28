import { useEffect } from 'react';
import { Heart, X } from 'lucide-react';
import ListenButton from './ListenButton.jsx';

export default function RewardToast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, 7000);
    return () => clearTimeout(t);
  }, [toast, onClose]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      {toast && (
        <div
          key={toast.id}
          className="card animate-rise pointer-events-auto flex w-full max-w-lg items-start gap-3 border-clean-fg/30 bg-clean-bg p-4 text-clean-fg shadow-lg"
        >
          <Heart className="mt-1 size-6 shrink-0" aria-hidden="true" />
          <p className="flex-1 text-lg font-bold">{toast.text}</p>
          <ListenButton text={toast.text} label="Listen" compact />
          <button type="button" onClick={onClose} className="tap flex items-center justify-center rounded-full" aria-label="Close message">
            <X className="size-6" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
