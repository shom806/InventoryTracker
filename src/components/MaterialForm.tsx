"use client";

import { useState } from "react";
import { Material } from "@/lib/firestore";
import { addMaterial, addMaterialQuantity, updateMaterial } from "@/lib/firestore";
import { useToast } from "@/components/ui/toast";
import { getSelectedCompanyId } from "@/lib/company";

interface MaterialFormProps {
  material?: Material;
  mode?: "create" | "edit" | "addQuantity";
  onClose: () => void;
  onSuccess: () => void;
}

export function MaterialForm({ material, mode, onClose, onSuccess }: MaterialFormProps) {
  const resolvedMode: "create" | "edit" | "addQuantity" = mode ?? (material?.id ? "edit" : "create");
  const [formData, setFormData] = useState({
    name: material?.name || "",
    quantity: resolvedMode === "addQuantity" ? "" : material?.quantity != null ? String(material.quantity) : "",
    unit: material?.unit || "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const { addToast } = useToast();

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};
    const parsedQuantity = Number.parseFloat(formData.quantity);
    
    if (resolvedMode !== "addQuantity" && !formData.name.trim()) {
      newErrors.name = "يرجى إدخال اسم المادة";
    }
    
    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      newErrors.quantity = "يرجى إدخال كمية صحيحة أكبر من صفر";
    } else if (parsedQuantity > 1000000) {
      newErrors.quantity = "الكمية كبيرة جداً، يرجى التحقق من القيمة";
    }
    
    if (resolvedMode !== "addQuantity" && !formData.unit.trim()) {
      newErrors.unit = "يرجى إدخال الوحدة";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    const payload = {
      name: formData.name.trim(),
      unit: formData.unit.trim(),
      quantity: Number.parseFloat(formData.quantity),
    };

    const companyId = material?.companyId || getSelectedCompanyId();
    if (!companyId) {
      addToast({
        type: "error",
        title: "يجب اختيار شركة",
        message: "يرجى اختيار شركة قبل إضافة/تعديل المواد"
      });
      return;
    }

    setLoading(true);
    try {
      if (resolvedMode === "addQuantity") {
        if (!material?.id) {
          throw new Error("Material id is required for addQuantity");
        }
        await addMaterialQuantity(material.id, payload.quantity);

        addToast({
          type: "success",
          title: "تمت إضافة الكمية بنجاح",
          message: `تمت إضافة ${payload.quantity} ${material.unit} إلى ${material.name}`
        });
      } else if (material?.id) {
        await updateMaterial(material.id, payload, companyId);
        addToast({
          type: "success",
          title: "تم تحديث المادة بنجاح",
          message: `تم تحديث ${formData.name}`
        });
      } else {
        await addMaterial({ ...payload, companyId });
        addToast({
          type: "success",
          title: "تم إضافة المادة بنجاح",
          message: `تم إضافة ${formData.name} إلى المخزون`
        });
      }
      
      onSuccess();
    } catch (error) {
      console.error("Error saving material:", error);
      addToast({
        type: "error",
        title: "خطأ في الحفظ",
        message: "لم يتم حفظ المادة، يرجى المحاولة مرة أخرى"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-white flex items-center justify-center z-[999] p-4"
      style={{ backgroundColor: "#ffffff" }}
      onClick={handleBackdropClick}
    >
      <div 
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md transform transition-all duration-300 scale-100 border border-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 rounded-t-2xl border-b border-blue-100">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">📦</span>
            </div>
            {resolvedMode === "addQuantity" ? "إضافة كمية لمادة" : material ? "تعديل مادة" : "إضافة مادة جديدة"}
          </h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {resolvedMode !== "addQuantity" && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">اسم المادة</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value });
                  if (errors.name) setErrors({ ...errors, name: "" });
                }}
                className={`w-full p-3 border-2 rounded-lg transition-colors duration-200 bg-white text-gray-900 ${errors.name ? "border-red-500 bg-red-50" : "border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"}`}
                placeholder="أدخل اسم المادة"
                required
              />
              {errors.name && (
                <p className="text-red-500 text-sm mt-2 flex items-center gap-1">
                  <span className="text-red-500">⚠️</span>
                  {errors.name}
                </p>
              )}
            </div>
          )}
          
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">{resolvedMode === "addQuantity" ? "الكمية المضافة" : "الكمية"}</label>
            <input
              type="text"
              inputMode="decimal"
              value={formData.quantity}
              onChange={(e) => {
                setFormData({ ...formData, quantity: e.target.value });
                if (errors.quantity) setErrors({ ...errors, quantity: "" });
              }}
              className={`w-full p-3 border-2 rounded-lg transition-colors duration-200 bg-white text-gray-900 ${errors.quantity ? "border-red-500 bg-red-50" : "border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"}`}
              placeholder="0.00"
              required
            />
            {errors.quantity && (
              <p className="text-red-500 text-sm mt-2 flex items-center gap-1">
                <span className="text-red-500">⚠️</span>
                {errors.quantity}
              </p>
            )}
          </div>
          
          {resolvedMode !== "addQuantity" && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">الوحدة</label>
              <input
                type="text"
                value={formData.unit}
                onChange={(e) => {
                  setFormData({ ...formData, unit: e.target.value });
                  if (errors.unit) setErrors({ ...errors, unit: "" });
                }}
                className={`w-full p-3 border-2 rounded-lg transition-colors duration-200 bg-white text-gray-900 ${errors.unit ? "border-red-500 bg-red-50" : "border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"}`}
                placeholder="مثال: كيلو، لتر، متر، قطعة"
                required
              />
              {errors.unit && (
                <p className="text-red-500 text-sm mt-2 flex items-center gap-1">
                  <span className="text-red-500">⚠️</span>
                  {errors.unit}
                </p>
              )}
            </div>
          )}
          
          <div className="flex gap-3 justify-end pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200 font-semibold"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors duration-200 font-semibold shadow-lg"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  جاري الحفظ...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  📦
                  {resolvedMode === "addQuantity" ? "إضافة الكمية" : material ? "تحديث المادة" : "إضافة المادة"}
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}