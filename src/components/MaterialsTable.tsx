"use client";

import { useState, useEffect } from "react";
import { Material } from "@/lib/firestore";
import { getMaterials, deleteMaterial } from "@/lib/firestore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Edit, Trash2, Plus, Search, Download, Eye, Package } from "lucide-react";
import { MaterialForm } from "./MaterialForm";
import { ConsumptionForm } from "./ConsumptionForm";
import { useToast } from "@/components/ui/toast";

type SortField = "name" | "quantity" | "createdAt";
type SortDirection = "asc" | "desc";

export function MaterialsTable({ companyId }: { companyId: string | null }) {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [filteredMaterials, setFilteredMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showConsumptionForm, setShowConsumptionForm] = useState(false);
  const [addingQuantityMaterial, setAddingQuantityMaterial] = useState<Material | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const { addToast } = useToast();

  const fetchMaterials = async () => {
    setLoading(true);
    const data = await getMaterials(companyId);
    setMaterials(data);
    setFilteredMaterials(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchMaterials();
  }, [companyId]);

  useEffect(() => {
    let filtered = materials.filter(material =>
      material.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      material.unit.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Sort
    filtered.sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];
      
      if (sortField === "createdAt") {
        aValue = aValue?.toDate?.() || new Date();
        bValue = bValue?.toDate?.() || new Date();
      }
      
      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    setFilteredMaterials(filtered);
    setCurrentPage(1);
  }, [materials, searchTerm, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const handleDelete = async (id: string) => {
    const material = materials.find(m => m.id === id);
    if (!material) return;
    
    if (confirm(`هل أنت متأكد من حذف مادة "${material.name}"؟`)) {
      try {
        await deleteMaterial(id);
        addToast({
          type: "success",
          title: "تم حذف المادة بنجاح",
          message: `تم حذف ${material.name} من المخزون`
        });
        fetchMaterials();
      } catch (error) {
        console.error("Error deleting material:", error);
        addToast({
          type: "error",
          title: "خطأ في الحذف",
          message: "لم يتم حذف المادة، يرجى المحاولة مرة أخرى"
        });
      }
    }
  };

  const handleFormSuccess = () => {
    setShowAddForm(false);
    setShowConsumptionForm(false);
    setAddingQuantityMaterial(null);
    setEditingMaterial(null);
    fetchMaterials();
  };

  const handleExport = () => {
    const csv = [
      ["اسم المادة", "الكمية", "الوحدة", "تاريخ الإضافة"],
      ...filteredMaterials.map(m => [
        m.name,
        m.quantity.toString(),
        m.unit,
        m.createdAt?.toDate?.()?.toLocaleDateString("ar-SA") || ""
      ])
    ].map(row => row.join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "materials.csv";
    link.click();
  };

  const totalPages = Math.ceil(filteredMaterials.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedMaterials = filteredMaterials.slice(startIndex, startIndex + itemsPerPage);

  const getStockStatus = (quantity: number) => {
    if (quantity < 10) return { color: "text-red-600 bg-red-50", label: "منخفض" };
    if (quantity < 50) return { color: "text-yellow-600 bg-yellow-50", label: "متوسط" };
    return { color: "text-green-600 bg-green-50", label: "جيد" };
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <div className="animate-pulse text-center">
              <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">جاري التحميل...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg">
      <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <CardTitle className="text-xl font-bold text-gray-900">المواد الخام</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleExport} variant="outline" size="sm">
              <Download className="w-4 h-4 ml-2" />
              تصدير
            </Button>
            <Button onClick={() => setShowConsumptionForm(true)} variant="outline" size="sm">
              <Eye className="w-4 h-4 ml-2" />
              استهلاك مادة
            </Button>
            <Button onClick={() => setShowAddForm(true)} size="sm">
              <Plus className="w-4 h-4 ml-2" />
              إضافة مادة
            </Button>
          </div>
        </div>
        
        {/* Search */}
        <div className="flex flex-col sm:flex-row gap-4 mt-4">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="البحث عن مواد..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-right p-4 font-semibold text-gray-700">
                  <button
                    onClick={() => handleSort("name")}
                    className="flex items-center gap-1 hover:text-blue-600 transition-colors"
                  >
                    اسم المادة
                    {sortField === "name" && (
                      <span className="text-blue-600">{sortDirection === "asc" ? "↑" : "↓"}</span>
                    )}
                  </button>
                </th>
                <th className="text-right p-4 font-semibold text-gray-700">
                  <button
                    onClick={() => handleSort("quantity")}
                    className="flex items-center gap-1 hover:text-blue-600 transition-colors"
                  >
                    الكمية
                    {sortField === "quantity" && (
                      <span className="text-blue-600">{sortDirection === "asc" ? "↑" : "↓"}</span>
                    )}
                  </button>
                </th>
                <th className="text-right p-4 font-semibold text-gray-700">الوحدة</th>
                <th className="text-right p-4 font-semibold text-gray-700">الحالة</th>
                <th className="text-right p-4 font-semibold text-gray-700">
                  <button
                    onClick={() => handleSort("createdAt")}
                    className="flex items-center gap-1 hover:text-blue-600 transition-colors"
                  >
                    تاريخ الإضافة
                    {sortField === "createdAt" && (
                      <span className="text-blue-600">{sortDirection === "asc" ? "↑" : "↓"}</span>
                    )}
                  </button>
                </th>
                <th className="text-right p-4 font-semibold text-gray-700">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {paginatedMaterials.map((material, index) => {
                const stockStatus = getStockStatus(material.quantity);
                return (
                  <tr 
                    key={material.id} 
                    className={`border-b hover:bg-gray-50 transition-colors ${
                      index % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                    }`}
                  >
                    <td className="p-4">
                      <div className="font-medium text-gray-900">{material.name}</div>
                    </td>
                    <td className="p-4">
                      <span className="font-semibold text-gray-900">{material.quantity}</span>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-1 bg-gray-100 rounded text-sm text-gray-700">
                        {material.unit}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${stockStatus.color}`}>
                        {stockStatus.label}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="text-sm text-gray-600">
                        {material.createdAt?.toDate?.()?.toLocaleDateString("ar-SA")}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2 justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setAddingQuantityMaterial(material)}
                          className="hover:bg-green-50 hover:border-green-300 transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingMaterial(material)}
                          className="hover:bg-blue-50 hover:border-blue-300 transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(material.id!)}
                          className="hover:bg-red-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          
          {filteredMaterials.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <Package className="w-12 h-12 mx-auto" />
              </div>
              <p className="text-gray-500 text-lg">لا توجد مواد حالياً</p>
              <p className="text-gray-400 text-sm mt-2">قم بإضافة أول مادة للبدء</p>
            </div>
          )}
        </div>
        
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t bg-gray-50">
            <div className="text-sm text-gray-600">
              عرض {startIndex + 1} إلى {Math.min(startIndex + itemsPerPage, filteredMaterials.length)} من {filteredMaterials.length} مادة
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
              >
                السابق
              </Button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <Button
                    key={page}
                    variant={currentPage === page ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentPage(page)}
                    className="w-8 h-8 p-0"
                  >
                    {page}
                  </Button>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
              >
                التالي
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      {showAddForm && (
        <MaterialForm
          onClose={() => setShowAddForm(false)}
          onSuccess={handleFormSuccess}
        />
      )}
      {editingMaterial && (
        <MaterialForm
          material={editingMaterial}
          onClose={() => setEditingMaterial(null)}
          onSuccess={handleFormSuccess}
        />
      )}
      {addingQuantityMaterial && (
        <MaterialForm
          material={addingQuantityMaterial}
          mode="addQuantity"
          onClose={() => setAddingQuantityMaterial(null)}
          onSuccess={handleFormSuccess}
        />
      )}
      {showConsumptionForm && (
        <ConsumptionForm
          materials={materials}
          onClose={() => setShowConsumptionForm(false)}
          onSuccess={handleFormSuccess}
        />
      )}
    </Card>
  );
}
