import { useState, useEffect } from 'react';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut as fbSignOut } from 'firebase/auth';
import { firebaseConfig } from '../firebase/config';
import {
  getBranches, createBranch, deleteBranch,
  getBranchMembers, createBranchMember, createUserProfile,
} from '../firebase/firestoreService';
import { useAuth } from '../contexts/AuthContext';
import { Layout } from '../components/shared/Layout';
import {
  Plus, Building2, Trash2, UserPlus, ChevronDown, ChevronUp,
  Stethoscope, ClipboardList, CheckCircle2, X, MapPin, Phone,
} from 'lucide-react';
import type { Branch, BranchMember } from '../types';

interface NewBranchForm { name: string; address: string; phone: string; }
interface NewMemberForm { displayName: string; email: string; password: string; role: 'doctor' | 'secretary'; }

const emptyBranch: NewBranchForm = { name: '', address: '', phone: '' };
const emptyMember: NewMemberForm = { displayName: '', email: '', password: '', role: 'doctor' };

export default function DoctorBranchesPage() {
  const { currentUser, userProfile } = useAuth();
  const parentDoctorId = currentUser?.uid ?? '';

  const [branches, setBranches] = useState<Branch[]>([]);
  const [members, setMembers] = useState<Record<string, BranchMember[]>>({});
  const [loadingBranches, setLoadingBranches] = useState(true);
  const [expandedBranch, setExpandedBranch] = useState<string | null>(null);

  const [showBranchForm, setShowBranchForm] = useState(false);
  const [branchForm, setBranchForm] = useState<NewBranchForm>(emptyBranch);
  const [branchSubmitting, setBranchSubmitting] = useState(false);
  const [branchError, setBranchError] = useState('');

  const [memberBranchId, setMemberBranchId] = useState<string | null>(null);
  const [memberForm, setMemberForm] = useState<NewMemberForm>(emptyMember);
  const [memberSubmitting, setMemberSubmitting] = useState(false);
  const [memberError, setMemberError] = useState('');
  const [successInfo, setSuccessInfo] = useState<{ name: string; email: string; password: string; role: string } | null>(null);

  const loadBranches = async () => {
    if (!parentDoctorId) return;
    setLoadingBranches(true);
    const data = await getBranches(parentDoctorId);
    setBranches(data);
    setLoadingBranches(false);
  };

  const loadMembers = async (branchId: string) => {
    const data = await getBranchMembers(branchId);
    setMembers((m) => ({ ...m, [branchId]: data }));
  };

  useEffect(() => { loadBranches(); }, [parentDoctorId]);

  const handleToggleBranch = async (branchId: string) => {
    if (expandedBranch === branchId) {
      setExpandedBranch(null);
    } else {
      setExpandedBranch(branchId);
      if (!members[branchId]) await loadMembers(branchId);
    }
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchForm.name.trim()) return;
    setBranchSubmitting(true);
    setBranchError('');
    try {
      await createBranch({
        name: branchForm.name.trim(),
        address: branchForm.address.trim(),
        phone: branchForm.phone.trim(),
        parentDoctorId,
        createdAt: new Date().toISOString(),
      });
      setBranchForm(emptyBranch);
      setShowBranchForm(false);
      await loadBranches();
    } catch (err) {
      setBranchError(err instanceof Error ? err.message : 'حدث خطأ');
    } finally {
      setBranchSubmitting(false);
    }
  };

  const handleDeleteBranch = async (id: string) => {
    if (!confirm('هل تريد حذف هذا الفرع؟ لن يمكن التراجع.')) return;
    await deleteBranch(id);
    await loadBranches();
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberBranchId) return;
    setMemberSubmitting(true);
    setMemberError('');
    const secondaryApp = initializeApp(firebaseConfig, `branch-member-${Date.now()}`);
    const secondaryAuth = getAuth(secondaryApp);
    try {
      const cred = await createUserWithEmailAndPassword(
        secondaryAuth, memberForm.email, memberForm.password,
      );
      const uid = cred.user.uid;
      await fbSignOut(secondaryAuth);

      const clinicId = memberForm.role === 'doctor'
        ? `branch_${memberBranchId}_${uid}`
        : userProfile?.clinicId ?? `branch_${memberBranchId}`;

      await createUserProfile(uid, {
        email: memberForm.email,
        role: memberForm.role,
        clinicId,
        displayName: memberForm.displayName,
        doctorId: parentDoctorId,
      });

      await createBranchMember({
        uid,
        branchId: memberBranchId,
        parentDoctorId,
        role: memberForm.role,
        displayName: memberForm.displayName,
        email: memberForm.email,
        createdAt: new Date().toISOString(),
      });

      setSuccessInfo({
        name: memberForm.displayName,
        email: memberForm.email,
        password: memberForm.password,
        role: memberForm.role === 'doctor' ? 'طبيب' : 'سكرتير',
      });

      setMemberForm(emptyMember);
      setMemberBranchId(null);
      await loadMembers(memberBranchId);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/email-already-in-use') setMemberError('البريد الإلكتروني مستخدم مسبقاً');
      else if (code === 'auth/weak-password') setMemberError('كلمة المرور ضعيفة — 8 أحرف على الأقل');
      else setMemberError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع');
    } finally {
      setMemberSubmitting(false);
      await deleteApp(secondaryApp).catch(() => null);
    }
  };

  return (
    <Layout>
      <div className="space-y-6" dir="rtl">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">إدارة الأفرع</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">أضف فروع العيادة وأنشئ حسابات الأطباء والسكرتاريين</p>
          </div>
          <button
            onClick={() => { setShowBranchForm(!showBranchForm); setBranchError(''); }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2.5 rounded-xl transition text-sm"
          >
            <Plus className="w-4 h-4" />
            فرع جديد
          </button>
        </div>

        {/* Success card */}
        {successInfo && (
          <div className="bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-700 rounded-2xl p-5 relative">
            <button
              onClick={() => setSuccessInfo(null)}
              className="absolute top-3 left-3 text-emerald-400 hover:text-emerald-600"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span className="font-semibold text-emerald-800 dark:text-emerald-300">تم إنشاء الحساب بنجاح!</span>
            </div>
            <div className="text-sm text-emerald-700 dark:text-emerald-400 space-y-1">
              <p>👤 <strong>الاسم:</strong> {successInfo.name}</p>
              <p>🏷️ <strong>الدور:</strong> {successInfo.role}</p>
              <p>📧 <strong>البريد:</strong> {successInfo.email}</p>
              <p>🔑 <strong>كلمة المرور:</strong> <span className="font-mono bg-emerald-100 dark:bg-emerald-800 px-2 py-0.5 rounded">{successInfo.password}</span></p>
            </div>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-3 border-t border-emerald-200 dark:border-emerald-700 pt-2">
              احتفظ بهذه المعلومات — لن تظهر مجدداً
            </p>
          </div>
        )}

        {/* New branch form */}
        {showBranchForm && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
            <h2 className="font-semibold text-slate-700 dark:text-slate-200 mb-4">إنشاء فرع جديد</h2>
            {branchError && (
              <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-400 text-sm px-4 py-3 rounded-xl mb-4">{branchError}</div>
            )}
            <form onSubmit={handleCreateBranch} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">اسم الفرع *</label>
                <input
                  value={branchForm.name}
                  onChange={(e) => setBranchForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="مثال: فرع المدينة الطبية"
                  required
                  className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">العنوان (اختياري)</label>
                <input
                  value={branchForm.address}
                  onChange={(e) => setBranchForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="شارع..."
                  className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">الجوال (اختياري)</label>
                <input
                  value={branchForm.phone}
                  onChange={(e) => setBranchForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="05xxxxxxxx"
                  dir="ltr"
                  className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="sm:col-span-3 flex gap-3">
                <button
                  type="submit"
                  disabled={branchSubmitting}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium px-6 py-2.5 rounded-xl transition text-sm"
                >
                  {branchSubmitting
                    ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> جارٍ الإنشاء...</>
                    : <><Plus className="w-4 h-4" /> إنشاء الفرع</>
                  }
                </button>
                <button
                  type="button"
                  onClick={() => setShowBranchForm(false)}
                  className="px-6 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-sm transition"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Add member modal */}
        {memberBranchId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md p-6" dir="rtl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800 dark:text-white text-lg">إضافة حساب للفرع</h3>
                <button onClick={() => { setMemberBranchId(null); setMemberError(''); }} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {memberError && (
                <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-400 text-sm px-4 py-3 rounded-xl mb-4">{memberError}</div>
              )}

              <form onSubmit={handleCreateMember} className="space-y-4">
                {/* Role selector */}
                <div>
                  <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">الدور</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMemberForm((f) => ({ ...f, role: 'doctor' }))}
                      className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium transition ${memberForm.role === 'doctor' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600 hover:bg-slate-100'}`}
                    >
                      <Stethoscope className="w-4 h-4" /> طبيب
                    </button>
                    <button
                      type="button"
                      onClick={() => setMemberForm((f) => ({ ...f, role: 'secretary' }))}
                      className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium transition ${memberForm.role === 'secretary' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600 hover:bg-slate-100'}`}
                    >
                      <ClipboardList className="w-4 h-4" /> سكرتير
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">الاسم الكامل</label>
                  <input
                    value={memberForm.displayName}
                    onChange={(e) => setMemberForm((f) => ({ ...f, displayName: e.target.value }))}
                    placeholder={memberForm.role === 'doctor' ? 'د. أحمد الكردي' : 'سلمى العلي'}
                    required
                    className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">البريد الإلكتروني</label>
                  <input
                    type="email"
                    value={memberForm.email}
                    onChange={(e) => setMemberForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="user@clinic.com"
                    required
                    dir="ltr"
                    className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">كلمة المرور</label>
                  <input
                    type="password"
                    value={memberForm.password}
                    onChange={(e) => setMemberForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder="8 أحرف على الأقل"
                    required
                    minLength={8}
                    className="w-full border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={memberSubmitting}
                    className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium py-2.5 rounded-xl transition text-sm"
                  >
                    {memberSubmitting
                      ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> جارٍ الإنشاء...</>
                      : <><UserPlus className="w-4 h-4" /> إنشاء الحساب</>
                    }
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMemberBranchId(null); setMemberError(''); }}
                    className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-sm transition"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Branches list */}
        {loadingBranches ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : branches.length === 0 ? (
          <div className="flex flex-col items-center py-20 gap-3 text-slate-400 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            <Building2 className="w-14 h-14 opacity-20" />
            <p className="text-sm font-medium">لا توجد أفرع بعد</p>
            <p className="text-xs text-slate-300">ابدأ بإضافة فرع جديد لعيادتك</p>
          </div>
        ) : (
          <div className="space-y-3">
            {branches.map((branch) => {
              const isOpen = expandedBranch === branch.id;
              const branchMembers = members[branch.id] ?? [];
              return (
                <div key={branch.id} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                  {/* Branch header */}
                  <div className="flex items-center gap-4 px-5 py-4">
                    <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/30 rounded-xl flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-800 dark:text-white">{branch.name}</p>
                      <div className="flex flex-wrap gap-3 mt-0.5">
                        {branch.address && (
                          <span className="flex items-center gap-1 text-xs text-slate-400">
                            <MapPin className="w-3 h-3" /> {branch.address}
                          </span>
                        )}
                        {branch.phone && (
                          <span className="flex items-center gap-1 text-xs text-slate-400" dir="ltr">
                            <Phone className="w-3 h-3" /> {branch.phone}
                          </span>
                        )}
                        <span className="text-xs text-slate-300">{branch.createdAt.split('T')[0]}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => { setMemberBranchId(branch.id); setMemberError(''); setMemberForm(emptyMember); }}
                        className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-xl transition"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> إضافة حساب
                      </button>
                      <button
                        onClick={() => handleToggleBranch(branch.id)}
                        className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition"
                        title={isOpen ? 'إخفاء' : 'عرض الأعضاء'}
                      >
                        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleDeleteBranch(branch.id)}
                        className="p-2 text-slate-300 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition"
                        title="حذف الفرع"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Members list */}
                  {isOpen && (
                    <div className="border-t border-slate-100 dark:border-slate-700 px-5 py-3">
                      {branchMembers.length === 0 ? (
                        <p className="text-sm text-slate-400 py-3 text-center">لا يوجد أعضاء في هذا الفرع بعد</p>
                      ) : (
                        <div className="space-y-2 py-1">
                          {branchMembers.map((m) => (
                            <div key={m.id} className="flex items-center gap-3 py-2 px-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${m.role === 'doctor' ? 'bg-blue-100 dark:bg-blue-900/50' : 'bg-purple-100 dark:bg-purple-900/50'}`}>
                                {m.role === 'doctor'
                                  ? <Stethoscope className="w-4 h-4 text-blue-600" />
                                  : <ClipboardList className="w-4 h-4 text-purple-600" />
                                }
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-slate-800 dark:text-white">{m.displayName}</p>
                                <p className="text-xs text-slate-400">{m.email}</p>
                              </div>
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${m.role === 'doctor' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600' : 'bg-purple-50 dark:bg-purple-900/30 text-purple-600'}`}>
                                {m.role === 'doctor' ? '🩺 طبيب' : '🗂️ سكرتير'}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
