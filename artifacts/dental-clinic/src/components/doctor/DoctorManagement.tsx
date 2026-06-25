import { useState, useEffect, useCallback } from 'react';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut as fbSignOut } from 'firebase/auth';
import { firebaseConfig } from '../../firebase/config';
import { getDoctors, deleteDoctor, createUserProfile } from '../../firebase/firestoreService';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';
import type { DoctorRecord } from '../../firebase/firestoreService';
import {
  UserPlus, Trash2, CheckCircle2, X, Stethoscope, Eye, EyeOff,
} from 'lucide-react';

interface SuccessInfo { name: string; email: string; password: string; }

export default function DoctorManagement() {
  const { clinicId, userProfile } = useAuth();
  const [doctors, setDoctors] = useState<DoctorRecord[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [successInfo, setSuccessInfo] = useState<SuccessInfo | null>(null);
  const [createError, setCreateError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', specialty: '', phone: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const fetchList = useCallback(async () => {
    if (!clinicId) return;
    setLoadingList(true);
    try {
      const data = await getDoctors(clinicId);
      setDoctors(data);
    } finally {
      setLoadingList(false);
    }
  }, [clinicId]);

  useEffect(() => { fetchList(); }, [fetchList]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = 'الاسم مطلوب (حرفان على الأقل)';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'بريد إلكتروني غير صالح';
    if (form.password.length < 8) e.password = 'كلمة المرور 8 أحرف على الأقل';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !clinicId) return;
    setIsSubmitting(true);
    setCreateError('');
    const secondaryApp = initializeApp(firebaseConfig, `create-doc-${Date.now()}`);
    const secondaryAuth = getAuth(secondaryApp);
    try {
      const cred = await createUserWithEmailAndPassword(secondaryAuth, form.email, form.password);
      const uid = cred.user.uid;
      await fbSignOut(secondaryAuth);
      await createUserProfile(uid, {
        email: form.email,
        role: 'doctor',
        clinicId,
        displayName: form.name,
        doctorId: userProfile?.uid ?? '',
      });
      await addDoc(collection(db, 'doctors'), {
        uid,
        email: form.email,
        displayName: form.name,
        specialty: form.specialty,
        phone: form.phone,
        clinicId,
        parentDoctorId: userProfile?.uid ?? '',
        createdAt: serverTimestamp(),
      });
      setSuccessInfo({ name: form.name, email: form.email, password: form.password });
      setForm({ name: '', email: '', password: '', specialty: '', phone: '' });
      setShowForm(false);
      await fetchList();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/email-already-in-use') setCreateError('هذا البريد الإلكتروني مستخدم مسبقاً');
      else if (code === 'auth/weak-password') setCreateError('كلمة المرور ضعيفة جداً');
      else setCreateError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع');
    } finally {
      await deleteApp(secondaryApp).catch(() => null);
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (doc: DoctorRecord) => {
    if (!confirm(`هل تريد حذف حساب د. ${doc.displayName}؟`)) return;
    await deleteDoctor(doc.id);
    await fetchList();
  };

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Stethoscope className="w-4 h-4 text-indigo-600" />
          <h3 className="font-semibold text-slate-700 dark:text-slate-200 text-sm">
            الأطباء الإضافيون ({doctors.length})
          </h3>
        </div>
        <button
          onClick={() => { setShowForm(!showForm); setCreateError(''); setSuccessInfo(null); }}
          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3 py-2 rounded-xl transition"
        >
          <UserPlus className="w-3.5 h-3.5" />
          إضافة طبيب
        </button>
      </div>

      {successInfo && (
        <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700 rounded-2xl p-4 relative">
          <button onClick={() => setSuccessInfo(null)} className="absolute top-3 left-3 text-emerald-400 hover:text-emerald-600">
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span className="font-semibold text-emerald-800 dark:text-emerald-400 text-sm">تم إنشاء حساب الطبيب بنجاح!</span>
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-400 space-y-1">
            <p>👤 <strong>الاسم:</strong> {successInfo.name}</p>
            <p>📧 <strong>البريد:</strong> {successInfo.email}</p>
            <p>🔑 <strong>كلمة المرور:</strong> <span className="font-mono bg-emerald-100 dark:bg-emerald-800 px-2 py-0.5 rounded">{successInfo.password}</span></p>
          </div>
          <p className="text-[10px] text-emerald-500 mt-2 border-t border-emerald-200 dark:border-emerald-700 pt-2">احتفظ بهذه المعلومات — لن تظهر مجدداً</p>
        </div>
      )}

      {showForm && (
        <div className="bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-2xl p-4">
          <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">إنشاء حساب طبيب جديد</h4>
          {createError && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl px-3 py-2 text-red-700 dark:text-red-400 text-xs mb-3">{createError}</div>
          )}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">الاسم الكامل</label>
                <input type="text" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="د. اسم الطبيب"
                  className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">التخصص (اختياري)</label>
                <input type="text" value={form.specialty} onChange={(e) => setForm(f => ({ ...f, specialty: e.target.value }))} placeholder="مثال: تقويم أسنان"
                  className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">البريد الإلكتروني</label>
                <input type="email" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} placeholder="doctor@clinic.com"
                  className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" dir="ltr" />
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">رقم الجوال (اختياري)</label>
                <input type="tel" value={form.phone} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="05xxxxxxxx"
                  className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" dir="ltr" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">كلمة المرور</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))} placeholder="8 أحرف على الأقل"
                  className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 pl-10" dir="ltr" />
                <button type="button" onClick={() => setShowPassword(v => !v)} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
            </div>
            <div className="flex gap-2 pt-1">
              <button type="submit" disabled={isSubmitting}
                className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-medium px-4 py-2.5 rounded-xl transition text-xs">
                {isSubmitting ? <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> جارٍ الإنشاء...</> : <><UserPlus className="w-3.5 h-3.5" /> إنشاء الحساب</>}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setCreateError(''); setErrors({}); }}
                className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 text-slate-700 dark:text-slate-200 text-xs transition">
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {loadingList ? (
        <div className="flex justify-center py-6"><div className="w-6 h-6 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : doctors.length === 0 ? (
        <div className="flex flex-col items-center py-8 gap-2 text-slate-400">
          <Stethoscope className="w-8 h-8 opacity-30" />
          <p className="text-xs">لا يوجد أطباء مضافون بعد</p>
        </div>
      ) : (
        <div className="space-y-2">
          {doctors.map((doc) => (
            <div key={doc.id} className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900/40 rounded-full flex items-center justify-center shrink-0">
                  <span className="text-indigo-600 dark:text-indigo-400 text-xs font-bold">{doc.displayName.charAt(0)}</span>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">{doc.displayName}</p>
                  <p className="text-xs text-slate-400 truncate" dir="ltr">{doc.specialty || doc.email}</p>
                </div>
              </div>
              <button onClick={() => handleDelete(doc)}
                className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition shrink-0" title="حذف الطبيب">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
