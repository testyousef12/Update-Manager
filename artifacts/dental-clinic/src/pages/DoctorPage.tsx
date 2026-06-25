import { Layout } from '../components/shared/Layout';
import DoctorDashboard from '../components/doctor/DoctorDashboard';

export default function DoctorPage() {
  return (
    <Layout title="لوحة الطبيب">
      <DoctorDashboard />
    </Layout>
  );
}
