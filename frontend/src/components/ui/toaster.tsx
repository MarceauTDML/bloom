import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { X } from 'lucide-react';
import { AppDispatch, RootState } from '@/store';
import { dismissToast } from '@/store/slices/uiSlice';
import { cn } from '@/utils/cn';

export function Toaster() {
  const dispatch = useDispatch<AppDispatch>();
  const toasts = useSelector((state: RootState) => state.ui.toasts);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((toast) =>
      window.setTimeout(() => {
        dispatch(dismissToast(toast.id));
      }, 4500)
    );
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [toasts, dispatch]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex max-w-sm flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'flex items-start justify-between gap-3 rounded-lg border px-4 py-3 shadow-lg',
            toast.variant === 'destructive'
              ? 'border-red-300 bg-red-50 text-red-900'
              : toast.variant === 'success'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                : 'border-border bg-card text-foreground'
          )}
        >
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">{toast.title}</p>
            {toast.description && <p className="text-xs opacity-90">{toast.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => dispatch(dismissToast(toast.id))}
            className="rounded p-0.5 opacity-70 hover:opacity-100"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
