"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AratexLogo } from "@/components/AratexLogo";
import { addCompany, type Company, getCompanies } from "@/lib/firestore";
import { setSelectedCompanyId } from "@/lib/company";

export default function SelectCompanyPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    setLoading(true);
    try {
      const list = await getCompanies();
      setCompanies(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleCreate = async () => {
    setError(null);
    if (!name.trim()) {
      setError("يرجى إدخال اسم الشركة");
      return;
    }
    setCreating(true);
    try {
      const id = await addCompany(name.trim());
      setSelectedCompanyId(id, name.trim());
    } catch (err: any) {
      const code = err?.code ? String(err.code) : "";
      const message = err?.message ? String(err.message) : "";
      if (code === "permission-denied" || message.toLowerCase().includes("insufficient permissions")) {
        setError(
          "تم رفض العملية بسبب صلاحيات Firestore (permission-denied). افتح Firebase Console > Firestore Database > Rules ثم ضع القواعد الموجودة في ملف firestore.rules داخل المشروع واضغط Publish."
        );
      } else {
        const details = [code, message].filter(Boolean).join(" - ");
        setError(details ? `لم يتم إنشاء الشركة: ${details}` : "لم يتم إنشاء الشركة، حاول مرة أخرى");
      }
    } finally {
      setCreating(false);
    }
  };

  const handleSelect = (id: string, name: string) => {
    setSelectedCompanyId(id, name);
  };

  return (
    <div className="min-h-screen bg-white" dir="rtl">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">اختيار الشركة</h1>
            <p className="text-gray-600 mt-2">يجب اختيار شركة قبل إدارة المواد</p>
          </div>
          <AratexLogo />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-gray-200 rounded-2xl shadow-lg p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">الشركات</h2>

            {loading ? (
              <div className="text-gray-600">جاري التحميل...</div>
            ) : companies.length === 0 ? (
              <div className="text-gray-600">لا توجد شركات. قم بإنشاء شركة جديدة.</div>
            ) : (
              <div className="space-y-2">
                {companies.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleSelect(c.id!, c.name)}
                    className="w-full text-right p-3 rounded-lg border border-gray-200 hover:bg-blue-50 hover:border-blue-300 transition-colors"
                  >
                    <div className="font-semibold text-gray-900">{c.name}</div>
                    <div className="text-xs text-gray-500">{c.createdAt?.toDate?.()?.toLocaleDateString("ar-SA")}</div>
                  </button>
                ))}
              </div>
            )}

            <div className="mt-4">
              <Button variant="outline" onClick={refresh} className="w-full">تحديث القائمة</Button>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl shadow-lg p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">إنشاء شركة</h2>
            <label className="block text-sm font-semibold text-gray-700 mb-2">اسم الشركة</label>
            <input
              className="w-full p-3 border-2 border-gray-300 rounded-lg bg-white text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: شركة أرتكس"
            />

            {error && (
              <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}

            <div className="mt-4">
              <Button onClick={handleCreate} disabled={creating} className="w-full">
                {creating ? "جاري الإنشاء..." : "إنشاء واختيار"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
