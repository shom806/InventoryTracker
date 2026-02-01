"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  LayoutDashboard, 
  Package, 
  TrendingDown, 
  FileText, 
  Settings, 
  Bell,
  Menu,
  X,
  BarChart3,
  Building2,
  Plus
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface NavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function Navigation({ activeTab, onTabChange }: NavigationProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const router = useRouter();

  const menuItems = [
    { id: "dashboard", label: "لوحة التحكم", icon: LayoutDashboard },
    { id: "materials", label: "المواد الخام", icon: Package },
    { id: "consumption", label: "الاستهلاك", icon: TrendingDown },
    { id: "reports", label: "التقارير", icon: FileText },
    { id: "advanced-reports", label: "تقارير متقدمة", icon: BarChart3 },
    { id: "settings", label: "الإعدادات", icon: Settings },
  ];

  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-4 right-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </Button>
      </div>

      {/* Navigation Sidebar */}
      <nav className={`
        fixed lg:static inset-y-0 right-0 z-40 w-64 bg-white border-l border-gray-200
        transform transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"}
      `}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-900">نظام المواد الخام</h2>
            <p className="text-sm text-gray-600 mt-1">إدارة المخزون الذكية</p>
          </div>

          {/* Menu Items */}
          <div className="flex-1 p-4">
            <ul className="space-y-2">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                
                return (
                  <li key={item.id}>
                    <button
                      onClick={() => {
                        if (item.id === "advanced-reports") {
                          router.push("/advanced-reports");
                        } else {
                          onTabChange(item.id);
                        }
                        setIsMobileMenuOpen(false);
                      }}
                      className={`
                        w-full flex items-center gap-3 px-4 py-3 rounded-lg text-right
                        transition-all duration-200 ease-in-out
                        ${isActive 
                          ? "bg-blue-50 text-blue-600 border-r-2 border-blue-600" 
                          : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                        }
                      `}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6">
              <button
                onClick={() => {
                  onTabChange("settings");
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-right bg-blue-600 text-white hover:bg-blue-700 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-white/15 rounded-lg flex items-center justify-center">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <span className="font-semibold">إضافة شركة</span>
                </div>
                <Plus className="w-4 h-4" />
              </button>
              <p className="text-xs text-gray-500 mt-2 px-1">سيتم فتح الإعدادات لإضافة/إدارة الشركات</p>
            </div>
          </div>

          {/* Notifications */}
          <div className="p-4 border-t border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-gray-700">الإشعارات</span>
              <Bell className="w-4 h-4 text-gray-500" />
            </div>
            <div className="space-y-2">
              <div className="p-2 bg-red-50 rounded-lg border border-red-200">
                <p className="text-xs text-red-800">3 مواد قاربت على النفاد</p>
              </div>
              <div className="p-2 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-xs text-blue-800">تحديث جديد متاح</p>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile menu overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-white bg-opacity-80 z-30 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </>
  );
}
