"use client";

import { useState, useEffect } from "react";
import { Material, Consumption, Movement } from "@/lib/firestore";
import { getMaterials, getConsumptions, getRecentMovements } from "@/lib/firestore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { getSelectedCompanyId } from "@/lib/company";
import { 
  Download, 
  Calendar, 
  FileText, 
  Table,
  TrendingUp,
  TrendingDown,
  Package,
  AlertTriangle,
  Printer
} from "lucide-react";
import { AratexLogo } from "@/components/AratexLogo";
import jsPDF from "jspdf";
import "jspdf-autotable";
import * as XLSX from "xlsx";

interface ReportData {
  materialName: string;
  quantityAdded: number;
  quantityConsumed: number;
  quantityRemaining: number;
  unit: string;
}

export default function AdvancedReportsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [consumptions, setConsumptions] = useState<Consumption[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportPeriod, setReportPeriod] = useState<"monthly" | "yearly">("monthly");
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const { addToast } = useToast();

  useEffect(() => {
    fetchData();
  }, [reportPeriod, selectedMonth, selectedYear]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const companyId = getSelectedCompanyId();
      const [materialsData, consumptionsData, movementsData] = await Promise.all([
        getMaterials(companyId),
        getConsumptions(companyId),
        getRecentMovements(100, companyId),
      ]);
      setMaterials(materialsData);
      setConsumptions(consumptionsData);
      setMovements(movementsData);
    } catch (error: any) {
      const code = error?.code ? String(error.code) : "";
      const message = error?.message ? String(error.message) : "";
      const linkMatch = message.match(/https?:\/\/\S+/)?.[0];
      if (code === "failed-precondition" || message.toLowerCase().includes("requires an index")) {
        addToast({
          type: "error",
          title: "Firestore يحتاج Index",
          message: linkMatch
            ? `هذه الصفحة تحتاج Composite Index. افتح الرابط لإنشاء الـ Index: ${linkMatch}`
            : "هذه الصفحة تحتاج Composite Index. افتح Firebase Console > Firestore > Indexes لإنشائه.",
        });
      } else {
      addToast({
        type: "error",
        title: "خطأ في تحميل البيانات",
        message: "لم يتم تحميل البيانات بنجاح"
      });
      }
    } finally {
      setLoading(false);
    }
  };

  const getFilteredData = (): ReportData[] => {
    const startDate = new Date(selectedYear, reportPeriod === "monthly" ? selectedMonth : 0, 1);
    const endDate = reportPeriod === "monthly" 
      ? new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59)
      : new Date(selectedYear, 11, 31, 23, 59, 59);

    return materials.map(material => {
      const materialConsumptions = consumptions.filter(c => {
        if (c.materialId !== material.id) return false;
        const consumptionDate = c.date?.toDate?.();
        return consumptionDate && consumptionDate >= startDate && consumptionDate <= endDate;
      });

      const materialMovements = movements.filter(m => {
        if (m.materialId !== material.id) return false;
        const movementDate = m.createdAt?.toDate?.();
        return movementDate && movementDate >= startDate && movementDate <= endDate;
      });

      const quantityConsumed = materialConsumptions.reduce((sum, c) => sum + (c.quantity ?? 0), 0);
      const quantityAdded = materialMovements
        .filter(m => m.type === "add")
        .reduce((sum, m) => sum + (m.quantity ?? 0), 0);

      return {
        materialName: material.name,
        quantityAdded,
        quantityConsumed,
        quantityRemaining: material.quantity ?? 0,
        unit: material.unit ?? ""
      };
    });
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      const reportData = getFilteredData();
      const periodText = reportPeriod === "monthly" 
        ? `تقرير شهري - ${new Date(selectedYear, selectedMonth).toLocaleDateString("ar-SA", { month: "long", year: "numeric" })}`
        : `تقرير سنوي - ${selectedYear}`;

      // Header
      doc.setFontSize(20);
      doc.text("نظام إدارة المواد الخام", 105, 20, { align: "center" });
      doc.setFontSize(16);
      doc.text(periodText, 105, 30, { align: "center" });

      // Table
      const tableData = reportData.map(item => [
        item.materialName,
        item.quantityAdded.toString(),
        item.quantityConsumed.toString(),
        item.quantityRemaining.toString(),
        item.unit
      ]);

      (doc as any).autoTable({
        head: [["اسم المادة", "الكمية المضافة", "الكمية المستهلكة", "الكمية المتبقية", "الوحدة"]],
        body: tableData,
        startY: 50,
        styles: { font: "helvetica", fontSize: 10 },
        headStyles: { fillColor: [59, 130, 246] },
        alternateRowStyles: { fillColor: [245, 245, 245] }
      });

      // Summary
      const totalAdded = reportData.reduce((sum, item) => sum + item.quantityAdded, 0);
      const totalConsumed = reportData.reduce((sum, item) => sum + item.quantityConsumed, 0);
      const totalRemaining = reportData.reduce((sum, item) => sum + item.quantityRemaining, 0);

      doc.setFontSize(12);
      doc.text(`إجمالي المضاف: ${totalAdded}`, 20, (doc as any).lastAutoTable.finalY + 20);
      doc.text(`إجمالي المستهلك: ${totalConsumed}`, 20, (doc as any).lastAutoTable.finalY + 30);
      doc.text(`إجمالي المتبقي: ${totalRemaining}`, 20, (doc as any).lastAutoTable.finalY + 40);

      doc.save(`report_${reportPeriod}_${selectedYear}${reportPeriod === "monthly" ? `_${selectedMonth + 1}` : ""}.pdf`);
      
      addToast({
        type: "success",
        title: "تم تصدير التقرير بنجاح",
        message: "تم حفظ ملف PDF بنجاح"
      });
    } catch (error) {
      addToast({
        type: "error",
        title: "خطأ في التصدير",
        message: "لم يتم تصدير ملف PDF بنجاح"
      });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const exportToExcel = () => {
    try {
      const reportData = getFilteredData();
      
      // Create workbook
      const wb = XLSX.utils.book_new();
      
      // Main report sheet
      const wsData = [
        ["نظام إدارة المواد الخام"],
        [reportPeriod === "monthly" 
          ? `تقرير شهري - ${new Date(selectedYear, selectedMonth).toLocaleDateString("ar-SA", { month: "long", year: "numeric" })}`
          : `تقرير سنوي - ${selectedYear}`
        ],
        [],
        ["اسم المادة", "الكمية المضافة", "الكمية المستهلكة", "الكمية المتبقية", "الوحدة"],
        ...reportData.map(item => [
          item.materialName,
          item.quantityAdded,
          item.quantityConsumed,
          item.quantityRemaining,
          item.unit
        ])
      ];

      const ws = XLSX.utils.aoa_to_sheet(wsData);
      XLSX.utils.book_append_sheet(wb, ws, "تقرير رئيسي");

      // Summary sheet
      const totalAdded = reportData.reduce((sum, item) => sum + item.quantityAdded, 0);
      const totalConsumed = reportData.reduce((sum, item) => sum + item.quantityConsumed, 0);
      const totalRemaining = reportData.reduce((sum, item) => sum + item.quantityRemaining, 0);

      const summaryWs = XLSX.utils.aoa_to_sheet([
        ["ملخص التقرير"],
        [],
        ["إجمالي المواد", reportData.length],
        ["إجمالي الكمية المضافة", totalAdded],
        ["إجمالي الكمية المستهلكة", totalConsumed],
        ["إجمالي الكمية المتبقية", totalRemaining],
        [],
        ["المواد منخفضة المخزون"],
        ...reportData.filter(item => item.quantityRemaining < 10).map(item => [
          item.materialName,
          item.quantityRemaining,
          item.unit
        ])
      ]);
      XLSX.utils.book_append_sheet(wb, summaryWs, "ملخص");

      // Save file
      XLSX.writeFile(wb, `report_${reportPeriod}_${selectedYear}${reportPeriod === "monthly" ? `_${selectedMonth + 1}` : ""}.xlsx`);
      
      addToast({
        type: "success",
        title: "تم تصدير التقرير بنجاح",
        message: "تم حفظ ملف Excel بنجاح"
      });
    } catch (error) {
      addToast({
        type: "error",
        title: "خطأ في التصدير",
        message: "لم يتم تصدير ملف Excel بنجاح"
      });
    }
  };

  const reportData = getFilteredData();
  const totalAdded = reportData.reduce((sum, item) => sum + item.quantityAdded, 0);
  const totalConsumed = reportData.reduce((sum, item) => sum + item.quantityConsumed, 0);
  const totalRemaining = reportData.reduce((sum, item) => sum + item.quantityRemaining, 0);
  const lowStockCount = reportData.filter(item => item.quantityRemaining < 10).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-pulse text-center">
          <div className="w-12 h-12 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-xl text-gray-600">جاري تحميل التقرير...</p>
        </div>
      </div>
    );
  }

  return (
    <>
    <div className="min-h-screen bg-white" dir="rtl">
      <div className="container mx-auto px-4 py-8">
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">التقارير المتقدمة</h1>
              <p className="text-gray-600 mt-2">تقارير شهرية وسنوية مع إمكانية التصدير</p>
            </div>
            <AratexLogo />
          </div>
        </header>

        {/* Report Controls */}
        <Card className="mb-6 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
            <CardTitle className="text-xl font-bold">إعدادات التقرير</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">نوع التقرير</label>
                <select
                  value={reportPeriod}
                  onChange={(e) => setReportPeriod(e.target.value as "monthly" | "yearly")}
                  className="w-full p-2 border rounded-md"
                >
                  <option value="monthly">شهري</option>
                  <option value="yearly">سنوي</option>
                </select>
              </div>
              
              {reportPeriod === "monthly" && (
                <div>
                  <label className="block text-sm font-medium mb-2">الشهر</label>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                    className="w-full p-2 border rounded-md"
                  >
                    {["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", 
                      "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
                      .map((month, index) => (
                        <option key={index} value={index}>{month}</option>
                      ))}
                  </select>
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium mb-2">السنة</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  className="w-full p-2 border rounded-md"
                >
                  {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              
              <div className="flex items-end gap-2">
                <Button onClick={handlePrint} variant="outline" className="flex items-center gap-2">
                  <Printer className="w-4 h-4" />
                  طباعة PDF
                </Button>
                <Button onClick={exportToPDF} className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  PDF
                </Button>
                <Button onClick={exportToExcel} variant="outline" className="flex items-center gap-2">
                  <Table className="w-4 h-4" />
                  Excel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">إجمالي المضاف</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{totalAdded.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">وحدة</p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">إجمالي المستهلك</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{totalConsumed.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">وحدة</p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">إجمالي المتبقي</CardTitle>
              <Package className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{totalRemaining.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">وحدة</p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">مواد منخفضة</CardTitle>
              <AlertTriangle className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{lowStockCount}</div>
              <p className="text-xs text-muted-foreground">تحتاج إلى إعادة تعبئة</p>
            </CardContent>
          </Card>
        </div>

        {/* Report Table */}
        <Card className="shadow-lg">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b">
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              تفاصيل التقرير
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-right p-4 font-semibold text-gray-700">اسم المادة</th>
                    <th className="text-right p-4 font-semibold text-gray-700">الكمية المضافة</th>
                    <th className="text-right p-4 font-semibold text-gray-700">الكمية المستهلكة</th>
                    <th className="text-right p-4 font-semibold text-gray-700">الكمية المتبقية</th>
                    <th className="text-right p-4 font-semibold text-gray-700">الوحدة</th>
                    <th className="text-right p-4 font-semibold text-gray-700">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.map((item, index) => (
                    <tr key={index} className={`border-b ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                      <td className="p-4 font-medium">{item.materialName}</td>
                      <td className="p-4 text-green-600 font-semibold">{item.quantityAdded.toFixed(2)}</td>
                      <td className="p-4 text-red-600 font-semibold">{item.quantityConsumed.toFixed(2)}</td>
                      <td className="p-4 text-blue-600 font-semibold">{item.quantityRemaining.toFixed(2)}</td>
                      <td className="p-4">{item.unit}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          item.quantityRemaining < 10 ? "text-red-600 bg-red-50" :
                          item.quantityRemaining < 50 ? "text-yellow-600 bg-yellow-50" :
                          "text-green-600 bg-green-50"
                        }`}>
                          {item.quantityRemaining < 10 ? "منخفض" : item.quantityRemaining < 50 ? "متوسط" : "جيد"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
    <style jsx global>{`
      @media print {
        body {
          -webkit-print-color-adjust: exact;
          color-adjust: exact;
        }
        .no-print {
          display: none !important;
        }
        .print-break-before {
          page-break-before: always;
        }
        table {
          page-break-inside: auto;
        }
        tr {
          page-break-inside: avoid;
          page-break-after: auto;
        }
        td {
          page-break-inside: avoid;
          page-break-after: auto;
        }
        thead {
          display: table-header-group;
        }
        tfoot {
          display: table-footer-group;
        }
      }
    `}</style>
    </>
  );
}
