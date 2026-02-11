"use client";

import { useMemo, useState, useEffect } from "react";
import { type Company, Material, Consumption } from "@/lib/firestore";
import { addCompany, deleteCompany, getCompanies, getMaterials, getConsumptions } from "@/lib/firestore";
import { DashboardStats } from "@/components/DashboardStats";
import { MaterialsTable } from "@/components/MaterialsTable";
import { RecentMovements } from "@/components/RecentMovements";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, TrendingUp, Users, FileText, LogOut, Building2, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { clearSelectedCompanyId, getSelectedCompanyId, setSelectedCompanyId } from "@/lib/company";
import { Button } from "@/components/ui/button";

export default function Home() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [consumptions, setConsumptions] = useState<Consumption[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const router = useRouter();

  const [companies, setCompanies] = useState<Company[]>([]);
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [selectedCompanyId, setSelectedCompanyIdState] = useState<string | null>(null);
  const [companySearch, setCompanySearch] = useState("");
  const [newCompanyName, setNewCompanyName] = useState("");
  const [creatingCompany, setCreatingCompany] = useState(false);
  const [companyError, setCompanyError] = useState<string | null>(null);

  const filteredCompanies = useMemo(() => {
    const q = companySearch.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter((c) => (c.name || "").toLowerCase().includes(q));
  }, [companies, companySearch]);

  const refreshCompanies = async () => {
    setCompanyError(null);
    setCompaniesLoading(true);
    try {
      const list = await getCompanies();
      setCompanies(list);

      const stored = getSelectedCompanyId();
      if (stored && list.some((c) => c.id === stored)) {
        setSelectedCompanyIdState(stored);
        return;
      }

      if (list.length > 0) {
        const first = list[0];
        const firstId = first.id!;
        setSelectedCompanyId(firstId, first.name);
        setSelectedCompanyIdState(firstId);
      } else {
        clearSelectedCompanyId();
        setSelectedCompanyIdState(null);
      }
    } catch (err: any) {
      const code = err?.code ? String(err.code) : "";
      const message = err?.message ? String(err.message) : "";
      const details = [code, message].filter(Boolean).join(" - ");
      setCompanies([]);
      setCompanyError(details || "فشل تحميل الشركات");
    } finally {
      setCompaniesLoading(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    const [materialsData, consumptionsData] = await Promise.all([
      getMaterials(selectedCompanyId),
      getConsumptions(selectedCompanyId),
    ]);
    setMaterials(materialsData);
    setConsumptions(consumptionsData);
    setLoading(false);
  };

  useEffect(() => {
    refreshCompanies();
  }, []);

  useEffect(() => {
    fetchData();
  }, [selectedCompanyId]);

  const totalMaterials = materials.length;
  const totalQuantity = materials.reduce((sum, m) => sum + m.quantity, 0);
  const totalConsumed = consumptions.reduce((sum, c) => sum + c.quantity, 0);
  const lowStockItems = materials.filter(m => m.quantity < 10).length;

  const handleSignOut = async () => {
    clearSelectedCompanyId();
    await signOut(auth);
    router.replace("/login");
  };

  const handleSelectCompany = (id: string) => {
    setCompanyError(null);
    setCompanySearch("");
    const selected = companies.find((c) => c.id === id);
    setSelectedCompanyId(id, selected?.name);
    setSelectedCompanyIdState(id);
  };

  const handleCreateCompany = async () => {
    setCompanyError(null);
    const name = newCompanyName.trim();
    if (!name) return;
    setCreatingCompany(true);
    try {
      const id = await addCompany(name);
      setCompanySearch("");
      setSelectedCompanyId(id, name);
      setSelectedCompanyIdState(id);
      setNewCompanyName("");
      await refreshCompanies();
    } catch (err: any) {
      const code = err?.code ? String(err.code) : "";
      const message = err?.message ? String(err.message) : "";
      const details = [code, message].filter(Boolean).join(" - ");
      setCompanyError(details || "فشل إنشاء الشركة");
    } finally {
      setCreatingCompany(false);
    }
  };

  const handleDeleteCompany = async (id: string) => {
    setCompanyError(null);
    const target = companies.find((c) => c.id === id);
    if (!target) return;
    if (!confirm(`هل أنت متأكد من حذف شركة "${target.name}"؟`)) return;

    try {
      await deleteCompany(id);
      if (selectedCompanyId === id) {
        clearSelectedCompanyId();
        setSelectedCompanyIdState(null);
      }
      await refreshCompanies();
    } catch (err: any) {
      const code = err?.code ? String(err.code) : "";
      const message = err?.message ? String(err.message) : "";
      const details = [code, message].filter(Boolean).join(" - ");
      setCompanyError(details || "فشل حذف الشركة");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-pulse text-center">
          <div className="w-12 h-12 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-xl text-gray-600">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white" dir="rtl">
      <div className="flex">
        {/* Navigation Sidebar */}
        <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
        
        {/* Main Content */}
        <div className="flex-1 lg:mr-64">
          {/* Top Header */}
          <header className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {activeTab === "dashboard" && "لوحة التحكم"}
                  {activeTab === "materials" && "المواد الخام"}
                  {activeTab === "consumption" && "الاستهلاك"}
                  {activeTab === "reports" && "التقارير"}
                  {activeTab === "advanced-reports" && "تقارير متقدمة"}
                  {activeTab === "settings" && "الإعدادات"}
                </h1>
                <p className="text-gray-600 mt-1">
                  نظام إدارة المواد الخام المتقدم
                </p>
              </div>
              <div className="flex items-center gap-6">
                <div className="hidden md:flex items-center gap-3">
                  <div className="relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      value={companySearch}
                      onChange={(e) => setCompanySearch(e.target.value)}
                      placeholder="بحث شركة..."
                      className="w-44 pr-10 pl-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div className="relative">
                    <Building2 className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <select
                      value={selectedCompanyId ?? ""}
                      onChange={(e) => handleSelectCompany(e.target.value)}
                      className="w-56 pr-10 pl-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={companiesLoading}
                    >
                      <option value="" disabled>
                        {companiesLoading ? "جاري تحميل الشركات..." : "اختر شركة"}
                      </option>
                      {filteredCompanies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push("/reports")}
                    className="gap-2"
                    disabled={!selectedCompanyId}
                  >
                    <FileText className="w-4 h-4" />
                    تقرير
                  </Button>
                </div>

                <Button variant="outline" size="sm" onClick={handleSignOut} className="gap-2">
                  <LogOut className="w-4 h-4" />
                  تسجيل الخروج
                </Button>
                {selectedCompanyId && (
                  <div className="px-6 py-3 rounded-xl border-2 border-blue-500/30 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25">
                    <span className="text-xl font-bold tracking-wide">
                      {companies.find(c => c.id === selectedCompanyId)?.name || "شركة"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="p-6">
            {activeTab === "dashboard" && (
              <div className="space-y-6">
                <DashboardStats
                  totalMaterials={totalMaterials}
                  totalQuantity={totalQuantity}
                  totalConsumed={totalConsumed}
                  lowStockItems={lowStockItems}
                />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2">
                    <MaterialsTable companyId={selectedCompanyId} />
                  </div>
                  <div>
                    <RecentMovements companyId={selectedCompanyId} />
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card 
                    className="hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => setActiveTab("materials")}
                  >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">إضافة مادة جديدة</CardTitle>
                      <Activity className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold">سريع</p>
                      <p className="text-xs text-muted-foreground">
                        أضف مواد جديدة للمخزون
                      </p>
                    </CardContent>
                  </Card>

                  <Card 
                    className="hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => setActiveTab("consumption")}
                  >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">تسجيل استهلاك</CardTitle>
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold">دقيق</p>
                      <p className="text-xs text-muted-foreground">
                        تتبع استهلاك المواد الخام
                      </p>
                    </CardContent>
                  </Card>

                  <Card 
                    className="hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => router.push("/reports")}
                  >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">تقارير مفصلة</CardTitle>
                      <FileText className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold">شامل</p>
                      <p className="text-xs text-muted-foreground">
                        عرض تقارير المخزون والاستهلاك
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === "materials" && (
              <div className="space-y-6">
                <MaterialsTable companyId={selectedCompanyId} />
              </div>
            )}

            {activeTab === "consumption" && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>سجل الاستهلاك</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 text-center py-8">
                      صفحة الاستهلاك قيد التطوير...
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === "reports" && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>التقارير والتحليلات</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 text-center py-8">
                      صفحة التقارير قيد التطوير...
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === "advanced-reports" && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>التقارير المتقدمة</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 text-center py-8">
                      جاري التحميل...
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === "settings" && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>إعدادات النظام</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {companyError && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                        {companyError}
                      </div>
                    )}
                    {selectedCompanyId && (
                      <div className="px-6 py-3 rounded-xl border-2 border-blue-500/30 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25">
                        <span className="text-3xl font-bold tracking-wide">
                          {companies.find(c => c.id === selectedCompanyId)?.name || "شركة"}
                        </span>
                      </div>
                    )}
                    <div className="border border-gray-200 rounded-xl p-4 bg-white">
                      <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">إدارة الشركات</h3>
                          <p className="text-gray-600 mt-1">اختر شركة لإدارة موادها أو قم بإنشاء شركة جديدة</p>
                        </div>
                        <Button variant="outline" size="sm" onClick={refreshCompanies} disabled={companiesLoading}>
                          تحديث
                        </Button>
                      </div>

                      <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="space-y-3">
                          <label className="block text-sm font-semibold text-gray-700">اختيار شركة</label>
                          <select
                            value={selectedCompanyId ?? ""}
                            onChange={(e) => handleSelectCompany(e.target.value)}
                            className="w-full p-3 border-2 border-gray-300 rounded-lg bg-white text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                            disabled={companiesLoading}
                          >
                            <option value="" disabled>
                              {companiesLoading ? "جاري تحميل الشركات..." : "اختر شركة"}
                            </option>
                            {companies.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>

                          <div className="mt-3">
                            <label className="block text-sm font-semibold text-gray-700 mb-2">إنشاء شركة جديدة</label>
                            <div className="flex gap-2">
                              <input
                                value={newCompanyName}
                                onChange={(e) => setNewCompanyName(e.target.value)}
                                placeholder="مثال: Artex"
                                className="flex-1 p-3 border-2 border-gray-300 rounded-lg bg-white text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                              />
                              <Button onClick={handleCreateCompany} disabled={creatingCompany || !newCompanyName.trim()}>
                                {creatingCompany ? "جاري الإنشاء..." : "إنشاء"}
                              </Button>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <label className="block text-sm font-semibold text-gray-700">قائمة الشركات</label>
                          <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
                            {companies.length === 0 ? (
                              <div className="p-4 text-gray-600">لا توجد شركات حالياً</div>
                            ) : (
                              <div className="divide-y">
                                {companies.map((c) => (
                                  <div key={c.id} className="p-3 flex items-center justify-between gap-3">
                                    <button
                                      onClick={() => handleSelectCompany(c.id!)}
                                      className="text-right flex-1"
                                    >
                                      <div className="font-semibold text-gray-900">
                                        {c.name}
                                        {selectedCompanyId === c.id && (
                                          <span className="mr-2 text-xs text-blue-600">(الحالية)</span>
                                        )}
                                      </div>
                                      <div className="text-xs text-gray-500">
                                        {c.createdAt?.toDate?.()?.toLocaleDateString("ar-SA")}
                                      </div>
                                    </button>
                                    <Button
                                      variant="destructive"
                                      size="sm"
                                      onClick={() => handleDeleteCompany(c.id!)}
                                    >
                                      حذف
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
