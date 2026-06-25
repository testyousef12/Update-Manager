import { useState, useEffect } from 'react';
import {
  MessageSquare, Send, CheckCircle, XCircle, Clock,
  Settings, Eye, EyeOff, Save, Loader2, Wallet,
} from 'lucide-react';
import type { Patient } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { getClinicSettings, saveClinicSettings } from '../../firebase/firestoreService';

interface Props { patients: Patient[] }
type SendStatus = 'idle' | 'sending' | 'success' | 'error';

function getUpcomingPatients(patients: Patient[]): Patient[] {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];
  return patients.filter((p) => p.nextAppointmentDate === tomorrowStr && p.nextAppointmentTime);
}

function formatTime(time: string): string {
  if (!time) return '';
  const [h, m] = time.split(':');
  const hour = parseInt(h);
  return `${hour % 12 || 12}:${m} ${hour >= 12 ? 'مساءً' : 'صباحاً'}`;
}

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function sendViaSMS(token: string, sender: string, mobile: string, text: string) {
  const res = await fetch(`${API_BASE}/api/sms/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, sender, mobile, text }),
  });
  return res.json() as Promise<{ ok: boolean; error?: string; code?: string }>;
}

async function checkBalance(token: string) {
  const res = await fetch(`${API_BASE}/api/sms/balance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  return res.json() as Promise<{ ok: boolean; balance?: string; error?: string }>;
}

export function SMSReminders({ patients }: Props) {
  const { clinicId } = useAuth();
  const upcoming = getUpcomingPatients(patients);

  // Settings state
  const [showSettings, setShowSettings] = useState(false);
  const [token, setToken] = useState('');
  const [sender, setSender] = useState('');
  const [autoSend, setAutoSend] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [balance, setBalance] = useState<string | null>(null);
  const [checkingBalance, setCheckingBalance] = useState(false);

  // Send state
  const [statuses, setStatuses] = useState<Record<string, SendStatus>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!clinicId) return;
    getClinicSettings(clinicId).then((s) => {
      if (s.hotSmsToken) setToken(s.hotSmsToken);
      if (s.hotSmsSender) setSender(s.hotSmsSender);
      if (s.hotSmsAutoSend !== undefined) setAutoSend(s.hotSmsAutoSend);
    }).catch(() => null);
  }, [clinicId]);

  const saveSettings = async () => {
    if (!clinicId) return;
    setSettingsSaving(true);
    await saveClinicSettings(clinicId, { hotSmsToken: token, hotSmsSender: sender, hotSmsAutoSend: autoSend });
    setSettingsSaving(false);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 3000);
  };

  const handleCheckBalance = async () => {
    if (!token) return;
    setCheckingBalance(true);
    const res = await checkBalance(token);
    setBalance(res.ok ? (res.balance ?? '0') : (res.error ?? 'خطأ'));
    setCheckingBalance(false);
  };

  const sendReminder = async (patient: Patient) => {
    if (!token || !sender) {
      setStatuses((s) => ({ ...s, [patient.id]: 'error' }));
      setErrors((e) => ({ ...e, [patient.id]: 'يرجى إعداد رمز API واسم المرسل أولاً' }));
      return;
    }
    setStatuses((s) => ({ ...s, [patient.id]: 'sending' }));
    setErrors((e) => ({ ...e, [patient.id]: '' }));

    const text = `مرحباً ${patient.fullName}، نذكركم بموعدكم غداً في عيادة الأسنان الساعة ${formatTime(patient.nextAppointmentTime)}. نتطلع لرؤيتكم.`;
    const result = await sendViaSMS(token, sender, patient.phoneNumber, text);

    if (result.ok) {
      setStatuses((s) => ({ ...s, [patient.id]: 'success' }));
    } else {
      setStatuses((s) => ({ ...s, [patient.id]: 'error' }));
      setErrors((e) => ({ ...e, [patient.id]: result.error ?? 'خطأ غير متوقع' }));
    }
  };

  const sendAll = async () => {
    for (const p of upcoming) {
      if (statuses[p.id] !== 'success') await sendReminder(p);
    }
  };

  return (
    <div className="space-y-4" dir="rtl">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-blue-600" />
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            تذكيرات HotSMS
          </span>
          {upcoming.length > 0 && (
            <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-0.5 rounded-full">
              {upcoming.length}
            </span>
          )}
        </div>
        <button
          onClick={() => setShowSettings((v) => !v)}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-blue-600 transition"
        >
          <Settings className="w-3.5 h-3.5" />
          الإعدادات
        </button>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-4">
          <h4 className="font-semibold text-slate-700 dark:text-slate-200 text-sm">بيانات الاعتماد</h4>

          {/* API Token */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              رمز API (HotSMS)
            </label>
            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="api_token من لوحة HotSMS"
                className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white pr-10"
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {token && (
              <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                {token.slice(0, 6)}{'•'.repeat(Math.max(0, token.length - 10))}{token.slice(-4)}
              </p>
            )}
          </div>

          {/* Sender */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              اسم المرسل
            </label>
            <input
              type="text"
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              placeholder="مثال: VETNITY"
              maxLength={11}
              className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-white"
            />
            <p className="text-[10px] text-slate-400 mt-0.5">الاسم الذي يظهر للمستلم بدلاً من الرقم (حد أقصى 11 حرف)</p>
          </div>

          {/* Auto send toggle */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-600 dark:text-slate-300">تفعيل الإرسال التلقائي</span>
            <button
              onClick={() => setAutoSend((v) => !v)}
              className={`w-12 h-6 rounded-full transition-colors relative ${autoSend ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}
            >
              <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${autoSend ? 'left-6' : 'left-0.5'}`} />
            </button>
          </div>

          {/* Actions */}
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={saveSettings}
              disabled={settingsSaving}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition disabled:opacity-60"
            >
              {settingsSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : settingsSaved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {settingsSaved ? 'تم الحفظ!' : 'حفظ الإعدادات'}
            </button>
            <button
              onClick={handleCheckBalance}
              disabled={!token || checkingBalance}
              className="flex items-center gap-1.5 bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 text-slate-700 dark:text-slate-200 text-sm font-medium px-4 py-2 rounded-lg transition disabled:opacity-50"
            >
              {checkingBalance ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wallet className="w-4 h-4" />}
              فحص الرصيد
            </button>
          </div>

          {balance !== null && (
            <div className={`text-sm px-3 py-2 rounded-lg ${balance.match(/^\d/) ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400' : 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'}`}>
              {balance.match(/^\d/) ? `✓ الرصيد: ${balance} رسالة` : `✗ ${balance}`}
            </div>
          )}
        </div>
      )}

      {/* Patients list */}
      {upcoming.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-3 text-slate-400">
          <Clock className="w-10 h-10" />
          <p className="text-sm">لا توجد مواعيد غداً تحتاج تذكيراً</p>
        </div>
      ) : (
        <>
          {upcoming.length > 1 && (
            <button
              onClick={sendAll}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition"
            >
              <Send className="w-4 h-4" />
              إرسال تذكير للكل ({upcoming.length})
            </button>
          )}

          <div className="space-y-2.5">
            {upcoming.map((patient) => {
              const status = statuses[patient.id] ?? 'idle';
              const errMsg = errors[patient.id];
              return (
                <div key={patient.id} className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl gap-3 shadow-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-100 text-sm truncate">{patient.fullName}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {patient.nextAppointmentDate} — {formatTime(patient.nextAppointmentTime)}
                    </p>
                    <p className="text-xs text-slate-400 font-mono">{patient.phoneNumber}</p>
                    {errMsg && <p className="text-xs text-red-500 mt-1">{errMsg}</p>}
                  </div>
                  <button
                    onClick={() => sendReminder(patient)}
                    disabled={status === 'sending' || status === 'success'}
                    className={`flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-lg transition whitespace-nowrap shrink-0 ${
                      status === 'success' ? 'bg-emerald-50 text-emerald-600 cursor-default dark:bg-emerald-900/20'
                      : status === 'error' ? 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/20'
                      : status === 'sending' ? 'bg-blue-50 text-blue-400 cursor-wait'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {status === 'sending' && <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />}
                    {status === 'success' && <CheckCircle className="w-4 h-4" />}
                    {status === 'error' && <XCircle className="w-4 h-4" />}
                    {status === 'idle' && <Send className="w-4 h-4" />}
                    {status === 'success' ? 'تم الإرسال' : status === 'error' ? 'إعادة' : status === 'sending' ? 'جارٍ...' : 'إرسال'}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      <p className="text-[10px] text-slate-400 text-center">الرسائل تُرسل عبر HotSMS API</p>
    </div>
  );
}
