import { Layout } from '../../components/shared/Layout';
import AppearanceTab from '../../components/doctor/AppearanceTab';
import { ImageIcon } from 'lucide-react';

export default function AppearancePage() {
  return (
    <Layout>
      <div className="space-y-5" dir="rtl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ImageIcon className="w-5 h-5 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">مظهر العيادة</h1>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm">تخصيص صورة خلفية العيادة لجميع الصفحات</p>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5">
          <AppearanceTab />
        </div>
      </div>
    </Layout>
  );
}
