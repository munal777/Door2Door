import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { dashboardService } from "@/services/dashboardService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  Package,
  CheckCircle,
  Clock,
  DollarSign,
  Truck,
  ArrowRight,
  BarChart3,
  Target,
} from "lucide-react";
import type { DashboardOverviewStats } from "@/types/dashboard";

export default function CourierDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardOverviewStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await dashboardService.getOverviewStats();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch stats");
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
        <Button onClick={fetchStats}>Retry</Button>
      </div>
    );
  }

  if (!stats) return null;

  const { orders, revenue, payment, delivery, transport } = stats;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-gray-500 mt-2">
          Overview of your courier operations
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card
          className="hover:shadow-lg transition-shadow cursor-pointer"
          onClick={() => navigate("/courier/analytics/orders")}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <Package className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {orders.total.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              {orders.today} today · {orders.this_week} this week
            </p>
          </CardContent>
        </Card>

        <Card
          className="hover:shadow-lg transition-shadow cursor-pointer"
          onClick={() => navigate("/courier/analytics/revenue")}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              NPR {revenue.total.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              NPR {revenue.today.toLocaleString()} today
            </p>
          </CardContent>
        </Card>

        <Card
          className="hover:shadow-lg transition-shadow cursor-pointer"
          onClick={() => navigate("/courier/analytics/performance")}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delivered</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {orders.status_breakdown.delivered.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              {delivery.delivery_rate}% delivery rate
            </p>
          </CardContent>
        </Card>

        <Card
          className="hover:shadow-lg transition-shadow cursor-pointer"
          onClick={() => navigate("/courier/analytics/shipments")}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Shipments
            </CardTitle>
            <Truck className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{transport.active_buckets}</div>
            <p className="text-xs text-muted-foreground">Transport buckets</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Order Status Overview */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Order Status</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/courier/analytics/orders")}
              className="text-blue-600 hover:text-blue-700"
            >
              View All <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <span className="text-sm">In Transit</span>
                </div>
                <span className="font-semibold">
                  {orders.status_breakdown.in_transit}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-orange-500" />
                  <span className="text-sm">Out for Delivery</span>
                </div>
                <span className="font-semibold">
                  {orders.status_breakdown.out_for_delivery}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500" />
                  <span className="text-sm">Confirmed</span>
                </div>
                <span className="font-semibold">
                  {orders.status_breakdown.confirmed}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span className="text-sm">Delivered</span>
                </div>
                <span className="font-semibold">
                  {orders.status_breakdown.delivered}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Revenue Overview */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Revenue Snapshot</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/courier/analytics/revenue")}
              className="text-blue-600 hover:text-blue-700"
            >
              View All <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">This Week</p>
                <p className="text-2xl font-bold">
                  NPR {revenue.this_week.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">This Month</p>
                <p className="text-2xl font-bold">
                  NPR {revenue.this_month.toLocaleString()}
                </p>
              </div>
              <div className="pt-2 border-t">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">COD Orders</span>
                  <span className="font-semibold">{payment.cod_orders}</span>
                </div>
                <div className="flex items-center justify-between text-sm mt-2">
                  <span className="text-muted-foreground">eSewa Orders</span>
                  <span className="font-semibold">{payment.esewa_orders}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Service Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Service & Payment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div>
                <h4 className="text-sm font-medium mb-3">Service Types</h4>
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

              <div className="border-t pt-4">
                <h4 className="text-sm font-medium mb-3">Payment Status</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm">Pending</span>
                    </div>
                    <span className="font-semibold">
                      {payment.total_pending}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Paid</span>
                    </div>
                    <span className="font-semibold">{payment.total_paid}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Button
          variant="outline"
          className="h-20 flex flex-col items-center justify-center gap-2"
          onClick={() => navigate("/courier/analytics/orders")}
        >
          <BarChart3 className="h-5 w-5" />
          <span className="text-sm font-medium">Order Analytics</span>
        </Button>

        <Button
          variant="outline"
          className="h-20 flex flex-col items-center justify-center gap-2"
          onClick={() => navigate("/courier/analytics/revenue")}
        >
          <DollarSign className="h-5 w-5" />
          <span className="text-sm font-medium">Revenue Analytics</span>
        </Button>

        <Button
          variant="outline"
          className="h-20 flex flex-col items-center justify-center gap-2"
          onClick={() => navigate("/courier/analytics/shipments")}
        >
          <Truck className="h-5 w-5" />
          <span className="text-sm font-medium">Shipments</span>
        </Button>

        <Button
          variant="outline"
          className="h-20 flex flex-col items-center justify-center gap-2"
          onClick={() => navigate("/courier/analytics/performance")}
        >
          <Target className="h-5 w-5" />
          <span className="text-sm font-medium">Performance</span>
        </Button>
      </div>
    </div>
  );
}
