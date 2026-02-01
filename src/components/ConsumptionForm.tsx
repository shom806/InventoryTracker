"use client";

import { useState } from "react";
import { Material } from "@/lib/firestore";
import { addConsumption } from "@/lib/firestore";
import { Timestamp } from "firebase/firestore";
import { useToast } from "@/components/ui/toast";
import { getSelectedCompanyId } from "@/lib/company";

interface ConsumptionFormProps {
  materials: Material[];
  onClose: () => void;
  onSuccess: () => void;
}

export function ConsumptionForm({ materials, onClose, onSuccess }: ConsumptionFormProps) {
  const [formData, setFormData] = useState({
    materialId: "",
    quantity: "",
    reason: "",
    user: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const { addToast } = useToast();

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};
    const parsedQuantity = Number.parseFloat(formData.quantity);
    
    if (!formData.materialId) {
      newErrors.materialId = "يرجى اختيار المادة";
    }
    
    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      newErrors.quantity = "يرجى إدخال كمية صحيحة أكبر من صفر";
    } else if (parsedQuantity > 1000000) {
      newErrors.quantity = "الكمية كبيرة جداً، يرجى التحقق من القيمة";
    }

    const selectedMaterial = materials.find(m => m.id === formData.materialId);
    if (selectedMaterial && Number.isFinite(parsedQuantity) && parsedQuantity > selectedMaterial.quantity) {
      newErrors.quantity = `الكمية المطلوبة (${parsedQuantity}) أكبر من الكمية المتوفرة (${selectedMaterial.quantity})`;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    const selectedMaterial = materials.find(m => m.id === formData.materialId);
    if (!selectedMaterial) return;

    const companyId = selectedMaterial.companyId || getSelectedCompanyId();
    if (!companyId) {
      addToast({
        type: "error",
        title: "يجب اختيار شركة",
        message: "يرجى اختيار شركة قبل تسجيل الاستهلاك"
      });
      return;
    }

    const payload = {
      companyId,
      materialId: formData.materialId,
      quantity: Number.parseFloat(formData.quantity),
      reason: formData.reason,
      user: formData.user,
      date: Timestamp.now(),
    };

    setLoading(true);
    try {
      await addConsumption(payload);
      
      addToast({
        type: "success",
        title: "تم تسجيل الاستهلاك بنجاح",
        message: `تم استهلاك ${payload.quantity} ${selectedMaterial.unit} من ${selectedMaterial.name}`
      });
      
      onSuccess();
    } catch (error) {
      console.error("Error recording consumption:", error);
      addToast({
        type: "error",
        title: "خطأ في التسجيل",
        message: "لم يتم تسجيل الاستهلاك، يرجى المحاولة مرة أخرى"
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
        <div className="bg-gradient-to-r from-orange-50 to-amber-50 px-6 py-4 rounded-t-2xl border-b border-orange-100">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">📉</span>
            </div>
            تسجيل استهلاك مادة
          </h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">المادة</label>
            <select
              value={formData.materialId}
              onChange={(e) => {
                setFormData({ ...formData, materialId: e.target.value });
                if (errors.materialId) setErrors({ ...errors, materialId: "" });
              }}
              className={`w-full p-3 border-2 rounded-lg transition-colors duration-200 bg-white text-gray-900 ${errors.materialId ? "border-red-500 bg-red-50" : "border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"}`}
              required
            >
              <option value="">اختر المادة</option>
              {materials.map((material) => (
                <option key={material.id} value={material.id}>
                  {material.name} (متوفر: {material.quantity} {material.unit})
                </option>
              ))}
            </select>
            {errors.materialId && (
              <p className="text-red-500 text-sm mt-2 flex items-center gap-1">
                <span className="text-red-500">⚠️</span>
                {errors.materialId}
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">الكمية</label>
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
          
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">السبب</label>
            <input
              type="text"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              className="w-full p-3 border-2 border-gray-300 rounded-lg transition-colors duration-200 bg-white text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              placeholder="سبب الاستهلاك (اختياري)"
            />
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">المستخدم</label>
            <input
              type="text"
              value={formData.user}
              onChange={(e) => setFormData({ ...formData, user: e.target.value })}
              className="w-full p-3 border-2 border-gray-300 rounded-lg transition-colors duration-200 bg-white text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              placeholder="اسم المستخدم (اختياري)"
            />
          </div>
          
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
              className="px-6 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors duration-200 font-semibold shadow-lg"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  جاري التسجيل...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  📉
                  تسجيل الاستهلاك
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
