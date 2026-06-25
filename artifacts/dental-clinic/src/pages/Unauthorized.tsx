import { useLocation } from 'wouter';
import { ShieldX } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function Unauthorized() {
  const [, navigate] = useLocation();
  const { signOut, userRole } = useAuth();

  const handleBack = () => {
    if (userRole === 'superadmin') navigate('/admin');
    else if (userRole === 'doctor') navigate('/doctor');
    else if (userRole === 'secretary') navigate('/secretary');
    else navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" dir="rtl">
      <div className="text-center max-w-sm">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <ShieldX className="w-10 h-10 text-red-500" />
        </div>
        <h1 className="text-2xl font-bold text-slate-800 mb-2">غير مصرح</h1>
        <p className="text-slate-500 mb-8">ليس لديك صلاحية الوصول إلى هذه الصفحة.</p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={handleBack}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-medium transition"
          >
            الرئيسية
          </button>
          <button
            onClick={() => signOut()}
            className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-6 py-2.5 rounded-xl font-medium transition"
          >
            تسجيل الخروج
          </button>
        </div>
      </div>
    </div>
  );
}
