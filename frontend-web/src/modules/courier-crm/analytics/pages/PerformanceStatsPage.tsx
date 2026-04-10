import { useState, useEffect } from "react";
import { dashboardService } from "@/services/dashboardService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  Target,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import type { DeliveryPerformanceResponse } from "@/types/dashboard";

export default function PerformanceStatsPage() {
  const [performance, setPerformance] =
    useState<DeliveryPerformanceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(30);

  useEffect(() => {
    fetchData();
  }, [days]);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await dashboardService.getDeliveryPerformance({ days });
      setPerformance(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to fetch performance stats",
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

  if (!performance) return null;

  const { delivery_performance, active_orders } = performance;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Delivery Performance</h1>
          <p className="text-gray-500 mt-2">KPIs and performance metrics</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={days === 7 ? "default" : "outline"}
            size="sm"
            onClick={() => setDays(7)}
          >
            7 Days
          </Button>
          <Button
            variant={days === 30 ? "default" : "outline"}
            size="sm"
            onClick={() => setDays(30)}
          >
            30 Days
          </Button>
          <Button
            variant={days === 90 ? "default" : "outline"}
            size="sm"
            onClick={() => setDays(90)}
          >
            90 Days
          </Button>
        </div>
      </div>

      {/* Performance Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Delivered
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {delivery_performance.total_delivered}
            </div>
            <p className="text-xs text-muted-foreground">Last {days} days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              On-Time Deliveries
            </CardTitle>
            <Target className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {delivery_performance.on_time_deliveries}
            </div>
            <p className="text-xs text-muted-foreground">
              Within estimated time
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Late Deliveries
            </CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {delivery_performance.late_deliveries}
            </div>
            <p className="text-xs text-muted-foreground">Exceeded estimate</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">On-Time Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {delivery_performance.on_time_percentage}%
            </div>
            <p className="text-xs text-muted-foreground">Performance metric</p>
          </CardContent>
        </Card>
      </div>

      {/* Performance Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Delivery Performance Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* On-Time Percentage Visual */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">
                    On-Time Deliveries
                  </span>
                  <span className="text-sm font-semibold text-green-600">
                    {delivery_performance.on_time_percentage}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-green-500 h-4 rounded-full transition-all"
                    style={{
                      width: `${delivery_performance.on_time_percentage}%`,
                    }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {delivery_performance.on_time_deliveries} out of{" "}
                  {delivery_performance.total_delivered} deliveries
                </p>
              </div>

              {/* Late Percentage Visual */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Late Deliveries</span>
                  <span className="text-sm font-semibold text-red-600">
                    {(100 - delivery_performance.on_time_percentage).toFixed(2)}
                    %
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-red-500 h-4 rounded-full transition-all"
                    style={{
                      width: `${100 - delivery_performance.on_time_percentage}%`,
                    }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {delivery_performance.late_deliveries} out of{" "}
                  {delivery_performance.total_delivered} deliveries
                </p>
              </div>

              {/* Performance Indicators */}
              <div className="pt-4 border-t">
                <h4 className="text-sm font-medium mb-3">Performance Rating</h4>
                <div className="space-y-2">
                  {delivery_performance.on_time_percentage >= 90 && (
                    <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="text-sm font-medium text-green-800">
                        Excellent Performance
                      </span>
                    </div>
                  )}
                  {delivery_performance.on_time_percentage >= 70 &&
                    delivery_performance.on_time_percentage < 90 && (
                      <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
                        <Target className="h-5 w-5 text-blue-600" />
                        <span className="text-sm font-medium text-blue-800">
                          Good Performance
                        </span>
                      </div>
                    )}
                  {delivery_performance.on_time_percentage >= 50 &&
                    delivery_performance.on_time_percentage < 70 && (
                      <div className="flex items-center gap-2 p-3 bg-yellow-50 rounded-lg">
                        <Clock className="h-5 w-5 text-yellow-600" />
                        <span className="text-sm font-medium text-yellow-800">
                          Needs Improvement
                        </span>
                      </div>
                    )}
                  {delivery_performance.on_time_percentage < 50 && (
                    <div className="flex items-center gap-2 p-3 bg-red-50 rounded-lg">
                      <AlertCircle className="h-5 w-5 text-red-600" />
                      <span className="text-sm font-medium text-red-800">
                        Action Required
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Active Orders Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <p className="text-3xl font-bold">{active_orders.total}</p>
              <p className="text-sm text-muted-foreground">
                Total active orders
              </p>
            </div>

            <div className="space-y-4 mt-6">
              {active_orders.by_status.map((item) => {
                const percentage =
                  active_orders.total > 0
                    ? ((item.count / active_orders.total) * 100).toFixed(1)
                    : "0";
                return (
                  <div key={item.status}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium capitalize">
                        {item.status.replace("_", " ")}
                      </span>
                      <span className="text-sm font-semibold">
                        {item.count}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-500 h-2 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {percentage}%
                    </p>
                  </div>
                );
              })}
            </div>

            {active_orders.by_status.length === 0 && (
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">
                  No active orders at the moment
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Insights and Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {delivery_performance.on_time_percentage >= 90 && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <h4 className="font-semibold text-green-800 mb-2">
                  🎉 Outstanding Performance!
                </h4>
                <p className="text-sm text-green-700">
                  Your delivery performance is excellent. Keep maintaining these
                  high standards.
                </p>
              </div>
            )}
            {delivery_performance.on_time_percentage < 70 && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h4 className="font-semibold text-yellow-800 mb-2">
                  ⚠️ Performance Alert
                </h4>
                <p className="text-sm text-yellow-700">
                  Your on-time delivery rate is below target. Consider reviewing
                  your delivery processes and rider assignments.
                </p>
              </div>
            )}
            {active_orders.total > 50 && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-semibold text-blue-800 mb-2">
                  📊 High Order Volume
                </h4>
                <p className="text-sm text-blue-700">
                  You have {active_orders.total} active orders. Ensure adequate
                  resources are allocated for timely deliveries.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
