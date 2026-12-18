import React from 'react';
import { AlertCircle, Inbox } from 'lucide-react';

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, onAction }) => (
  <div className="crystal-card flex flex-col items-center justify-center rounded-2xl px-5 py-8 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#74158C]/12 text-[#74158C]">
      {icon || <Inbox className="h-6 w-6" />}
    </div>
    <h3 className="text-[15px] font-bold text-[#172033]">{title}</h3>
    <p className="mt-1 max-w-[260px] text-[13px] text-[#64748B]">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 touch-target rounded-xl bg-[#74158C] px-4 py-2 text-[13px] font-semibold text-white shadow-sm active:scale-95 transition"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const ErrorState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}> = ({ title, description, actionLabel, onAction, secondaryLabel, onSecondary }) => (
  <div className="rounded-2xl border border-red-200/80 bg-red-50/80 backdrop-blur-md p-4 text-[#172033] shadow-sm">
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] text-white">
        <AlertCircle className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="text-[14px] font-bold text-[#991B1B]">{title}</h4>
        <p className="mt-0.5 text-[12.5px] leading-snug text-[#7F1D1D]">{description}</p>
        {(actionLabel || secondaryLabel) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {actionLabel && onAction && (
              <button
                type="button"
                onClick={onAction}
                className="min-h-[38px] rounded-xl bg-[#DC2626] px-3.5 py-1.5 text-[12.5px] font-semibold text-white active:scale-95 transition"
              >
                {actionLabel}
              </button>
            )}
            {secondaryLabel && onSecondary && (
              <button
                type="button"
                onClick={onSecondary}
                className="min-h-[38px] rounded-xl border border-red-300 bg-white/85 px-3.5 py-1.5 text-[12.5px] font-semibold text-[#991B1B]"
              >
                {secondaryLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  </div>
);

export const ConfirmationDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#161C30]/55 p-4 backdrop-blur-sm">
      <div className="crystal-card-strong w-full max-w-[340px] rounded-2xl p-5">
        <h3 className="text-[17px] font-bold text-[#172033]">{title}</h3>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#64748B]">{message}</p>
        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="crystal-pill touch-target flex-1 rounded-xl px-4 py-2.5 text-[14px] font-semibold text-[#172033]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`touch-target flex-1 rounded-xl px-4 py-2.5 text-[14px] font-semibold text-white shadow-sm ${
              tone === 'danger' ? 'bg-[#DC2626]' : 'bg-[#74158C]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const StickyActionFooter: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="crystal-bar sticky bottom-0 z-20 border-t px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
    {children}
  </div>
);
