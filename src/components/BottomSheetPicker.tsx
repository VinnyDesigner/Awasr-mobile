import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';

export interface BottomSheetOption {
  value: string;
  label: string;
  description?: string;
}

interface BottomSheetPickerProps {
  open: boolean;
  title: string;
  subtitle?: string;
  value: string;
  options: BottomSheetOption[];
  onSelect: (value: string) => void;
  onClose: () => void;
}

export const BottomSheetPicker: React.FC<BottomSheetPickerProps> = ({
  open,
  title,
  subtitle,
  value,
  options,
  onSelect,
  onClose,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-50 flex flex-col justify-end bg-[#161C30]/45 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 160 }}
            dragElastic={0.18}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90) onClose();
            }}
            onClick={(e) => e.stopPropagation()}
            className="crystal-card-strong rounded-t-[28px] px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]"
          >
            <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-slate-300/80" />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-bold text-[#172033]">{title}</h3>
                {subtitle && <p className="text-[12px] text-[#64748B]">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="crystal-pill flex h-9 w-9 items-center justify-center rounded-full text-[#64748B]"
                aria-label="Close filter sheet"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="max-h-[340px] space-y-2 overflow-y-auto pr-0.5">
              {options.map((opt) => {
                const selected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onSelect(opt.value);
                      onClose();
                    }}
                    className={`flex min-h-[48px] w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition active:scale-[0.99] ${
                      selected
                        ? 'border-[#74158C] bg-[#74158C]/10 text-[#74158C]'
                        : 'crystal-card text-[#172033] hover:border-[#74158C]/30'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[14px] font-bold">{opt.label}</div>
                      {opt.description && (
                        <div className="text-[11.5px] text-[#64748B]">{opt.description}</div>
                      )}
                    </div>
                    {selected && (
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#74158C] text-white">
                        <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
