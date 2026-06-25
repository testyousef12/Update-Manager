import { Layout } from '../../components/shared/Layout';
import DoctorManagement from '../../components/doctor/DoctorManagement';
import { Stethoscope } from 'lucide-react';

export default function DoctorsPage() {
  return (
    <Layout>
      <div className="space-y-5" dir="rtl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Stethoscope className="w-5 h-5 text-indigo-600" />
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">إدارة الأطباء</h1>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm">إضافة وإدارة حسابات الأطباء الإضافيين في العيادة</p>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5">
          <DoctorManagement />
        </div>
      </div>
    </Layout>
  );
}
