import { useEffect, useState } from 'react';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut as fbSignOut } from 'firebase/auth';
import { firebaseConfig } from '../firebase/config';
import { getClinics, createClinic, createUserProfile } from '../firebase/firestoreService';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Layout } from '../components/shared/Layout';
import { Plus, Building2, CheckCircle2, X } from 'lucide-react';
import type { Clinic } from '../types';

const schema = z.object({
  doctorName: z.string().min(2, 'اسم الطبيب مطلوب'),
  doctorEmail: z.string().email('البريد غير صالح'),
  doctorPassword: z.string().min(8, '8 أحرف على الأقل'),
  clinicName: z.string().min(2, 'اسم العيادة مطلوب'),
});

type FormData = z.infer<typeof schema>;

interface SuccessInfo {
  doctorName: string;
  doctorEmail: string;
  doctorPassword: string;
  clinicName: string;
}

export default function AdminDashboard() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [createError, setCreateError] = useState('');
  const [successInfo, setSuccessInfo] = useState<SuccessInfo | null>(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    getClinics().then(setClinics).finally(() => setLoading(false));
  }, []);

  const onSubmit = async (data: FormData) => {
    setCreateError('');
    // Use a secondary Firebase app so the admin session is NOT affected
    const secondaryApp = initializeApp(firebaseConfig, `create-doctor-${Date.now()}`);
    const secondaryAuth = getAuth(secondaryApp);
    try {
      const userCred = await createUserWithEmailAndPassword(
        secondaryAuth,
        data.doctorEmail,
        data.doctorPassword,
      );
      const uid = userCred.user.uid;
      const clinicId = `clinic_${uid}`;

      // Sign out of secondary app immediately — main admin session untouched
      await fbSignOut(secondaryAuth);

      await createUserProfile(uid, {
        email: data.doctorEmail,
        role: 'doctor',
        clinicId,
        displayName: data.doctorName,
      });

      await createClinic({
        name: data.clinicName,
        doctorId: uid,
        doctorEmail: data.doctorEmail,
        doctorName: data.doctorName,
        createdAt: new Date().toISOString(),
      });

      const updated = await getClinics();
      setClinics(updated);

      setSuccessInfo({
        doctorName: data.doctorName,
        doctorEmail: data.doctorEmail,
        doctorPassword: data.doctorPassword,
        clinicName: data.clinicName,
      });

      reset();
      setShowForm(false);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/email-already-in-use') {
        setCreateError('هذا البريد الإلكتروني مستخدم مسبقاً');
      } else if (code === 'auth/weak-password') {
        setCreateError('كلمة المرور ضعيفة جداً');
      } else {
        setCreateError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع');
      }
    } finally {
      await deleteApp(secondaryApp).catch(() => null);
    }
  };

  return (
    <Layout title="لوحة تحكم المشرف">
      <div className="space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">إدارة العيادات</h1>
            <p className="text-slate-500 text-sm mt-0.5">إنشاء حسابات الأطباء وإدارة العيادات</p>
          </div>
          <button
            onClick={() => { setShowForm(!showForm); setCreateError(''); setSuccessInfo(null); }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2.5 rounded-xl transition text-sm"
          >
            <Plus className="w-4 h-4" />
            إضافة عيادة
          </button>
        </div>

        {/* Success card */}
        {successInfo && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 relative" dir="rtl">
            <button
              onClick={() => setSuccessInfo(null)}
              className="absolute top-3 left-3 text-emerald-400 hover:text-emerald-600"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span className="font-semibold text-emerald-800">تم إنشاء الحساب بنجاح!</span>
            </div>
            <div className="text-sm text-emerald-700 space-y-1">
              <p>👨‍⚕️ <strong>الطبيب:</strong> {successInfo.doctorName}</p>
              <p>🏥 <strong>العيادة:</strong> {successInfo.clinicName}</p>
              <p>📧 <strong>البريد:</strong> {successInfo.doctorEmail}</p>
              <p>🔑 <strong>كلمة المرور:</strong> <span className="font-mono bg-emerald-100 px-2 py-0.5 rounded">{successInfo.doctorPassword}</span></p>
            </div>
            <p className="text-xs text-emerald-600 mt-3 border-t border-emerald-200 pt-2">
              احتفظ بهذه المعلومات — لن تظهر مجدداً
            </p>
          </div>
        )}

        {/* Create form */}
        {showForm && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6" dir="rtl">
            <h2 className="font-semibold text-slate-700 mb-4">إنشاء عيادة جديدة</h2>
            {createError && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-700 text-sm mb-4">{createError}</div>
            )}
            <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">اسم الطبيب</label>
                <input {...register('doctorName')} placeholder="د. محمد العلي" className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                {errors.doctorName && <p className="text-red-500 text-xs mt-1">{errors.doctorName.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">اسم العيادة</label>
                <input {...register('clinicName')} placeholder="عيادة الأسنان التخصصية" className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                {errors.clinicName && <p className="text-red-500 text-xs mt-1">{errors.clinicName.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">البريد الإلكتروني للطبيب</label>
                <input {...register('doctorEmail')} type="email" placeholder="doctor@clinic.com" className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                {errors.doctorEmail && <p className="text-red-500 text-xs mt-1">{errors.doctorEmail.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">كلمة مرور الطبيب</label>
                <input {...register('doctorPassword')} type="password" placeholder="••••••••" className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                {errors.doctorPassword && <p className="text-red-500 text-xs mt-1">{errors.doctorPassword.message}</p>}
              </div>
              <div className="sm:col-span-2 flex gap-3">
                <button type="submit" disabled={isSubmitting} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium px-6 py-2.5 rounded-xl transition text-sm">
                  {isSubmitting
                    ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> جارٍ الإنشاء...</>
                    : <><Plus className="w-4 h-4" /> إنشاء الحساب</>
                  }
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="px-6 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm transition">
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Clinics grid */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {clinics.map((clinic) => (
              <div key={clinic.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:shadow-md transition">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-blue-600" />
                  </div>
                  <span className="text-xs text-slate-400">{clinic.createdAt.split('T')[0]}</span>
                </div>
                <h3 className="font-bold text-slate-800">{clinic.name}</h3>
                <p className="text-sm text-slate-500 mt-0.5">{clinic.doctorName}</p>
                <p className="text-xs text-slate-400 mt-0.5">{clinic.doctorEmail}</p>
              </div>
            ))}
            {clinics.length === 0 && (
              <div className="sm:col-span-3 text-center py-12 text-slate-400">
                <Building2 className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">لا توجد عيادات بعد — ابدأ بإضافة عيادة</p>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
