import { useState } from "react";
import { usePatients, addItem, updateItem, deleteItem } from "@/hooks/useClinicData";
import { Patient } from "@/lib/types";
import { useAuth } from "@/contexts/AuthContext";
import Modal from "@/components/Modal";
import { useToast } from "@/hooks/use-toast";

interface PatientsTabProps {
  clinicId: string;
}

function formatDate(d: Date) {
  return d.toLocaleString("ar-EG", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export default function PatientsTab({ clinicId }: PatientsTabProps) {
  const { data: patients, loading } = usePatients(clinicId);
  const { appUser } = useAuth();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<null | "add" | "edit" | "view">(null);
  const [selected, setSelected] = useState<Patient | null>(null);
  const [form, setForm] = useState<Partial<Patient>>({});

  const filtered = patients.filter((p) =>
    p.name?.toLowerCase().includes(search.toLowerCase()) ||
    p.phone?.includes(search)
  );

  function openAdd() {
    setForm({});
    setModal("add");
  }

  function openEdit(p: Patient) {
    setSelected(p);
    setForm({ ...p });
    setModal("edit");
  }

  function openView(p: Patient) {
    setSelected(p);
    setModal("view");
  }

  async function handleSave() {
    const now = formatDate(new Date());
    const editInfo = { lastEditedBy: appUser?.name || "غير معروف", lastEditedAt: now };
    if (modal === "add") {
      await addItem(`clinics/${clinicId}/patients`, { ...form, ...editInfo });
      toast({ title: "تم إضافة المريض بنجاح" });
    } else if (modal === "edit" && selected) {
      await updateItem(`clinics/${clinicId}/patients`, selected.id, { ...form, ...editInfo });
      toast({ title: "تم تحديث بيانات المريض" });
    }
    setModal(null);
  }

  async function handleDelete(id: string) {
    if (!confirm("هل أنت متأكد من حذف هذا المريض؟")) return;
    await deleteItem(`clinics/${clinicId}/patients`, id);
    toast({ title: "تم حذف المريض" });
  }

  if (loading) return <div className="text-white/60 py-8 text-center">جاري التحميل...</div>;

  return (
    <div dir="rtl">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-white">إدارة المرضى ({patients.length})</h2>
        <button onClick={openAdd} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition">
          + إضافة مريض
        </button>
      </div>

      <input
        type="search"
        placeholder="بحث بالاسم أو رقم الهاتف..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full mb-4 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-blue-400"
      />

      <div className="overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-white/5 text-white/60 text-right">
              <th className="px-4 py-3 font-medium">الاسم</th>
              <th className="px-4 py-3 font-medium">الهاتف</th>
              <th className="px-4 py-3 font-medium">العمر</th>
              <th className="px-4 py-3 font-medium">آخر تعديل</th>
              <th className="px-4 py-3 font-medium">الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={5} className="text-center py-8 text-white/40">لا توجد سجلات</td></tr>
            )}
            {filtered.map((p) => (
              <tr key={p.id} className="border-t border-white/5 hover:bg-white/5 transition">
                <td className="px-4 py-3 text-white font-medium">{p.name}</td>
                <td className="px-4 py-3 text-white/70">{p.phone}</td>
                <td className="px-4 py-3 text-white/70">{p.age || "—"}</td>
                <td className="px-4 py-3 text-white/50 text-xs">
                  {p.lastEditedBy ? `${p.lastEditedBy} — ${p.lastEditedAt}` : "—"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => openView(p)} className="text-blue-400 hover:text-blue-300 text-xs px-2 py-1 border border-blue-500/30 rounded">عرض</button>
                    <button onClick={() => openEdit(p)} className="text-amber-400 hover:text-amber-300 text-xs px-2 py-1 border border-amber-500/30 rounded">✏️</button>
                    <button onClick={() => handleDelete(p.id)} className="text-red-400 hover:text-red-300 text-xs px-2 py-1 border border-red-500/30 rounded">🗑️</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modal === "add" || modal === "edit"} onClose={() => setModal(null)} title={modal === "add" ? "إضافة مريض جديد" : "تعديل بيانات المريض"} size="lg">
        <div className="grid grid-cols-2 gap-4">
          {[
            { key: "name", label: "الاسم الكامل", type: "text" },
            { key: "phone", label: "رقم الهاتف", type: "tel" },
            { key: "age", label: "العمر", type: "number" },
            { key: "address", label: "العنوان", type: "text" },
          ].map(({ key, label, type }) => (
            <div key={key}>
              <label className="block text-xs text-white/60 mb-1">{label}</label>
              <input
                type={type}
                value={(form as Record<string, string | number | undefined>)[key] || ""}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-sm focus:outline-none focus:border-blue-400"
              />
            </div>
          ))}
          <div>
            <label className="block text-xs text-white/60 mb-1">الجنس</label>
            <select
              value={form.gender || ""}
              onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value as "male" | "female" }))}
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-sm focus:outline-none focus:border-blue-400"
            >
              <option value="">اختر</option>
              <option value="male">ذكر</option>
              <option value="female">أنثى</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-white/60 mb-1">التاريخ المرضي</label>
            <textarea
              value={form.medicalHistory || ""}
              onChange={(e) => setForm((f) => ({ ...f, medicalHistory: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-sm focus:outline-none focus:border-blue-400 resize-none"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-white/60 mb-1">ملاحظات</label>
            <textarea
              value={form.notes || ""}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-sm focus:outline-none focus:border-blue-400 resize-none"
            />
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={handleSave} className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium transition">حفظ</button>
          <button onClick={() => setModal(null)} className="flex-1 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition">إلغاء</button>
        </div>
      </Modal>

      <Modal open={modal === "view" && !!selected} onClose={() => setModal(null)} title="ملف المريض" size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ["الاسم", selected.name],
                ["الهاتف", selected.phone],
                ["العمر", selected.age],
                ["الجنس", selected.gender === "male" ? "ذكر" : selected.gender === "female" ? "أنثى" : "—"],
                ["العنوان", selected.address],
              ].map(([k, v]) => (
                <div key={k} className="bg-white/5 rounded-lg p-3">
                  <span className="text-white/50 text-xs block">{k}</span>
                  <span className="text-white font-medium">{v || "—"}</span>
                </div>
              ))}
            </div>
            {selected.medicalHistory && (
              <div className="bg-white/5 rounded-lg p-3">
                <span className="text-white/50 text-xs block mb-1">التاريخ المرضي</span>
                <span className="text-white text-sm">{selected.medicalHistory}</span>
              </div>
            )}
            {selected.notes && (
              <div className="bg-white/5 rounded-lg p-3">
                <span className="text-white/50 text-xs block mb-1">ملاحظات</span>
                <span className="text-white text-sm">{selected.notes}</span>
              </div>
            )}
            {(selected.lastEditedBy || selected.lastEditedAt) && (
              <div className="border-t border-white/10 pt-3 text-xs text-white/50 text-center">
                آخر تعديل بواسطة: <span className="text-white/80">{selected.lastEditedBy}</span> — بتاريخ: <span className="text-white/80">{selected.lastEditedAt}</span>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
