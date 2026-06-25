import { Layout } from '../../components/shared/Layout';
import StatisticsTab from '../../components/doctor/StatisticsTab';
import { BarChart2 } from 'lucide-react';

export default function StatisticsPage() {
  return (
    <Layout>
      <div className="space-y-5" dir="rtl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BarChart2 className="w-5 h-5 text-emerald-600" />
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">الإحصائيات والتقارير</h1>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm">تقارير المرضى والإيرادات والمخزون مع رسوم بيانية تفاعلية</p>
        </div>
        <StatisticsTab />
      </div>
    </Layout>
  );
}
