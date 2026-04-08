import { useState, useEffect } from "react";
import { dashboardService } from "@/services/dashboardService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  DollarSign,
  TrendingUp,
  Calendar,
  MapPin,
} from "lucide-react";
import type {
  RevenueAnalyticsResponse,
  DashboardOverviewStats,
} from "@/types/dashboard";

export default function RevenueStatsPage() {
  const [overviewStats, setOverviewStats] =
    useState<DashboardOverviewStats | null>(null);
  const [revenueAnalytics, setRevenueAnalytics] =
    useState<RevenueAnalyticsResponse | null>(null);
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
      const [overview, analytics] = await Promise.all([
        dashboardService.getOverviewStats(),
        dashboardService.getRevenueAnalytics({ days }),
      ]);
      setOverviewStats(overview);
      setRevenueAnalytics(analytics);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch revenue stats",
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

  if (!overviewStats || !revenueAnalytics) return null;

  const { revenue } = overviewStats;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Revenue Analytics</h1>
          <p className="text-gray-500 mt-2">
            Detailed revenue breakdown and insights
          </p>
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

      {/* Revenue Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              NPR {revenue.total.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Today's Revenue
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              NPR {revenue.today.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Generated today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Week</CardTitle>
            <Calendar className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              NPR {revenue.this_week.toLocaleString()}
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
              NPR {revenue.this_month.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* By Service Type */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue by Service Type</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {revenueAnalytics.by_service_type.map((item) => (
                <div
                  key={item.service_type}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-2 h-2 rounded-full bg-blue-500" />
                    <span className="text-sm capitalize">
                      {item.service_type}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold">
                      NPR {item.revenue.toLocaleString()}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({item.orders} orders)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* By Package Type */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue by Package Type</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {revenueAnalytics.by_package_type.map((item) => (
                <div
                  key={item.package_type}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-2 h-2 rounded-full bg-purple-500" />
                    <span className="text-sm capitalize">
                      {item.package_type}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold">
                      NPR {item.revenue.toLocaleString()}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({item.orders} orders)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* By Payment Method */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue by Payment Method</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {revenueAnalytics.by_payment_method.map((item) => (
                <div
                  key={item.payment_method}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-sm uppercase">
                      {item.payment_method}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold">
                      NPR {item.revenue.toLocaleString()}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({item.orders} orders)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* By Order Type */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue by Order Type</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {revenueAnalytics.by_order_type.map((item) => (
                <div
                  key={item.order_type}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-2 h-2 rounded-full bg-orange-500" />
                    <span className="text-sm capitalize">
                      {item.order_type}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold">
                      NPR {item.revenue.toLocaleString()}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({item.orders} orders)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Cities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Top Sender Cities
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {revenueAnalytics.top_sender_cities
                .slice(0, 10)
                .map((city, index) => (
                  <div
                    key={city.city}
                    className="flex items-center justify-between py-2 border-b"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-muted-foreground w-6">
                        #{index + 1}
                      </span>
                      <span className="text-sm font-medium">{city.city}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-semibold">
                        NPR {city.revenue.toLocaleString()}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ({city.orders})
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Top Receiver Cities
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {revenueAnalytics.top_receiver_cities
                .slice(0, 10)
                .map((city, index) => (
                  <div
                    key={city.city}
                    className="flex items-center justify-between py-2 border-b"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-muted-foreground w-6">
                        #{index + 1}
                      </span>
                      <span className="text-sm font-medium">{city.city}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-semibold">
                        NPR {city.revenue.toLocaleString()}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ({city.orders})
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
