import { Layout } from '../../components/shared/Layout';
import SecretaryManagement from '../../components/doctor/SecretaryManagement';
import { UserCog } from 'lucide-react';

export default function SecretariesPage() {
  return (
    <Layout>
      <div className="space-y-5" dir="rtl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <UserCog className="w-5 h-5 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">إدارة السكرتارية</h1>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm">إضافة وإدارة حسابات السكرتاريا المرتبطة بالعيادة</p>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5">
          <SecretaryManagement />
        </div>
      </div>
    </Layout>
  );
}
