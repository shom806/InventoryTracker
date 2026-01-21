"use client";

import { useState, useEffect } from "react";
import { Material, Consumption } from "@/lib/firestore";
import { getMaterials, getConsumptions } from "@/lib/firestore";
import { DashboardStats } from "@/components/DashboardStats";
import { MaterialsTable } from "@/components/MaterialsTable";
import { RecentMovements } from "@/components/RecentMovements";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, TrendingUp, Users, FileText, Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { AratexLogo } from "@/components/AratexLogo";

export default function Home() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [consumptions, setConsumptions] = useState<Consumption[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const router = useRouter();

  const fetchData = async () => {
    setLoading(true);
    const [materialsData, consumptionsData] = await Promise.all([
      getMaterials(),
      getConsumptions(),
    ]);
    setMaterials(materialsData);
    setConsumptions(consumptionsData);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const totalMaterials = materials.length;
  const totalQuantity = materials.reduce((sum, m) => sum + m.quantity, 0);
  const totalConsumed = consumptions.reduce((sum, c) => sum + c.quantity, 0);
  const lowStockItems = materials.filter(m => m.quantity < 10).length;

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
                <AratexLogo />
                <div className="relative">
                  <Bell className="w-5 h-5 text-gray-500 cursor-pointer hover:text-gray-700" />
                  {lowStockItems > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                      {lowStockItems}
                    </span>
                  )}
                </div>
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                  م
                </div>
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
                    <MaterialsTable />
                  </div>
                  <div>
                    <RecentMovements />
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
                <MaterialsTable />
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
                  <CardContent>
                    <p className="text-gray-600 text-center py-8">
                      صفحة الإعدادات قيد التطوير...
                    </p>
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
