import { useState, useEffect } from 'react';
import { Layout } from '../components/shared/Layout';
import { useAuth } from '../contexts/AuthContext';
import { usePatients } from '../hooks/usePatients';
import { getPayments, createPayment, deletePayment } from '../firebase/firestoreService';
import type { Payment, PaymentMethod } from '../types';
import {
  CreditCard, TrendingUp, Banknote, Smartphone, Trash2, Plus, BarChart3,
} from 'lucide-react';

const METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'كاش 💵',
  bank: 'بنك 🏦',
  paybefore: 'PayBefore 💳',
  jowal_pay: 'جوال باي 📱',
};

const METHOD_COLORS: Record<PaymentMethod, string> = {
  cash: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  bank: 'bg-blue-50 text-blue-700 border-blue-200',
  paybefore: 'bg-purple-50 text-purple-700 border-purple-200',
  jowal_pay: 'bg-orange-50 text-orange-700 border-orange-200',
};

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('ar-SA', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return iso;
  }
}

export default function SecretaryFinancePage() {
  const { clinicId } = useAuth();
  const { patients } = usePatients(clinicId);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    patientId: '',
    amount: '',
    method: 'cash' as PaymentMethod,
    note: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!clinicId) return;
    setLoading(true);
    getPayments(clinicId)
      .then(setPayments)
      .catch(() => null)
      .finally(() => setLoading(false));
  }, [clinicId]);

  const loadPayments = async () => {
    if (!clinicId) return;
    try {
      const data = await getPayments(clinicId);
      setPayments(data);
    } catch {
      // Firestore permissions error — already shown in form error
    }
  };

  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinicId || !form.patientId || !form.amount) return;
    const patient = patients.find((p) => p.id === form.patientId);
    if (!patient) return;

    setSubmitting(true);
    setErrorMsg('');
    try {
      await createPayment({
        clinicId,
        patientId: patient.id,
        patientName: patient.fullName,
        fileNumber: patient.fileNumber,
        amount: Number(form.amount),
        method: form.method,
        note: form.note,
      });
      setForm({ patientId: '', amount: '', method: 'cash', note: '' });
      setSuccessMsg('تم تسجيل الدفعة بنجاح ✓');
      setTimeout(() => setSuccessMsg(''), 3000);
      await loadPayments();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'permission-denied') {
        setErrorMsg('خطأ في الصلاحيات — يرجى التواصل مع المشرف لتحديث قواعد Firestore. راجع ملف firestore.rules في المشروع.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'حدث خطأ غير متوقع');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل تريد حذف هذه الدفعة؟')) return;
    try {
      await deletePayment(id);
      await loadPayments();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setErrorMsg(code === 'permission-denied'
        ? 'خطأ في الصلاحيات — راجع ملف firestore.rules في المشروع'
        : err instanceof Error ? err.message : 'حدث خطأ عند الحذف');
    }
  };

  // Statistics
  const total = payments.reduce((s, p) => s + p.amount, 0);
  const byMethod: Record<PaymentMethod, number> = { cash: 0, bank: 0, paybefore: 0, jowal_pay: 0 };
  payments.forEach((p) => { byMethod[p.method] = (byMethod[p.method] ?? 0) + p.amount; });

  return (
    <Layout>
      <div className="space-y-6" dir="rtl">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">الواجهة المالية</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">تسجيل المدفوعات والإحصائيات المالية</p>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 col-span-2 sm:col-span-1">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              <p className="text-xs text-slate-500 dark:text-slate-400">الإجمالي المُحصَّل</p>
            </div>
            <p className="text-2xl font-black text-blue-600">₪ {total.toLocaleString('ar')}</p>
            <p className="text-xs text-slate-400 mt-0.5">شيكل إسرائيلي</p>
          </div>
          {(Object.keys(byMethod) as PaymentMethod[]).map((method) => (
            <div key={method} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">{METHOD_LABELS[method]}</p>
              <p className="text-xl font-bold text-slate-800 dark:text-white">₪ {byMethod[method].toLocaleString('ar')}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Payment form */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100 dark:border-slate-700">
                <Plus className="w-4 h-4 text-blue-600" />
                <h2 className="font-semibold text-slate-700 dark:text-slate-200 text-sm">تسجيل دفعة جديدة</h2>
              </div>
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                {/* Patient */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">المريض</label>
                  <select
                    value={form.patientId}
                    onChange={(e) => setForm((f) => ({ ...f, patientId: e.target.value }))}
                    required
                    className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">-- اختر المريض --</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>#{p.fileNumber} — {p.fullName}</option>
                    ))}
                  </select>
                </div>

                {/* Amount */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">المبلغ (₪)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                    required
                    placeholder="0.00"
                    className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    dir="ltr"
                  />
                </div>

                {/* Method */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">طريقة الدفع</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(METHOD_LABELS) as PaymentMethod[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, method: m }))}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                          form.method === m
                            ? METHOD_COLORS[m] + ' border-2 scale-105 shadow-sm'
                            : 'bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:bg-slate-100'
                        }`}
                      >
                        {METHOD_LABELS[m]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Note */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">ملاحظة (اختياري)</label>
                  <input
                    type="text"
                    value={form.note}
                    onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                    placeholder="مثال: دفعة أولى..."
                    className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {successMsg && (
                  <div className="bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400 text-sm px-3 py-2 rounded-xl">
                    {successMsg}
                  </div>
                )}

                {errorMsg && (
                  <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-400 text-sm px-3 py-2 rounded-xl">
                    ⚠️ {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium py-3 rounded-xl transition text-sm"
                >
                  {submitting ? (
                    <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> جارٍ التسجيل...</>
                  ) : (
                    <><CreditCard className="w-4 h-4" /> تسجيل الدفعة</>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Payments history */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100 dark:border-slate-700">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                <h2 className="font-semibold text-slate-700 dark:text-slate-200 text-sm">سجل المدفوعات</h2>
                <span className="mr-auto text-xs text-slate-400">{payments.length} دفعة</span>
              </div>

              {loading ? (
                <div className="flex justify-center py-12">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : payments.length === 0 ? (
                <div className="flex flex-col items-center py-16 gap-3 text-slate-400">
                  <Banknote className="w-12 h-12 opacity-30" />
                  <p className="text-sm">لا توجد مدفوعات مسجلة بعد</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-700">
                  {payments.map((pay) => (
                    <div key={pay.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center shrink-0">
                          <Smartphone className="w-4 h-4 text-blue-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 dark:text-white truncate">{pay.patientName}</p>
                          <p className="text-xs text-slate-400 mt-0.5">ملف #{pay.fileNumber} · {formatDate(pay.createdAt)}</p>
                          {pay.note && <p className="text-xs text-slate-400">{pay.note}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-left">
                          <p className="text-sm font-bold text-slate-800 dark:text-white">₪ {pay.amount.toLocaleString('ar')}</p>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${METHOD_COLORS[pay.method]}`}>
                            {METHOD_LABELS[pay.method]}
                          </span>
                        </div>
                        <button
                          onClick={() => handleDelete(pay.id)}
                          className="p-1.5 text-slate-300 hover:text-red-500 transition rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
