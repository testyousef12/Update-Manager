import { useState, useEffect } from 'react';
import axios from 'axios';
import { Layout } from '../components/shared/Layout';
import { useAuth } from '../contexts/AuthContext';
import { usePatients } from '../hooks/usePatients';
import AddPatientForm from '../components/secretary/AddPatientForm';
import { getTextBeeSettings, saveTextBeeSettings, type TextBeeSettings } from '../firebase/settingsService';
import {
  Plus, Users, Search, FileText,
  MessageSquare, Send, CheckCircle, XCircle, Clock, Zap, Settings, Save,
} from 'lucide-react';
import type { Patient } from '../types';

type SendStatus = 'idle' | 'sending' | 'success' | 'error';

function getTomorrowStr() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

function formatTime(time: string): string {
  if (!time) return '';
  const [h, m] = time.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'مساءً' : 'صباحاً';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${m} ${ampm}`;
}

export default function SecretaryPage() {
  const { clinicId } = useAuth();
  const { patients, loading } = usePatients(clinicId);
  const [view, setView] = useState<'list' | 'add' | 'sms'>('list');
  const [search, setSearch] = useState('');

  // SMS state
  const [statuses, setStatuses] = useState<Record<string, SendStatus>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSendingAll, setIsSendingAll] = useState(false);

  // TextBee settings state
  const [showSettings, setShowSettings] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [tbSettings, setTbSettings] = useState<TextBeeSettings>({
    apiKey: import.meta.env.VITE_TEXTBEE_API_KEY ?? '',
    deviceId: import.meta.env.VITE_TEXTBEE_DEVICE_ID ?? '',
    clinicPhone: '',
    clinicName: '',
  });

  // Load settings from Firestore on mount
  useEffect(() => {
    getTextBeeSettings().then((saved) => {
      if (saved) setTbSettings(saved);
    }).catch(() => null);
  }, []);

  const handleSaveSettings = async () => {
    setSettingsLoading(true);
    setSettingsSaved(false);
    try {
      await saveTextBeeSettings(tbSettings);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 3000);
    } catch {
      // ignore
    } finally {
      setSettingsLoading(false);
    }
  };

  const tomorrowStr = getTomorrowStr();
  const tomorrowPatients = patients.filter(
    (p) => p.nextAppointmentDate === tomorrowStr && p.nextAppointmentTime,
  );
  const filtered = patients.filter(
    (p) => p.fullName.includes(search) || String(p.fileNumber).includes(search),
  );

  const buildMessage = (patient: Patient) =>
    `مرحباً ${patient.fullName}، نذكركم بموعدكم غداً${tbSettings.clinicName ? ` في ${tbSettings.clinicName}` : ' في عيادة الأسنان'} الساعة ${formatTime(patient.nextAppointmentTime)}. نتطلع لرؤيتكم.`;

  const handleSendOne = async (patient: Patient) => {
    const { apiKey, deviceId } = tbSettings;
    if (!apiKey || !deviceId) {
      setStatuses((s) => ({ ...s, [patient.id]: 'error' }));
      setErrors((e) => ({ ...e, [patient.id]: 'أعدّ إعدادات TextBee أولاً' }));
      return;
    }
    setStatuses((s) => ({ ...s, [patient.id]: 'sending' }));
    setErrors((e) => ({ ...e, [patient.id]: '' }));
    try {
      await axios.post(
        `https://api.textbee.dev/api/v1/gateway/devices/${deviceId}/send-sms`,
        { apiKey, recipients: [patient.phoneNumber], message: buildMessage(patient) },
      );
      setStatuses((s) => ({ ...s, [patient.id]: 'success' }));
    } catch (err) {
      const msg = axios.isAxiosError(err)
        ? (err.response?.data?.message ?? err.message)
        : err instanceof Error ? err.message : 'خطأ غير متوقع';
      setStatuses((s) => ({ ...s, [patient.id]: 'error' }));
      setErrors((e) => ({ ...e, [patient.id]: msg as string }));
    }
  };

  const handleSendAll = async () => {
    setIsSendingAll(true);
    const pending = tomorrowPatients.filter((p) => statuses[p.id] !== 'success');
    for (const patient of pending) await handleSendOne(patient);
    setIsSendingAll(false);
  };

  const sentCount = tomorrowPatients.filter((p) => statuses[p.id] === 'success').length;
  const hasCredentials = !!(tbSettings.apiKey && tbSettings.deviceId);

  return (
    <Layout title="واجهة السكرتارية">
      <div className="space-y-5" dir="rtl">
        {/* Header + tabs */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">إدارة المرضى</h1>
            <p className="text-slate-500 text-sm mt-0.5">عرض وإضافة ملفات المرضى وإرسال التذكيرات</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => setView('list')} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium transition ${view === 'list' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              <Users className="w-4 h-4" /> القائمة
            </button>
            <button onClick={() => setView('add')} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium transition ${view === 'add' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              <Plus className="w-4 h-4" /> مريض جديد
            </button>
            <button onClick={() => setView('sms')} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium transition relative ${view === 'sms' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              <MessageSquare className="w-4 h-4" /> تذكيرات SMS
              {tomorrowPatients.length > 0 && (
                <span className="absolute -top-1.5 -left-1.5 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
                  {tomorrowPatients.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ── Add patient ── */}
        {view === 'add' && <AddPatientForm onSuccess={() => setView('list')} />}

        {/* ── Patient list ── */}
        {view === 'list' && (
          <>
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالاسم أو رقم الملف..."
                className="w-full border border-slate-200 rounded-xl pr-9 pl-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                {filtered.length > 0 ? (
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        {['#', 'الاسم', 'الجوال', 'الموعد القادم', 'الرصيد'].map((h) => (
                          <th key={h} className="px-4 py-3 text-right text-xs font-semibold text-slate-600">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filtered.map((p) => {
                        const remaining = p.dentalRows.reduce((s, r) => s + Number(r.price) - Number(r.payment), 0);
                        const isTomorrow = p.nextAppointmentDate === tomorrowStr;
                        return (
                          <tr key={p.id} className="hover:bg-slate-50 transition">
                            <td className="px-4 py-3 font-mono text-slate-500 text-xs">{p.fileNumber}</td>
                            <td className="px-4 py-3 font-medium text-slate-800">{p.fullName}</td>
                            <td className="px-4 py-3 text-slate-500">{p.phoneNumber}</td>
                            <td className="px-4 py-3">
                              {p.nextAppointmentDate ? (
                                <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${isTomorrow ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                                  <FileText className="w-3 h-3" />
                                  {p.nextAppointmentDate}{isTomorrow ? ' ← غداً' : ''}
                                </span>
                              ) : <span className="text-slate-300 text-xs">—</span>}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-xs font-medium px-2 py-1 rounded-full ${remaining > 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                ₪ {remaining.toLocaleString('ar')}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-center py-12 text-slate-400">
                    <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">لا توجد مرضى — ابدأ بإضافة ملف جديد</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ── SMS Tab ── */}
        {view === 'sms' && (
          <div className="space-y-4">

            {/* TextBee Settings Panel */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition"
              >
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4 text-slate-500" />
                  <span className="font-medium text-slate-700 text-sm">إعدادات TextBee</span>
                  {hasCredentials ? (
                    <span className="text-xs bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full border border-emerald-200">مُهيَّأ ✓</span>
                  ) : (
                    <span className="text-xs bg-red-50 text-red-500 px-2 py-0.5 rounded-full border border-red-200">غير مُعدّ</span>
                  )}
                </div>
                <span className="text-slate-400 text-xs">{showSettings ? '▲ إخفاء' : '▼ إظهار'}</span>
              </button>

              {showSettings && (
                <div className="px-5 pb-5 border-t border-slate-100 pt-4 space-y-4" dir="rtl">
                  <p className="text-xs text-slate-500">
                    احصل على بياناتك من <a href="https://textbee.dev" target="_blank" rel="noreferrer" className="text-blue-500 underline">textbee.dev</a> → لوحة التحكم → الأجهزة
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">🔑 API Key</label>
                      <input
                        type="password"
                        value={tbSettings.apiKey}
                        onChange={(e) => setTbSettings((s) => ({ ...s, apiKey: e.target.value }))}
                        placeholder="tb_xxxxxxxxxxxxxxxx"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">📱 Device ID (معرّف الجهاز)</label>
                      <input
                        type="text"
                        value={tbSettings.deviceId}
                        onChange={(e) => setTbSettings((s) => ({ ...s, deviceId: e.target.value }))}
                        placeholder="xxxxxxxxxxxxxxxxxxxxxxxx"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">📞 رقم جوال العيادة (اختياري)</label>
                      <input
                        type="tel"
                        value={tbSettings.clinicPhone}
                        onChange={(e) => setTbSettings((s) => ({ ...s, clinicPhone: e.target.value }))}
                        placeholder="05xxxxxxxx"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">🏥 اسم العيادة في الرسالة</label>
                      <input
                        type="text"
                        value={tbSettings.clinicName}
                        onChange={(e) => setTbSettings((s) => ({ ...s, clinicName: e.target.value }))}
                        placeholder="عيادة الأسنان التخصصية"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {tbSettings.clinicName && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600" dir="rtl">
                      <p className="font-medium mb-1 text-slate-500">معاينة الرسالة:</p>
                      <p>مرحباً <span className="text-blue-600">[اسم المريض]</span>، نذكركم بموعدكم غداً في {tbSettings.clinicName} الساعة <span className="text-blue-600">[الوقت]</span>. نتطلع لرؤيتكم.</p>
                    </div>
                  )}

                  <button
                    onClick={handleSaveSettings}
                    disabled={settingsLoading}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium px-5 py-2.5 rounded-xl transition text-sm"
                  >
                    {settingsLoading
                      ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> جارٍ الحفظ...</>
                      : settingsSaved
                      ? <><CheckCircle className="w-4 h-4" /> تم الحفظ!</>
                      : <><Save className="w-4 h-4" /> حفظ الإعدادات</>
                    }
                  </button>
                </div>
              )}
            </div>

            {/* Summary + auto-send */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
                <div>
                  <h2 className="font-bold text-slate-800">تذكيرات مواعيد الغد</h2>
                  <p className="text-sm text-slate-500 mt-0.5">
                    {tomorrowPatients.length === 0
                      ? 'لا توجد مواعيد غداً'
                      : `${tomorrowPatients.length} مريض — تم الإرسال لـ ${sentCount}`}
                  </p>
                </div>
                {tomorrowPatients.length > 0 && (
                  <button
                    onClick={handleSendAll}
                    disabled={isSendingAll || sentCount === tomorrowPatients.length || !hasCredentials}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium px-5 py-2.5 rounded-xl transition text-sm"
                  >
                    {isSendingAll ? (
                      <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> جارٍ الإرسال...</>
                    ) : sentCount === tomorrowPatients.length ? (
                      <><CheckCircle className="w-4 h-4" /> تم الإرسال للجميع</>
                    ) : (
                      <><Zap className="w-4 h-4" /> إرسال تلقائي للجميع</>
                    )}
                  </button>
                )}
              </div>

              {tomorrowPatients.length > 0 && (
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div
                    className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${(sentCount / tomorrowPatients.length) * 100}%` }}
                  />
                </div>
              )}
            </div>

            {/* Patient message cards — chat-style RTL */}
            {tomorrowPatients.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-400 bg-white rounded-2xl border border-slate-200">
                <Clock className="w-12 h-12 opacity-30" />
                <p className="text-sm">لا توجد مواعيد مجدولة لغداً</p>
                <p className="text-xs text-slate-300">ستظهر هنا المواعيد تلقائياً عند إضافتها</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tomorrowPatients.map((patient) => {
                  const status = statuses[patient.id] ?? 'idle';
                  const errMsg = errors[patient.id];
                  const msgText = buildMessage(patient);
                  return (
                    <div key={patient.id} className="flex flex-col items-end gap-1.5">
                      {/* Sender label */}
                      <div className="flex items-center gap-2 pl-1">
                        <span className="text-xs text-slate-400">{patient.phoneNumber}</span>
                        <span className="font-semibold text-sm text-slate-700">{patient.fullName}</span>
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs shrink-0">
                          {patient.fullName.charAt(0)}
                        </div>
                      </div>

                      {/* Message bubble */}
                      <div
                        className={`relative max-w-[85%] rounded-2xl rounded-tl-md px-4 py-3 shadow-sm border transition ${
                          status === 'success'
                            ? 'bg-emerald-50 border-emerald-200'
                            : status === 'error'
                            ? 'bg-red-50 border-red-200'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <p className="text-sm text-slate-700 leading-relaxed">{msgText}</p>
                        <div className="flex items-center justify-between gap-3 mt-2 pt-2 border-t border-slate-100">
                          <div className="flex items-center gap-1 text-xs text-slate-400">
                            <span>📅 {patient.nextAppointmentDate}</span>
                            <span>⏰ {formatTime(patient.nextAppointmentTime)}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {status === 'success' && (
                              <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                                <CheckCircle className="w-3.5 h-3.5" /> أُرسلت
                              </span>
                            )}
                            {status === 'error' && errMsg && (
                              <span className="text-xs text-red-500">⚠️ {errMsg}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Send button — aligned right */}
                      <button
                        onClick={() => handleSendOne(patient)}
                        disabled={status === 'sending' || status === 'success'}
                        className={`flex items-center gap-1.5 text-xs font-medium px-4 py-1.5 rounded-xl transition whitespace-nowrap ${
                          status === 'success' ? 'bg-emerald-50 text-emerald-500 cursor-default border border-emerald-200' :
                          status === 'error' ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200' :
                          status === 'sending' ? 'bg-blue-50 text-blue-400 cursor-wait border border-blue-100' :
                          'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                        }`}
                      >
                        {status === 'sending' && <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />}
                        {status === 'success' && <CheckCircle className="w-3 h-3" />}
                        {status === 'error' && <XCircle className="w-3 h-3" />}
                        {status === 'idle' && <Send className="w-3 h-3" />}
                        {status === 'success' ? 'تم الإرسال' : status === 'error' ? 'إعادة الإرسال' : status === 'sending' ? 'جارٍ الإرسال...' : 'إرسال الرسالة'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
