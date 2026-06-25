import { useState } from 'react';
import axios from 'axios';
import { MessageSquare, Send, CheckCircle, XCircle, Clock } from 'lucide-react';
import type { Patient } from '../../types';

interface Props {
  patients: Patient[];
}

type SendStatus = 'idle' | 'sending' | 'success' | 'error';

function getUpcomingPatients(patients: Patient[]): Patient[] {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  return patients.filter((p) => p.nextAppointmentDate === tomorrowStr && p.nextAppointmentTime);
}

function formatTime(time: string): string {
  if (!time) return '';
  const [h, m] = time.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'مساءً' : 'صباحاً';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${m} ${ampm}`;
}

export function SMSReminders({ patients }: Props) {
  const upcoming = getUpcomingPatients(patients);
  const [statuses, setStatuses] = useState<Record<string, SendStatus>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const sendReminder = async (patient: Patient) => {
    const apiKey = import.meta.env.VITE_TEXTBEE_API_KEY;
    const deviceId = import.meta.env.VITE_TEXTBEE_DEVICE_ID;

    if (!apiKey || !deviceId) {
      setStatuses((s) => ({ ...s, [patient.id]: 'error' }));
      setErrors((e) => ({ ...e, [patient.id]: 'مفاتيح TextBee غير مُعدَّة في المتغيرات البيئية' }));
      return;
    }

    setStatuses((s) => ({ ...s, [patient.id]: 'sending' }));
    setErrors((e) => ({ ...e, [patient.id]: '' }));

    const message = `مرحباً ${patient.fullName}، نذكركم بموعدكم غداً في عيادة الأسنان الساعة ${formatTime(patient.nextAppointmentTime)}. نتطلع لرؤيتكم.`;

    try {
      await axios.post('https://api.textbee.dev/api/v1/gateway/devices/' + deviceId + '/send-sms', {
        apiKey,
        recipients: [patient.phoneNumber],
        message,
      });
      setStatuses((s) => ({ ...s, [patient.id]: 'success' }));
    } catch (err) {
      const message = axios.isAxiosError(err) ? err.response?.data?.message ?? err.message : 'خطأ غير متوقع';
      setStatuses((s) => ({ ...s, [patient.id]: 'error' }));
      setErrors((e) => ({ ...e, [patient.id]: message }));
    }
  };

  if (upcoming.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 gap-3 text-slate-400">
        <Clock className="w-10 h-10" />
        <p className="text-sm">لا توجد مواعيد غداً تحتاج تذكيراً</p>
      </div>
    );
  }

  return (
    <div className="space-y-3" dir="rtl">
      {upcoming.map((patient) => {
        const status = statuses[patient.id] ?? 'idle';
        const errMsg = errors[patient.id];

        return (
          <div key={patient.id} className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-xl gap-3">
            <div className="min-w-0">
              <p className="font-medium text-slate-800 text-sm truncate">{patient.fullName}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {patient.nextAppointmentDate} — {formatTime(patient.nextAppointmentTime)}
              </p>
              <p className="text-xs text-slate-400">{patient.phoneNumber}</p>
              {errMsg && <p className="text-xs text-red-500 mt-1">{errMsg}</p>}
            </div>

            <button
              onClick={() => sendReminder(patient)}
              disabled={status === 'sending' || status === 'success'}
              className={`flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-lg transition whitespace-nowrap ${
                status === 'success'
                  ? 'bg-emerald-50 text-emerald-600 cursor-default'
                  : status === 'error'
                  ? 'bg-red-50 text-red-600 hover:bg-red-100'
                  : status === 'sending'
                  ? 'bg-blue-50 text-blue-400 cursor-wait'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {status === 'sending' && <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />}
              {status === 'success' && <CheckCircle className="w-4 h-4" />}
              {status === 'error' && <XCircle className="w-4 h-4" />}
              {status === 'idle' && <Send className="w-4 h-4" />}
              {status === 'success' ? 'تم الإرسال' : status === 'error' ? 'إعادة الإرسال' : status === 'sending' ? 'جاري...' : 'إرسال تذكير'}
            </button>
          </div>
        );
      })}

      <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
        <MessageSquare className="w-3.5 h-3.5" />
        <span>التذكيرات تُرسل عبر TextBee SMS API</span>
      </div>
    </div>
  );
}
