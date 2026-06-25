import { useState, useEffect } from 'react';
import { Layout } from '../components/shared/Layout';
import { useAuth } from '../contexts/AuthContext';
import { usePatients } from '../hooks/usePatients';
import AddPatientForm from '../components/secretary/AddPatientForm';
import { getClinicSettings, saveClinicSettings } from '../firebase/firestoreService';
import {
  Plus, Users, Search, FileText, MessageSquare, Send,
  CheckCircle, XCircle, Clock, Zap, Settings, Save,
  Eye, EyeOff, Loader2, Wallet, ChevronDown,
} from 'lucide-react';
import type { Patient } from '../types';

type SendStatus = 'idle' | 'sending' | 'success' | 'error';
type ViewMode = 'list' | 'add' | 'sms';

// ── Message Templates ──────────────────────────────────────────────────────────
interface Template {
  id: string;
  label: string;
  icon: string;
  build: (p: Patient, clinicName: string) => string;
}

function fmtTime(time: string) {
  if (!time) return '';
  const [h, m] = time.split(':');
  const hour = parseInt(h);
  return `${hour % 12 || 12}:${m} ${hour >= 12 ? 'مساءً' : 'صباحاً'}`;
}

const TEMPLATES: Template[] = [
  {
    id: 'reminder_tomorrow',
    label: 'تذكير موعد الغد',
    icon: '🗓️',
    build: (p, clinic) =>
      `مرحباً ${p.fullName}، نذكركم بموعدكم غداً${clinic ? ` في ${clinic}` : ' في عيادة الأسنان'} الساعة ${fmtTime(p.nextAppointmentTime)}. نتطلع لرؤيتكم.`,
  },
  {
    id: 'confirm_appt',
    label: 'تأكيد الموعد',
    icon: '✅',
    build: (p, clinic) =>
      `عزيزنا ${p.fullName}، نرجو تأكيد موعدكم بتاريخ ${p.nextAppointmentDate} الساعة ${fmtTime(p.nextAppointmentTime)}${clinic ? ` في ${clinic}` : ''}. للتأكيد أو الإلغاء يرجى الرد على هذه الرسالة.`,
  },
  {
    id: 'followup',
    label: 'دعوة للمتابعة',
    icon: '🔁',
    build: (p, clinic) =>
      `مرحباً ${p.fullName}، لم نراكم منذ فترة!${clinic ? ` فريق ${clinic}` : ' عيادتنا'} يرحب بكم لجلسة متابعة. تواصلوا معنا لحجز موعد مناسب.`,
  },
  {
    id: 'payment_reminder',
    label: 'تذكير بالمستحقات',
    icon: '💳',
    build: (p, clinic) => {
      const remaining = p.dentalRows.reduce((s, r) => s + Number(r.price) - Number(r.payment), 0);
      return `عزيزنا ${p.fullName}، نذكركم بوجود مبلغ مستحق بقيمة ₪${remaining.toLocaleString()}${clinic ? ` لصالح ${clinic}` : ''}. شكراً لتعاملكم معنا.`;
    },
  },
  {
    id: 'welcome',
    label: 'ترحيب بمريض جديد',
    icon: '👋',
    build: (p, clinic) =>
      `أهلاً وسهلاً ${p.fullName}! يسعدنا انضمامكم لعائلة${clinic ? ` ${clinic}` : ' عيادتنا'}. نحن هنا لخدمتكم في أي وقت.`,
  },
  {
    id: 'custom',
    label: 'رسالة مخصصة',
    icon: '✏️',
    build: () => '',
  },
];

function getTomorrowStr() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

const API_BASE = import.meta.env.BASE_URL?.replace(/\/$/, '') ?? '';

