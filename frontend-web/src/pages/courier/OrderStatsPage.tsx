import { useState, useEffect } from "react";
import { dashboardService } from "@/services/dashboardService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  Package,
  TrendingUp,
  Calendar,
} from "lucide-react";
import type {
  OrderTrendsResponse,
  DashboardOverviewStats,
} from "@/types/dashboard";

export default function OrderStatsPage() {
  const [overviewStats, setOverviewStats] =
    useState<DashboardOverviewStats | null>(null);
  const [trends, setTrends] = useState<OrderTrendsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("daily");
  const [days, setDays] = useState(30);

  useEffect(() => {
    fetchData();
  }, [period, days]);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [overview, trendsData] = await Promise.all([
        dashboardService.getOverviewStats(),
        dashboardService.getOrderTrends({ period, days }),
      ]);
      setOverviewStats(overview);
      setTrends(trendsData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch order stats",
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-10">
        <p className="text-red-600 mb-4">{error}</p>
        <Button onClick={fetchData}>Retry</Button>
      </div>
    );
  }

  if (!overviewStats || !trends) return null;

  const { orders } = overviewStats;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Order Statistics</h1>
        <p className="text-gray-500 mt-2">
          Comprehensive parcel order analytics
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <Package className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {orders.total.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Today's Orders
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {orders.today.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Created today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Week</CardTitle>
            <Calendar className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {orders.this_week.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Last 7 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
            <TrendingUp className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {orders.this_month.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Order Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Order Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(orders.status_breakdown).map(
                ([status, count]) => {
                  const total = orders.total;
                  const percentage =
                    total > 0 ? ((count / total) * 100).toFixed(1) : "0";
                  return (
                    <div
                      key={status}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                        <span className="text-sm capitalize">
                          {status.replace("_", " ")}
                        </span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-semibold">{count}</span>
                        <span className="text-xs text-muted-foreground w-12 text-right">
                          {percentage}%
                        </span>
                      </div>
                    </div>
                  );
                },
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Service & Package Types</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div>
                <h4 className="text-sm font-medium mb-3">
                  Service Distribution
                </h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Standard</span>
                    <span className="font-semibold">
                      {orders.service_breakdown.standard}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Express</span>
                    <span className="font-semibold">
                      {orders.service_breakdown.express}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-3">Package Types</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Document</span>
                    <span className="font-semibold">
                      {orders.package_breakdown.document}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Package</span>
                    <span className="font-semibold">
                      {orders.package_breakdown.package}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-3">Order Types</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Manual</span>
                    <span className="font-semibold">
                      {orders.order_type_breakdown.manual}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Online</span>
                    <span className="font-semibold">
                      {orders.order_type_breakdown.online}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Trends Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Order Trends</CardTitle>
            <div className="flex gap-2">
              <Button
                variant={period === "daily" ? "default" : "outline"}
                size="sm"
                onClick={() => setPeriod("daily")}
              >
                Daily
              </Button>
              <Button
                variant={period === "weekly" ? "default" : "outline"}
                size="sm"
                onClick={() => setPeriod("weekly")}
              >
                Weekly
              </Button>
              <Button
                variant={period === "monthly" ? "default" : "outline"}
                size="sm"
                onClick={() => setPeriod("monthly")}
              >
                Monthly
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {trends.trends.slice(-10).map((trend, index) => (
              <div
                key={index}
                className="flex items-center justify-between py-2 border-b"
              >
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {new Date(trend.period).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-6 text-sm">
                  <div>
                    <span className="text-muted-foreground">Orders:</span>
                    <span className="font-semibold ml-2">{trend.orders}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Delivered:</span>
                    <span className="font-semibold ml-2 text-green-600">
                      {trend.delivered}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Revenue:</span>
                    <span className="font-semibold ml-2">
                      NPR {trend.revenue.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
