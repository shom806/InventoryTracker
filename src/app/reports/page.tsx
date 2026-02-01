"use client";

import { useState, useEffect } from "react";
import { Material, Consumption, Movement } from "@/lib/firestore";
import { getMaterials, getConsumptions, getRecentMovements } from "@/lib/firestore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Download, 
  TrendingUp, 
  TrendingDown, 
  Package, 
  AlertTriangle,
  Calendar,
  BarChart3,
  PieChart,
  FileText,
  Printer
} from "lucide-react";
import { AratexLogo } from "@/components/AratexLogo";
import { useRouter } from "next/navigation";
import { getSelectedCompanyId } from "@/lib/company";

export default function ReportsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [consumptions, setConsumptions] = useState<Consumption[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState<"inventory" | "consumption" | "movements">("inventory");
  const router = useRouter();

  useEffect(() => {
    const fetchData = async () => {
      const companyId = getSelectedCompanyId();
      const [materialsData, consumptionsData, movementsData] = await Promise.all([
        getMaterials(companyId),
        getConsumptions(companyId),
        getRecentMovements(50, companyId),
      ]);
      setMaterials(materialsData);
      setConsumptions(consumptionsData);
      setMovements(movementsData);
      setLoading(false);
    };
    fetchData();
  }, []);

  const handleExportReport = (type: string) => {
    let csv: string[][] = [];
    let filename = "";

    switch (type) {
      case "inventory":
        csv = [
          ["اسم المادة", "الكمية الحالية", "الوحدة", "الحالة", "تاريخ الإضافة"],
          ...materials.map(m => [
            m.name,
            m.quantity.toString(),
            m.unit,
            m.quantity < 10 ? "منخفض" : m.quantity < 50 ? "متوسط" : "جيد",
            m.createdAt?.toDate?.()?.toLocaleDateString("ar-SA") || ""
          ])
        ];
        filename = "inventory_report.csv";
        break;
      
      case "consumption":
        csv = [
          ["المادة", "الكمية المستهلكة", "السبب", "المستخدم", "التاريخ"],
          ...consumptions.map(c => [
            materials.find(m => m.id === c.materialId)?.name || "غير معروف",
            c.quantity.toString(),
            c.reason || "غير محدد",
            c.user || "غير محدد",
            c.date?.toDate?.()?.toLocaleDateString("ar-SA") || ""
          ])
        ];
        filename = "consumption_report.csv";
        break;
      
      case "movements":
        csv = [
          ["نوع الحركة", "التفاصيل", "الكمية", "المستخدم", "التاريخ"],
          ...movements.map(m => [
            m.type === "add" ? "إضافة" : 
            m.type === "edit" ? "تعديل" : 
            m.type === "consume" ? "استهلاك" : 
            m.type === "delete" ? "حذف" : m.type,
            m.details || "",
            m.quantity?.toString() || "",
            m.user || "غير محدد",
            m.createdAt?.toDate?.()?.toLocaleDateString("ar-SA") || ""
          ])
        ];
        filename = "movements_report.csv";
        break;
    }

    const blob = new Blob([csv.map(row => row.join(",")).join("\n")], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
  };

  const totalValue = materials.reduce((sum, m) => sum + m.quantity, 0);
  const lowStockCount = materials.filter(m => m.quantity < 10).length;
  const totalConsumed = consumptions.reduce((sum, c) => sum + c.quantity, 0);
  const todayConsumption = consumptions.filter(c => {
    const today = new Date();
    const consumptionDate = c.date?.toDate?.();
    return consumptionDate?.toDateString() === today.toDateString();
  }).reduce((sum, c) => sum + c.quantity, 0);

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
      <div className="container mx-auto px-4 py-8">
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">التقارير والتحليلات</h1>
              <p className="text-gray-600 mt-2">نظرة شاملة على أداء المخزون والاستهلاك</p>
              <div className="mt-4">
                <Button
                  variant="outline"
                  onClick={() => router.push("/advanced-reports")}
                  className="hover:bg-blue-50 hover:border-blue-300 transition-colors"
                >
                  <Calendar className="w-4 h-4 ml-2" />
                  تقارير شهرية / سنوية
                </Button>
              </div>
            </div>
            <AratexLogo />
          </div>
        </header>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">إجمالي قيمة المخزون</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalValue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">وحدة لجميع المواد</p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">مواد منخفضة</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{lowStockCount}</div>
              <p className="text-xs text-muted-foreground">تحتاج إلى إعادة تعبئة</p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">إجمالي الاستهلاك</CardTitle>
              <TrendingDown className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalConsumed.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">وحدة مستهلكة</p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">استهلاك اليوم</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{todayConsumption.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">وحدة اليوم</p>
            </CardContent>
          </Card>
        </div>

        {/* Report Type Selector */}
        <div className="flex flex-wrap gap-2 mb-6">
          <Button
            variant={reportType === "inventory" ? "default" : "outline"}
            onClick={() => setReportType("inventory")}
            className="flex items-center gap-2"
          >
            <Package className="w-4 h-4" />
            تقرير المخزون
          </Button>
          <Button
            variant={reportType === "consumption" ? "default" : "outline"}
            onClick={() => setReportType("consumption")}
            className="flex items-center gap-2"
          >
            <TrendingDown className="w-4 h-4" />
            تقرير الاستهلاك
          </Button>
          <Button
            variant={reportType === "movements" ? "default" : "outline"}
            onClick={() => setReportType("movements")}
            className="flex items-center gap-2"
          >
            <BarChart3 className="w-4 h-4" />
            سجل الحركات
          </Button>
        </div>

        {/* Report Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card className="shadow-lg">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold">
                    {reportType === "inventory" && "تفاصيل المخزون"}
                    {reportType === "consumption" && "سجل الاستهلاك"}
                    {reportType === "movements" && "سجل الحركات"}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.print()}
                      className="hover:bg-blue-50 hover:border-blue-300 transition-colors"
                    >
                      <Printer className="w-4 h-4 ml-2" />
                      طباعة
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportReport(reportType)}
                      className="hover:bg-blue-50 hover:border-blue-300 transition-colors"
                    >
                      <Download className="w-4 h-4 ml-2" />
                      تصدير
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b sticky top-0">
                      {reportType === "inventory" && (
                        <tr>
                          <th className="text-right p-4 font-semibold text-gray-700">اسم المادة</th>
                          <th className="text-right p-4 font-semibold text-gray-700">الكمية</th>
                          <th className="text-right p-4 font-semibold text-gray-700">الوحدة</th>
                          <th className="text-right p-4 font-semibold text-gray-700">الحالة</th>
                        </tr>
                      )}
                      {reportType === "consumption" && (
                        <tr>
                          <th className="text-right p-4 font-semibold text-gray-700">المادة</th>
                          <th className="text-right p-4 font-semibold text-gray-700">الكمية</th>
                          <th className="text-right p-4 font-semibold text-gray-700">السبب</th>
                          <th className="text-right p-4 font-semibold text-gray-700">التاريخ</th>
                        </tr>
                      )}
                      {reportType === "movements" && (
                        <tr>
                          <th className="text-right p-4 font-semibold text-gray-700">النوع</th>
                          <th className="text-right p-4 font-semibold text-gray-700">التفاصيل</th>
                          <th className="text-right p-4 font-semibold text-gray-700">الكمية</th>
                          <th className="text-right p-4 font-semibold text-gray-700">التاريخ</th>
                        </tr>
                      )}
                    </thead>
                    <tbody>
                      {reportType === "inventory" && materials.map((material, index) => (
                        <tr key={material.id} className={`border-b ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                          <td className="p-4 font-medium">{material.name}</td>
                          <td className="p-4">{material.quantity}</td>
                          <td className="p-4">{material.unit}</td>
                          <td className="p-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              material.quantity < 10 ? "text-red-600 bg-red-50" :
                              material.quantity < 50 ? "text-yellow-600 bg-yellow-50" :
                              "text-green-600 bg-green-50"
                            }`}>
                              {material.quantity < 10 ? "منخفض" : material.quantity < 50 ? "متوسط" : "جيد"}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {reportType === "consumption" && consumptions.map((consumption, index) => (
                        <tr key={consumption.id} className={`border-b ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                          <td className="p-4 font-medium">
                            {materials.find(m => m.id === consumption.materialId)?.name || "غير معروف"}
                          </td>
                          <td className="p-4">{consumption.quantity}</td>
                          <td className="p-4">{consumption.reason || "غير محدد"}</td>
                          <td className="p-4">{consumption.date?.toDate?.()?.toLocaleDateString("ar-SA")}</td>
                        </tr>
                      ))}
                      {reportType === "movements" && movements.map((movement, index) => (
                        <tr key={movement.id} className={`border-b ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                          <td className="p-4">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              movement.type === "add" ? "text-green-600 bg-green-50" :
                              movement.type === "edit" ? "text-blue-600 bg-blue-50" :
                              movement.type === "consume" ? "text-orange-600 bg-orange-50" :
                              "text-red-600 bg-red-50"
                            }`}>
                              {movement.type === "add" ? "إضافة" :
                               movement.type === "edit" ? "تعديل" :
                               movement.type === "consume" ? "استهلاك" :
                               movement.type === "delete" ? "حذف" : movement.type}
                            </span>
                          </td>
                          <td className="p-4">{movement.details}</td>
                          <td className="p-4">{movement.quantity || "-"}</td>
                          <td className="p-4">{movement.createdAt?.toDate?.()?.toLocaleDateString("ar-SA")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Stats */}
          <div className="space-y-6">
            <Card className="shadow-lg">
              <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b">
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <PieChart className="w-5 h-5" />
                  إحصائيات سريعة
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">عدد المواد</span>
                  <span className="font-bold">{materials.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">معدل الاستهلاك</span>
                  <span className="font-bold">{(totalConsumed / Math.max(materials.length, 1)).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">الحركات اليوم</span>
                  <span className="font-bold">
                    {movements.filter(m => {
                      const today = new Date();
                      const movementDate = m.createdAt?.toDate?.();
                      return movementDate?.toDateString() === today.toDateString();
                    }).length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">نسبة المخزون الآمن</span>
                  <span className="font-bold text-green-600">
                    {((materials.filter(m => m.quantity >= 10).length / Math.max(materials.length, 1)) * 100).toFixed(1)}%
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b">
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  تقارير سريعة
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start hover:bg-purple-50 hover:border-purple-300 transition-colors"
                  onClick={() => handleExportReport("inventory")}
                >
                  <Download className="w-4 h-4 ml-2" />
                  تصدير تقرير المخزون
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start hover:bg-purple-50 hover:border-purple-300 transition-colors"
                  onClick={() => handleExportReport("consumption")}
                >
                  <Download className="w-4 h-4 ml-2" />
                  تصدير تقرير الاستهلاك
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start hover:bg-purple-50 hover:border-purple-300 transition-colors"
                  onClick={() => handleExportReport("movements")}
                >
                  <Download className="w-4 h-4 ml-2" />
                  تصدير سجل الحركات
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