async function sendHotSMS(token: string, sender: string, mobile: string, text: string) {
  const res = await fetch(`${API_BASE}/api/sms/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, sender, mobile, text }),
  });
  return res.json() as Promise<{ ok: boolean; error?: string; code?: string }>;
}

async function fetchBalance(token: string) {
  const res = await fetch(`${API_BASE}/api/sms/balance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  return res.json() as Promise<{ ok: boolean; balance?: string; error?: string }>;
}

// ── Component ──────────────────────────────────────────────────────────────────
export default function SecretaryPage() {
  const { clinicId } = useAuth();
  const { patients, loading } = usePatients(clinicId);
  const [view, setView] = useState<ViewMode>('list');
  const [search, setSearch] = useState('');

  // HotSMS settings
  const [token, setToken] = useState('');
  const [sender, setSender] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [balance, setBalance] = useState<string | null>(null);
  const [checkingBalance, setCheckingBalance] = useState(false);

  // SMS send state
  const [selectedTemplate, setSelectedTemplate] = useState<string>('reminder_tomorrow');
  const [customMsg, setCustomMsg] = useState('');
  const [statuses, setStatuses] = useState<Record<string, SendStatus>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSendingAll, setIsSendingAll] = useState(false);

  // Target patients filter: tomorrow / all / custom search
  const [smsTarget, setSmsTarget] = useState<'tomorrow' | 'all'>('tomorrow');
  const [smsSearch, setSmsSearch] = useState('');

  useEffect(() => {
    if (!clinicId) return;
    getClinicSettings(clinicId).then((s) => {
      if (s.hotSmsToken) setToken(s.hotSmsToken);
      if (s.hotSmsSender) setSender(s.hotSmsSender);
    }).catch(() => null);
  }, [clinicId]);

  const saveSettings = async () => {
    if (!clinicId) return;
    setSettingsSaving(true);
    await saveClinicSettings(clinicId, { hotSmsToken: token, hotSmsSender: sender });
    setSettingsSaving(false);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 3000);
  };

  const handleCheckBalance = async () => {
    if (!token) return;
    setCheckingBalance(true);
    const res = await fetchBalance(token);
    setBalance(res.ok ? (res.balance ?? '0') : (res.error ?? 'خطأ'));
    setCheckingBalance(false);
  };

  const tomorrowStr = getTomorrowStr();
  const tomorrowPatients = patients.filter(
    (p) => p.nextAppointmentDate === tomorrowStr && p.nextAppointmentTime,
  );
  const filtered = patients.filter(
    (p) => p.fullName.includes(search) || String(p.fileNumber).includes(search),
  );

  // SMS target list
  const smsCandidates = (smsTarget === 'tomorrow' ? tomorrowPatients : patients).filter(
    (p) => !smsSearch || p.fullName.includes(smsSearch) || p.phoneNumber.includes(smsSearch),
  );

  const getTemplate = () => TEMPLATES.find((t) => t.id === selectedTemplate)!;
  const buildMessage = (p: Patient) => {
    if (selectedTemplate === 'custom') return customMsg;
    return getTemplate().build(p, clinicName);
  };

  const handleSendOne = async (patient: Patient) => {
    if (!token || !sender) {
      setStatuses((s) => ({ ...s, [patient.id]: 'error' }));
      setErrors((e) => ({ ...e, [patient.id]: 'أعدّ إعدادات HotSMS أولاً' }));
      return;
    }
    const text = buildMessage(patient);
    if (!text.trim()) {
      setStatuses((s) => ({ ...s, [patient.id]: 'error' }));
      setErrors((e) => ({ ...e, [patient.id]: 'نص الرسالة فارغ' }));
      return;
    }
    setStatuses((s) => ({ ...s, [patient.id]: 'sending' }));
    setErrors((e) => ({ ...e, [patient.id]: '' }));
    const result = await sendHotSMS(token, sender, patient.phoneNumber, text);
    if (result.ok) {
      setStatuses((s) => ({ ...s, [patient.id]: 'success' }));
    } else {
      setStatuses((s) => ({ ...s, [patient.id]: 'error' }));
      setErrors((e) => ({ ...e, [patient.id]: result.error ?? 'خطأ غير متوقع' }));
    }
  };

  const handleSendAll = async () => {
    setIsSendingAll(true);
    for (const p of smsCandidates) {
      if (statuses[p.id] !== 'success') await handleSendOne(p);
    }
    setIsSendingAll(false);
  };

  const sentCount = smsCandidates.filter((p) => statuses[p.id] === 'success').length;
  const hasCredentials = !!(token && sender);

  return (
    <Layout title="واجهة السكرتارية">
      <div className="space-y-5" dir="rtl">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">إدارة المرضى</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">عرض وإضافة ملفات المرضى وإرسال التذكيرات</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {(['list', 'add', 'sms'] as ViewMode[]).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`relative flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                  view === v
                    ? v === 'sms' ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
              >
                {v === 'list' && <><Users className="w-4 h-4" /> القائمة</>}
                {v === 'add' && <><Plus className="w-4 h-4" /> مريض جديد</>}
                {v === 'sms' && (
                  <>
                    <MessageSquare className="w-4 h-4" /> إرسال SMS
                    {tomorrowPatients.length > 0 && (
                      <span className="absolute -top-1.5 -left-1.5 w-5 h-5 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                        {tomorrowPatients.length}
                      </span>
                    )}
                  </>
                )}
              </button>
            ))}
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
                type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالاسم أو رقم الملف..."
                className="w-full border border-slate-200 dark:border-slate-600 rounded-xl pr-9 pl-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 dark:text-white"
              />
            </div>
            {loading ? (
              <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
            ) : (
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                {filtered.length > 0 ? (
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-700 border-b border-slate-200 dark:border-slate-600">
                      <tr>{['#', 'الاسم', 'الجوال', 'الموعد القادم', 'الرصيد'].map((h) => (
                        <th key={h} className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-300">{h}</th>
                      ))}</tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                      {filtered.map((p) => {
                        const remaining = p.dentalRows.reduce((s, r) => s + Number(r.price) - Number(r.payment), 0);
                        const isTomorrow = p.nextAppointmentDate === tomorrowStr;
                        return (
                          <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                            <td className="px-4 py-3 font-mono text-slate-500 text-xs">{p.fileNumber}</td>
                            <td className="px-4 py-3 font-medium text-slate-800 dark:text-white">{p.fullName}</td>
                            <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{p.phoneNumber}</td>
                            <td className="px-4 py-3">
                              {p.nextAppointmentDate ? (
                                <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${isTomorrow ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                                  <FileText className="w-3 h-3" />{p.nextAppointmentDate}{isTomorrow ? ' ← غداً' : ''}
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

        {/* ── SMS View ── */}
        {view === 'sms' && (
          <div className="space-y-4">

            {/* HotSMS Settings */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <button
                onClick={() => setShowSettings((v) => !v)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition"
              >
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4 text-slate-500" />
                  <span className="font-medium text-slate-700 dark:text-slate-200 text-sm">إعدادات HotSMS</span>
                  {hasCredentials
                    ? <span className="text-xs bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full border border-emerald-200">مُهيَّأ ✓</span>
                    : <span className="text-xs bg-red-50 text-red-500 px-2 py-0.5 rounded-full border border-red-200">غير مُعدّ</span>}
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showSettings ? 'rotate-180' : ''}`} />
              </button>

              {showSettings && (
                <div className="px-5 pb-5 border-t border-slate-100 dark:border-slate-700 pt-4 space-y-4">
                  {/* Token */}
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">رمز API (HotSMS)</label>
                    <div className="relative">
                      <input
                        type={showToken ? 'text' : 'password'} value={token}
                        onChange={(e) => setToken(e.target.value)}
                        placeholder="api_token من لوحة HotSMS → أدوات المطورين"
                        className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 dark:text-white pl-10"
                        dir="ltr"
                      />
                      <button type="button" onClick={() => setShowToken((v) => !v)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                        {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {token && <p className="text-[10px] text-slate-400 mt-0.5 font-mono">{token.slice(0, 6)}{'•'.repeat(Math.max(0, token.length - 10))}{token.slice(-4)}</p>}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Sender */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">اسم المرسل</label>
                      <input type="text" value={sender} onChange={(e) => setSender(e.target.value)}
                        placeholder="مثال: CLINIC" maxLength={11}
                        className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 dark:text-white" />
                      <p className="text-[10px] text-slate-400 mt-0.5">يظهر للمستلم بدل الرقم</p>
                    </div>
                    {/* Clinic name for templates */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">اسم العيادة في الرسالة</label>
                      <input type="text" value={clinicName} onChange={(e) => setClinicName(e.target.value)}
                        placeholder="عيادة الأسنان التخصصية"
                        className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 dark:text-white" />
                    </div>
                  </div>

                  <div className="flex gap-2 flex-wrap">
                    <button onClick={saveSettings} disabled={settingsSaving}
                      className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium px-4 py-2 rounded-xl transition text-sm">
                      {settingsSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : settingsSaved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                      {settingsSaved ? 'تم الحفظ!' : 'حفظ الإعدادات'}
                    </button>
                    <button onClick={handleCheckBalance} disabled={!token || checkingBalance}
                      className="flex items-center gap-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50 text-slate-700 dark:text-slate-200 font-medium px-4 py-2 rounded-xl transition text-sm">
                      {checkingBalance ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wallet className="w-4 h-4" />}
                      فحص الرصيد
                    </button>
                  </div>
                  {balance !== null && (
                    <div className={`text-sm px-3 py-2 rounded-xl ${balance.match(/^\d/) ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400' : 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'}`}>
                      {balance.match(/^\d/) ? `✓ الرصيد: ${balance} رسالة` : `✗ ${balance}`}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Message Templates */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 space-y-4">
              <h3 className="font-semibold text-slate-700 dark:text-slate-200 text-sm">قالب الرسالة</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TEMPLATES.map((t) => (
                  <button key={t.id} onClick={() => setSelectedTemplate(t.id)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium border transition text-right ${
                      selectedTemplate === t.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600 hover:border-blue-300'
                    }`}>
                    <span className="text-base shrink-0">{t.icon}</span>
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Custom message input */}
              {selectedTemplate === 'custom' && (
                <textarea
                  value={customMsg} onChange={(e) => setCustomMsg(e.target.value)}
                  placeholder="اكتب رسالتك هنا... يمكنك كتابة أي نص"
                  rows={3}
                  className="w-full border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-700 dark:text-white resize-none"
                />
              )}

              {/* Preview */}
              {smsCandidates.length > 0 && selectedTemplate !== 'custom' && (
                <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-3 text-xs text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                  <p className="font-semibold text-slate-400 mb-1">معاينة للمريض الأول:</p>
                  <p className="leading-relaxed">{buildMessage(smsCandidates[0])}</p>
                </div>
              )}
            </div>

            {/* Target + Send All */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5">
              <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <button onClick={() => setSmsTarget('tomorrow')}
                    className={`px-4 py-2 rounded-xl text-xs font-medium transition border ${smsTarget === 'tomorrow' ? 'bg-amber-500 text-white border-amber-500' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600'}`}>
                    🗓️ مواعيد الغد ({tomorrowPatients.length})
                  </button>
                  <button onClick={() => setSmsTarget('all')}
                    className={`px-4 py-2 rounded-xl text-xs font-medium transition border ${smsTarget === 'all' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600'}`}>
                    👥 كل المرضى ({patients.length})
                  </button>
                </div>
                <button
                  onClick={handleSendAll}
                  disabled={isSendingAll || smsCandidates.length === 0 || !hasCredentials || sentCount === smsCandidates.length}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium px-5 py-2.5 rounded-xl transition text-sm"
                >
                  {isSendingAll
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> جارٍ الإرسال...</>
                    : sentCount === smsCandidates.length && smsCandidates.length > 0
                    ? <><CheckCircle className="w-4 h-4" /> تم الإرسال للجميع</>
                    : <><Zap className="w-4 h-4" /> إرسال للجميع ({smsCandidates.length})</>}
                </button>
              </div>

              {smsCandidates.length > 0 && (
                <>
                  <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2 mb-3">
                    <div className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${smsCandidates.length ? (sentCount / smsCandidates.length) * 100 : 0}%` }} />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                    {sentCount} من {smsCandidates.length} — تم الإرسال
                  </p>
                </>
              )}

              {/* Search within SMS list */}
              <div className="relative mt-3">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input type="text" value={smsSearch} onChange={(e) => setSmsSearch(e.target.value)}
                  placeholder="تصفية بالاسم أو الجوال..."
                  className="w-full border border-slate-200 dark:border-slate-600 rounded-xl pr-8 pl-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white dark:bg-slate-700 dark:text-white" />
              </div>
            </div>

            {/* Patient cards */}
            {smsCandidates.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-400 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
                <Clock className="w-12 h-12 opacity-30" />
                <p className="text-sm">
                  {smsTarget === 'tomorrow' ? 'لا توجد مواعيد مجدولة لغداً' : 'لا توجد مرضى'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {smsCandidates.map((patient) => {
                  const status = statuses[patient.id] ?? 'idle';
                  const errMsg = errors[patient.id];
                  const msgText = selectedTemplate === 'custom' ? customMsg : getTemplate().build(patient, clinicName);
                  return (
                    <div key={patient.id} className="flex flex-col items-end gap-1.5">
                      <div className="flex items-center gap-2 pl-1">
                        <span className="text-xs text-slate-400 dark:text-slate-500">{patient.phoneNumber}</span>
                        <span className="font-semibold text-sm text-slate-700 dark:text-slate-200">{patient.fullName}</span>
                        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-700 dark:text-blue-400 font-bold text-xs shrink-0">
                          {patient.fullName.charAt(0)}
                        </div>
                      </div>
                      <div className={`relative max-w-[88%] rounded-2xl rounded-tl-md px-4 py-3 shadow-sm border transition ${
                        status === 'success' ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-700'
                        : status === 'error' ? 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-700'
                        : 'bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-600'
                      }`}>
                        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{msgText || <span className="text-slate-300 italic">نص الرسالة فارغ</span>}</p>
                        <div className="flex items-center justify-between gap-3 mt-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                          <div className="flex items-center gap-2 text-xs text-slate-400">
                            {patient.nextAppointmentDate && <span>📅 {patient.nextAppointmentDate}</span>}
                            {patient.nextAppointmentTime && <span>⏰ {fmtTime(patient.nextAppointmentTime)}</span>}
                          </div>
                          {status === 'success' && <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium"><CheckCircle className="w-3.5 h-3.5" /> أُرسلت</span>}
                          {status === 'error' && errMsg && <span className="text-xs text-red-500">⚠️ {errMsg}</span>}
                        </div>
                      </div>
                      <button
                        onClick={() => handleSendOne(patient)}
                        disabled={status === 'sending' || status === 'success'}
                        className={`flex items-center gap-1.5 text-xs font-medium px-4 py-1.5 rounded-xl transition whitespace-nowrap ${
                          status === 'success' ? 'bg-emerald-50 text-emerald-500 cursor-default border border-emerald-200'
                          : status === 'error' ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200'
                          : status === 'sending' ? 'bg-blue-50 text-blue-400 cursor-wait border border-blue-100'
                          : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                        }`}>
                        {status === 'sending' && <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />}
                        {status === 'success' && <CheckCircle className="w-3 h-3" />}
                        {status === 'error' && <XCircle className="w-3 h-3" />}
                        {status === 'idle' && <Send className="w-3 h-3" />}
                        {status === 'success' ? 'تم الإرسال' : status === 'error' ? 'إعادة الإرسال' : status === 'sending' ? 'جارٍ...' : 'إرسال SMS'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <p className="text-[10px] text-slate-400 text-center">الرسائل تُرسل عبر HotSMS API</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
