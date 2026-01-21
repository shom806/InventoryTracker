import { Card, CardContent } from "@/components/ui/card";
import { Package, TrendingDown, AlertTriangle, Activity, ArrowUp, ArrowDown } from "lucide-react";

interface DashboardStatsProps {
  totalMaterials: number;
  totalQuantity: number;
  totalConsumed: number;
  lowStockItems: number;
}

export function DashboardStats({ totalMaterials, totalQuantity, totalConsumed, lowStockItems }: DashboardStatsProps) {
  const stats = [
    {
      title: "إجمالي المواد",
      value: totalMaterials,
      icon: Package,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
      trend: "up",
      trendValue: "+12%",
    },
    {
      title: "إجمالي الكميات",
      value: totalQuantity.toFixed(2),
      icon: Activity,
      color: "text-green-600",
      bgColor: "bg-green-50",
      borderColor: "border-green-200",
      trend: "up",
      trendValue: "+8%",
    },
    {
      title: "إجمالي المستهلك",
      value: totalConsumed.toFixed(2),
      icon: TrendingDown,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      borderColor: "border-orange-200",
      trend: "down",
      trendValue: "-3%",
    },
    {
      title: "مواد قاربت على النفاد",
      value: lowStockItems,
      icon: AlertTriangle,
      color: "text-red-600",
      bgColor: "bg-red-50",
      borderColor: "border-red-200",
      trend: "up",
      trendValue: "+2",
      isWarning: lowStockItems > 0,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        const TrendIcon = stat.trend === "up" ? ArrowUp : ArrowDown;
        
        return (
          <Card 
            key={index} 
            className={`
              border-2 ${stat.borderColor} hover:shadow-lg transition-all duration-300 
              transform hover:scale-105 cursor-pointer
              ${stat.isWarning ? 'animate-pulse' : ''}
            `}
          >
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-xl ${stat.bgColor} transition-transform duration-200 hover:scale-110`}>
                  <Icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <div className={`flex items-center gap-1 text-sm font-medium ${
                  stat.trend === "up" ? "text-green-600" : "text-red-600"
                }`}>
                  <TrendIcon className="w-3 h-3" />
                  <span>{stat.trendValue}</span>
                </div>
              </div>
              
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
                <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
              </div>
              
              {stat.isWarning && (
                <div className="mt-3 p-2 bg-red-100 rounded-lg border border-red-200">
                  <p className="text-xs text-red-800 font-medium">
                    ⚠️ يتطلب انتباه فوري
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
