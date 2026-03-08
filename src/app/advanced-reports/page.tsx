"use client";

import { useState, useEffect } from "react";
import { Material, Consumption, Movement } from "@/lib/firestore";
import { getMaterials, getConsumptions, getRecentMovements } from "@/lib/firestore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { getSelectedCompanyId, getSelectedCompanyName } from "@/lib/company";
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
import jsPDF from "jspdf";
import "jspdf-autotable";
import * as XLSX from "xlsx";

interface ReportData {
  materialName: string;
  openingStock: number;
  quantityIn: number;
  quantityOut: number;
  closingStock: number;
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
  const [companyName, setCompanyName] = useState<string>("");
  const { addToast } = useToast();

  const getReportRange = () => {
    const startDate = new Date(selectedYear, reportPeriod === "monthly" ? selectedMonth : 0, 1);
    const endDate = reportPeriod === "monthly"
      ? new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59)
      : new Date(selectedYear, 11, 31, 23, 59, 59);
    return { startDate, endDate };
  };

  const formatRange = (startDate: Date, endDate: Date) => {
    const s = startDate.toLocaleDateString("en-GB");
    const e = endDate.toLocaleDateString("en-GB");
    return `${s} - ${e}`;
  };

  const formatFromTo = (startDate: Date, endDate: Date) => {
    const from = startDate.toLocaleDateString("en-GB");
    const to = endDate.toLocaleDateString("en-GB");
    return { from, to };
  };

  const formatPrintedOn = (d: Date) => {
    const weekday = d.toLocaleDateString("en-GB", { weekday: "long" });
    const date = d.toLocaleDateString("en-GB");
    return `${weekday}, ${date}`;
  };

  useEffect(() => {
    fetchData();
    setCompanyName(getSelectedCompanyName() || "");
  }, []);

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

      const quantityOut = materialConsumptions.reduce((sum, c) => sum + (c.quantity ?? 0), 0);

      const quantityIn = materialMovements
        .filter((m) => {
          if (m.type === "add") return true;
          if (m.type === "edit" && (m.quantity ?? 0) > 0) return true;
          return false;
        })
        .reduce((sum, m) => sum + (m.quantity ?? 0), 0);

      const closingStock = material.quantity ?? 0;
      const openingStock = closingStock - quantityIn + quantityOut;

      return {
        materialName: material.name,
        openingStock,
        quantityIn,
        quantityOut,
        closingStock,
        unit: material.unit ?? ""
      };
    });
  };

  const exportToPDF = () => {
    try {
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const reportData = getFilteredData();
      const { startDate, endDate } = getReportRange();
      const printedOn = formatPrintedOn(new Date());
      const periodText = reportPeriod === "monthly" 
        ? `تقرير شهري - ${new Date(selectedYear, selectedMonth).toLocaleDateString("ar-SA", { month: "long", year: "numeric" })}`
        : `تقرير سنوي - ${selectedYear}`;
      const { from, to } = formatFromTo(startDate, endDate);
      const rangeText = `From: ${from}    To: ${to}`;

      // Header
      doc.setFontSize(14);
      doc.text("نظام إدارة المواد الخام", 148, 12, { align: "center" });
      doc.setFontSize(11);
      doc.text(periodText, 148, 18, { align: "center" });
      doc.setFontSize(9);
      doc.text(rangeText, 148, 22, { align: "center" });
      doc.text(`Printed on: ${printedOn}`, 148, 26, { align: "center" });

      // Table
      const tableData = reportData.map(item => [
        item.materialName,
        item.openingStock.toFixed(2),
        item.quantityIn.toFixed(2),
        item.quantityOut.toFixed(2),
        item.closingStock.toFixed(2),
        item.unit
      ]);

      (doc as any).autoTable({
        head: [["Item Name", "Opening Stock", "Quantity In", "Quantity Out", "Closing Stock", "Unit"]],
        body: tableData,
        startY: 30,
        theme: "grid",
        styles: {
          font: "helvetica",
          fontSize: 9,
          lineWidth: 0.1,
          lineColor: [0, 0, 0],
          textColor: [0, 0, 0],
          cellPadding: 2.2,
          halign: "right",
        },
        headStyles: {
          fillColor: [242, 242, 242],
          textColor: [0, 0, 0],
          fontStyle: "bold",
          halign: "right",
        },
        columnStyles: {
          0: { cellWidth: 85, halign: "right" },
          1: { cellWidth: 36, halign: "right" },
          2: { cellWidth: 36, halign: "right" },
          3: { cellWidth: 36, halign: "right" },
          4: { cellWidth: 36, halign: "right" },
          5: { cellWidth: 20, halign: "right" },
        },
      });

      // Summary
      const totalIn = reportData.reduce((sum, item) => sum + item.quantityIn, 0);
      const totalOut = reportData.reduce((sum, item) => sum + item.quantityOut, 0);
      const totalClosing = reportData.reduce((sum, item) => sum + item.closingStock, 0);

      const summaryY = (doc as any).lastAutoTable.finalY + 8;
      doc.setFontSize(10);
      doc.text(`Total In: ${totalIn.toFixed(2)}`, 15, summaryY);
      doc.text(`Total Out: ${totalOut.toFixed(2)}`, 15, summaryY + 6);
      doc.text(`Total Closing: ${totalClosing.toFixed(2)}`, 15, summaryY + 12);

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
      const { startDate, endDate } = getReportRange();
      const printedOn = formatPrintedOn(new Date());
      const { from, to } = formatFromTo(startDate, endDate);
      
      // Create workbook
      const wb = XLSX.utils.book_new();
      
      // Main report sheet
      const wsData = [
        ["نظام إدارة المواد الخام"],
        ...(companyName ? [["Company", companyName]] : []),
        [reportPeriod === "monthly" 
          ? `تقرير شهري - ${new Date(selectedYear, selectedMonth).toLocaleDateString("ar-SA", { month: "long", year: "numeric" })}`
          : `تقرير سنوي - ${selectedYear}`
        ],
        ["From", from],
        ["To", to],
        ["Printed on", printedOn],
        [],
        ["Item Name", "Opening Stock", "Quantity In", "Quantity Out", "Closing Stock", "Unit"],
        ...reportData.map(item => [
          item.materialName,
          item.openingStock,
          item.quantityIn,
          item.quantityOut,
          item.closingStock,
          item.unit
        ])
      ];

      const ws = XLSX.utils.aoa_to_sheet(wsData);
      XLSX.utils.book_append_sheet(wb, ws, "تقرير رئيسي");

      // Summary sheet
      const totalIn = reportData.reduce((sum, item) => sum + item.quantityIn, 0);
      const totalOut = reportData.reduce((sum, item) => sum + item.quantityOut, 0);
      const totalClosing = reportData.reduce((sum, item) => sum + item.closingStock, 0);

      const summaryWs = XLSX.utils.aoa_to_sheet([
        ["ملخص التقرير"],
        [],
        ["إجمالي المواد", reportData.length],
        ["Total In", totalIn],
        ["Total Out", totalOut],
        ["Total Closing", totalClosing],
        [],
        ["المواد منخفضة المخزون"],
        ...reportData.filter(item => item.closingStock < 10).map(item => [
          item.materialName,
          item.closingStock,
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
  const totalIn = reportData.reduce((sum, item) => sum + item.quantityIn, 0);
  const totalOut = reportData.reduce((sum, item) => sum + item.quantityOut, 0);
  const totalClosing = reportData.reduce((sum, item) => sum + item.closingStock, 0);
  const lowStockCount = reportData.filter(item => item.closingStock < 10).length;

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
            {companyName && (
              <div className="px-6 py-3 rounded-xl border-2 border-blue-500/30 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25">
                <span className="text-xl font-bold tracking-wide">
                  {companyName}
                </span>
              </div>
            )}
          </div>
          <div className="print-only mt-3">
            {(() => {
              const { startDate, endDate } = getReportRange();
              const { from, to } = formatFromTo(startDate, endDate);
              const reportTypeLabel = reportPeriod === "monthly" ? "MONTHLY REPORT" : "YEARLY REPORT";
              return (
                <div className="text-xs text-gray-900" style={{ direction: "ltr" }}>
                  <div className="font-bold tracking-wider">{reportTypeLabel}</div>
                  <div className="my-2 h-px bg-gray-300" />
                  <div className="grid grid-cols-2 gap-x-6 gap-y-1" style={{ maxWidth: 520 }}>
                    <div><span className="font-semibold">From:</span> {from}</div>
                    <div><span className="font-semibold">To:</span> {to}</div>
                    <div className="col-span-2"><span className="font-semibold">Printed on:</span> {formatPrintedOn(new Date())}</div>
                  </div>
                </div>
              );
            })()}
          </div>
        </header>

        {/* Report Controls */}
        <Card className="mb-6 shadow-lg no-print">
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 no-print">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Quantity In</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{totalIn.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">وحدة</p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Quantity Out</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{totalOut.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">وحدة</p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Closing Stock</CardTitle>
              <Package className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{totalClosing.toFixed(2)}</div>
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
              <table className="w-full print-table">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-right p-4 font-semibold text-gray-700">Item Name</th>
                    <th className="text-right p-4 font-semibold text-gray-700">Opening Stock</th>
                    <th className="text-right p-4 font-semibold text-gray-700">Quantity In</th>
                    <th className="text-right p-4 font-semibold text-gray-700">Quantity Out</th>
                    <th className="text-right p-4 font-semibold text-gray-700">Closing Stock</th>
                    <th className="text-right p-4 font-semibold text-gray-700">Unit</th>
                    <th className="text-right p-4 font-semibold text-gray-700">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.map((item, index) => (
                    <tr key={index} className={`border-b ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                      <td className="p-4 font-medium">{item.materialName}</td>
                      <td className="p-4 font-semibold">{item.openingStock.toFixed(2)}</td>
                      <td className="p-4 text-green-600 font-semibold">{item.quantityIn.toFixed(2)}</td>
                      <td className="p-4 text-red-600 font-semibold">{item.quantityOut.toFixed(2)}</td>
                      <td className="p-4 text-blue-600 font-semibold">{item.closingStock.toFixed(2)}</td>
                      <td className="p-4">{item.unit}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          item.closingStock < 10 ? "text-red-600 bg-red-50" :
                          item.closingStock < 50 ? "text-yellow-600 bg-yellow-50" :
                          "text-green-600 bg-green-50"
                        }`}>
                          {item.closingStock < 10 ? "منخفض" : item.closingStock < 50 ? "متوسط" : "جيد"}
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
        @page {
          size: A4 landscape;
          margin: 10mm;
        }
        body {
          -webkit-print-color-adjust: exact;
          color-adjust: exact;
          background: #fff !important;
        }
        .no-print {
          display: none !important;
        }
        .print-only {
          display: block !important;
        }
        .print-break-before {
          page-break-before: always;
        }
        .container {
          max-width: none !important;
          padding: 0 !important;
          margin: 0 !important;
        }
        h1 {
          font-size: 14px !important;
          margin: 0 0 6px 0 !important;
        }
        p {
          margin: 0 0 10px 0 !important;
          color: #111 !important;
          font-size: 11px !important;
        }
        table {
          width: 100% !important;
          border-collapse: collapse !important;
          page-break-inside: auto;
        }
        .print-table {
          direction: ltr !important;
        }
        .print-table th,
        .print-table td {
          text-align: left !important;
        }
        .print-table td:not(:first-child),
        .print-table th:not(:first-child) {
          text-align: right !important;
        }
        .print-table th:last-child,
        .print-table td:last-child {
          display: none !important;
        }
        thead {
          display: table-header-group;
        }
        th,
        td {
          border: 1px solid #000 !important;
          padding: 6px 8px !important;
          font-size: 11px !important;
          line-height: 1.2 !important;
          color: #000 !important;
          background: #fff !important;
        }
        th {
          font-weight: 700 !important;
          background: #f2f2f2 !important;
        }
        tr {
          page-break-inside: avoid;
          page-break-after: auto;
        }
        td {
          page-break-inside: avoid;
          page-break-after: auto;
        }
        tfoot {
          display: table-footer-group;
        }
      }

      .print-only {
        display: none;
      }
    `}</style>
    </>
  );
}
