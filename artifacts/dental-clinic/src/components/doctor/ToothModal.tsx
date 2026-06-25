import { useState } from 'react';
import { X, Save } from 'lucide-react';
import type { ToothState, ToothStatus } from '../../types';

interface Props {
  toothId: string;
  state: ToothState;
  onSave: (toothId: string, state: ToothState) => void;
  onClose: () => void;
}

function resolveStatus(state: ToothState): ToothStatus {
  if (state.status) return state.status;
  if (state.workedOn) return 'done';
  return 'none';
}

export function ToothModal({ toothId, state, onSave, onClose }: Props) {
  const [notes, setNotes] = useState(state.notes);
  const [status, setStatus] = useState<ToothStatus>(resolveStatus(state));

  const handleSave = () => {
    onSave(toothId, { notes, status, workedOn: status === 'done' });
    onClose();
  };

  const statusOptions: { value: ToothStatus; label: string; color: string; bg: string; border: string }[] = [
    { value: 'none', label: 'لا يوجد علاج', color: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-300' },
    { value: 'treatment', label: '🔴 علاج مطلوب', color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-400' },
    { value: 'done', label: '🟢 تم العلاج', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-400' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" dir="rtl">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700">
          <h2 className="font-bold text-slate-800 dark:text-white text-lg">السن رقم {toothId}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Status selection */}
          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">حالة السن</label>
            <div className="grid grid-cols-3 gap-2">
              {statusOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(opt.value)}
                  className={`px-3 py-2.5 rounded-xl border-2 text-xs font-semibold transition-all ${
                    status === opt.value
                      ? `${opt.bg} ${opt.border} ${opt.color} shadow-sm scale-105`
                      : 'bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:border-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5">ملاحظات العلاج</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="أدخل ملاحظات العلاج لهذا السن..."
              className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-white dark:bg-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={handleSave}
            className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-xl transition"
          >
            <Save className="w-4 h-4" />
            حفظ
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-medium py-2.5 rounded-xl transition"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}
