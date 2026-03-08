"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Movement } from "@/lib/firestore";
import { getRecentMovements } from "@/lib/firestore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Clock, Activity, Package, Search, X, RefreshCw } from "lucide-react";
import { getSelectedCompanyId } from "@/lib/company";

export default function MovementsPage() {
  const router = useRouter();
  const [movements, setMovements] = useState<Movement[]>([]);
  const [filteredMovements, setFilteredMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMovement, setSelectedMovement] = useState<Movement | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);

  useEffect(() => {
    setCompanyId(getSelectedCompanyId());
  }, []);

  const fetchMovements = async () => {
    if (!companyId) return;
    setLoading(true);
    const data = await getRecentMovements(1000, companyId);
    setMovements(data);
    setFilteredMovements(data);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    if (companyId) {
      fetchMovements();
    }
  }, [companyId]);

  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredMovements(movements);
    } else {
      const filtered = movements.filter(m => 
        m.details?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.user?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.type?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredMovements(filtered);
    }
  }, [searchTerm, movements]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchMovements();
  };

  const getMovementTypeText = (type: string) => {
    switch (type) {
      case "add": return "إضافة";
      case "edit": return "تعديل";
      case "consume": return "استهلاك";
      case "delete": return "حذف";
      default: return type;
    }
  };

  const getMovementTypeColor = (type: string) => {
    switch (type) {
      case "add": return "text-green-600 bg-green-50 border-green-200";
      case "edit": return "text-blue-600 bg-blue-50 border-blue-200";
      case "consume": return "text-orange-600 bg-orange-50 border-orange-200";
      case "delete": return "text-red-600 bg-red-50 border-red-200";
      default: return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  const getMovementIcon = (type: string) => {
    switch (type) {
      case "add": return Package;
      case "edit": return Activity;
      case "consume": return Clock;
      case "delete": return Activity;
      default: return Activity;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/")}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            عودة
          </Button>
          <h1 className="text-2xl font-bold text-gray-900">جميع الحركات</h1>
        </div>

        {/* Search and Refresh */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="بحث في الحركات..."
                  value={searchTerm}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                  className="w-full p-3 pr-10 border-2 border-gray-300 rounded-lg bg-white text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="absolute left-3 top-1/2 transform -translate-y-1/2"
                  >
                    <X className="w-4 h-4 text-gray-400" />
                  </button>
                )}
              </div>
              <Button
                variant="outline"
                onClick={handleRefresh}
                disabled={refreshing}
                className="flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                تحديث
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Movements List */}
        <Card>
          <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-bold text-gray-900">
                سجل الحركات ({filteredMovements.length})
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-pulse text-center">
                  <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                  <p className="text-gray-600 text-sm">جاري التحميل...</p>
                </div>
              </div>
            ) : filteredMovements.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Clock className="w-12 h-12 mx-auto" />
                </div>
                <p className="text-gray-500 text-lg">لا توجد حركات</p>
                <p className="text-gray-400 text-sm mt-2">
                  {searchTerm ? "جرب بحث مختلف" : "ستظهر هنا جميع الحركات"}
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[70vh] overflow-y-auto">
                {filteredMovements.map((movement, index) => {
                  const Icon = getMovementIcon(movement.type);
                  return (
                    <div
                      key={movement.id}
                      onClick={() => setSelectedMovement(movement)}
                      className={`
                        flex items-center justify-between p-4 border rounded-lg 
                        hover:shadow-md transition-all duration-200 cursor-pointer
                        ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}
                      `}
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className={`p-3 rounded-lg ${getMovementTypeColor(movement.type)}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getMovementTypeColor(movement.type)}`}>
                              {getMovementTypeText(movement.type)}
                            </span>
                          </div>
                          <p className="font-medium text-gray-900 truncate">{movement.details}</p>
                          <div className="flex items-center gap-4 mt-1 flex-wrap">
                            {movement.quantity && (
                              <span className="text-xs text-gray-500">
                                الكمية: <span className="font-medium">{movement.quantity}</span>
                              </span>
                            )}
                            {movement.user && (
                              <span className="text-xs text-gray-500">
                                المستخدم: <span className="font-medium">{movement.user}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-left text-sm text-gray-500 whitespace-nowrap mr-4">
                        {movement.createdAt?.toDate?.()?.toLocaleString("ar-SA", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Detail Modal */}
        {selectedMovement && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setSelectedMovement(null)}
          >
            <Card
              className="w-full max-w-md shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-bold text-gray-900">تفاصيل الحركة</CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedMovement(null)}
                    className="hover:bg-purple-100"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-lg ${getMovementTypeColor(selectedMovement.type)}`}>
                    {(() => {
                      const Icon = getMovementIcon(selectedMovement.type);
                      return <Icon className="w-5 h-5" />;
                    })()}
                  </div>
                  <div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getMovementTypeColor(selectedMovement.type)}`}>
                      {getMovementTypeText(selectedMovement.type)}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500 mb-1">التفاصيل</p>
                    <p className="font-medium text-gray-900">{selectedMovement.details || "—"}</p>
                  </div>

                  {selectedMovement.quantity && (
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-sm text-gray-500 mb-1">الكمية</p>
                      <p className="font-medium text-gray-900">{selectedMovement.quantity}</p>
                    </div>
                  )}

                  {selectedMovement.user && (
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-sm text-gray-500 mb-1">المستخدم</p>
                      <p className="font-medium text-gray-900">{selectedMovement.user}</p>
                    </div>
                  )}

                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500 mb-1">التاريخ والوقت</p>
                    <p className="font-medium text-gray-900">
                      {selectedMovement.createdAt?.toDate?.()?.toLocaleString("ar-SA", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit"
                      })}
                    </p>
                  </div>
                </div>

                <Button
                  className="w-full"
                  onClick={() => setSelectedMovement(null)}
                >
                  إغلاق
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
