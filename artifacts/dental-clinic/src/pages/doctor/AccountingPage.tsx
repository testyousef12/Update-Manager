import { Layout } from '../../components/shared/Layout';
import AccountingTab from '../../components/doctor/AccountingTab';
import { Calculator } from 'lucide-react';

export default function AccountingPage() {
  return (
    <Layout>
      <div className="space-y-5" dir="rtl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Calculator className="w-5 h-5 text-purple-600" />
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">المحاسبة</h1>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm">إدارة الرواتب والفواتير التشغيلية والملخص المالي</p>
        </div>
        <AccountingTab />
      </div>
    </Layout>
  );
}
