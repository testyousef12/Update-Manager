import { Layout } from '../../components/shared/Layout';
import WarehouseTab from '../../components/doctor/WarehouseTab';
import { Package } from 'lucide-react';

export default function WarehousePage() {
  return (
    <Layout>
      <div className="space-y-5" dir="rtl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Package className="w-5 h-5 text-amber-600" />
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">إدارة المخزن</h1>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm">متابعة المواد الطبية والأدوية والموردين وحالة الدفع</p>
        </div>
        <WarehouseTab />
      </div>
    </Layout>
  );
}
