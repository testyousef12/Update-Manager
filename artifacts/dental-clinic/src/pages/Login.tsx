import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext';
import { Stethoscope, Eye, EyeOff, LogIn, Phone } from 'lucide-react';

const schema = z.object({
  email: z.string().email('البريد الإلكتروني غير صالح'),
  password: z.string().min(6, 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'),
});

type FormData = z.infer<typeof schema>;

export default function Login() {
  const { signIn, userRole, currentUser, loading } = useAuth();
  const [, navigate] = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setAuthError('');
    try {
      await signIn(data.email, data.password);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setAuthError('البريد الإلكتروني أو كلمة المرور غير صحيحة');
      } else if (code === 'auth/too-many-requests') {
        setAuthError('تم تجاوز عدد المحاولات المسموح بها، يرجى المحاولة لاحقاً');
      } else {
        setAuthError('حدث خطأ أثناء تسجيل الدخول، يرجى المحاولة مجدداً');
      }
    }
  };

  useEffect(() => {
    if (!loading && userRole === 'superadmin') navigate('/admin');
    else if (!loading && userRole === 'doctor') navigate('/doctor');
    else if (!loading && userRole === 'secretary') navigate('/secretary');
  }, [userRole, loading, navigate]);

  if (currentUser && !loading && !userRole) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 flex flex-col items-center justify-center p-4" dir="rtl">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 text-center space-y-4">
          <div className="text-5xl">⚠️</div>
          <h2 className="text-xl font-bold text-slate-800">تم تسجيل الدخول بنجاح</h2>
          <p className="text-slate-600 text-sm leading-relaxed">
            لكن لا يوجد ملف مستخدم في قاعدة البيانات.
          </p>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-right space-y-3">
            <p className="text-amber-800 text-sm font-semibold">يجب إنشاء مستند في Firestore:</p>
            <div className="bg-white border border-amber-100 rounded-lg p-3 space-y-1">
              <p className="text-amber-700 text-xs">المجموعة: <strong className="font-mono">users</strong></p>
              <p className="text-amber-700 text-xs">اسم المستند (Document ID):</p>
              <p className="text-amber-900 text-xs font-mono bg-amber-100 px-2 py-1.5 rounded break-all select-all">
                {currentUser.uid}
              </p>
            </div>
            <div className="text-xs text-amber-700 space-y-1 border-t border-amber-200 pt-2">
              <p className="font-semibold mb-1">الحقول المطلوبة (حسب الدور):</p>
              <p>• للمشرف: <span className="font-mono">role = superadmin</span> &nbsp;|&nbsp; <span className="font-mono">clinicId = ""</span></p>
              <p>• للطبيب: <span className="font-mono">role = doctor</span> &nbsp;|&nbsp; <span className="font-mono">clinicId = clinic_{currentUser.uid}</span></p>
              <p>• <span className="font-mono">displayName</span> و <span className="font-mono">email</span> مطلوبان دائماً</p>
            </div>
          </div>
          <button
            onClick={() => { void import('../firebase/config').then(m => import('firebase/auth').then(fa => fa.signOut(m.auth))); }}
            className="text-sm text-slate-500 underline hover:text-slate-700"
          >
            تسجيل الخروج والمحاولة مجدداً
          </button>
        </div>
        <IconTeamFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 flex flex-col items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-10 text-center">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4 backdrop-blur">
              <Stethoscope className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white">نظام إدارة العيادة</h1>
            <p className="text-blue-100 text-sm mt-1">تسجيل الدخول إلى حسابك</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="p-8 space-y-5">
            {authError && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-700 text-sm text-center">
                {authError}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">البريد الإلكتروني</label>
              <input
                {...register('email')}
                type="email"
                placeholder="you@example.com"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">كلمة المرور</label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 pl-12 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  دخول
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-slate-400 text-xs mt-4">
          نظام متكامل لإدارة عيادة الأسنان
        </p>
      </div>

      <IconTeamFooter />
    </div>
  );
}

function IconTeamFooter() {
  return (
    <div className="mt-6 flex items-center gap-2 bg-white/10 backdrop-blur rounded-xl px-4 py-2.5 border border-white/20">
      <div className="w-6 h-6 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-md flex items-center justify-center shrink-0">
        <span className="text-white text-[9px] font-black">IC</span>
      </div>
      <div>
        <p className="text-[10px] font-bold text-white/80 tracking-wider">ICON TEAM</p>
        <a
          href="tel:+972592853342"
          className="flex items-center gap-1 text-[10px] text-blue-300 hover:text-blue-200 font-mono"
          dir="ltr"
        >
          <Phone className="w-3 h-3" />
          +972592853342
        </a>
      </div>
    </div>
  );
}
