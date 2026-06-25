import type { Patient } from '../../types';

interface Props {
  patient: Patient;
}

export function FinancialSummary({ patient }: Props) {
  const totalDue = patient.dentalRows.reduce((sum, r) => sum + Number(r.price), 0);
  const totalPaid = patient.dentalRows.reduce((sum, r) => sum + Number(r.payment), 0);
  const remaining = totalDue - totalPaid;

  const cards = [
    { label: 'إجمالي المطلوب', value: totalDue, color: 'blue', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-100' },
    { label: 'إجمالي المدفوع', value: totalPaid, color: 'emerald', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100' },
    { label: 'المبلغ المتبقي', value: remaining, color: remaining > 0 ? 'red' : 'emerald', bg: remaining > 0 ? 'bg-red-50' : 'bg-emerald-50', text: remaining > 0 ? 'text-red-700' : 'text-emerald-700', border: remaining > 0 ? 'border-red-100' : 'border-emerald-100' },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">{patient.fullName}</h3>
          <p className="text-sm text-slate-500">ملف رقم: {patient.fileNumber}</p>
        </div>
        <span className={`text-xs px-3 py-1 rounded-full font-medium ${patient.gender === 'male' ? 'bg-blue-50 text-blue-600' : 'bg-pink-50 text-pink-600'}`}>
          {patient.gender === 'male' ? 'ذكر' : 'أنثى'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {cards.map((card) => (
          <div key={card.label} className={`${card.bg} border ${card.border} rounded-xl p-4 text-center`}>
            <p className="text-xs text-slate-500 mb-1">{card.label}</p>
            <p className={`text-xl font-bold ${card.text}`}>
              ₪ {card.value.toLocaleString('ar')}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
