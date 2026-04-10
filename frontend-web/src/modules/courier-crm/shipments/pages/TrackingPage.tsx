import { useState, useEffect } from "react";
import { dashboardService } from "@/services/dashboardService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Package, Truck, Archive, MapPin, Clock } from "lucide-react";
import type {
  TransportBucketStatsResponse,
  TopRoutesResponse,
} from "@/types/dashboard";

export default function ShipmentsStatsPage() {
  const [bucketStats, setBucketStats] =
    useState<TransportBucketStatsResponse | null>(null);
  const [topRoutes, setTopRoutes] = useState<TopRoutesResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [routeLimit, setRouteLimit] = useState(10);

  useEffect(() => {
    fetchData();
  }, [routeLimit]);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [buckets, routes] = await Promise.all([
        dashboardService.getTransportBucketStats(),
        dashboardService.getTopRoutes({ limit: routeLimit }),
      ]);
      setBucketStats(buckets);
      setTopRoutes(routes);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch shipment stats",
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

  if (!bucketStats || !topRoutes) return null;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Shipments & Transport</h1>
          <p className="text-gray-500 mt-2">
            Transport buckets and shipping analytics
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Buckets</CardTitle>
            <Archive className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {bucketStats.total_buckets}
            </div>
            <p className="text-xs text-muted-foreground">
              All transport buckets
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Buckets
            </CardTitle>
            <Truck className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {bucketStats.active_buckets}
            </div>
            <p className="text-xs text-muted-foreground">
              Currently in transit
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Closed Buckets
            </CardTitle>
            <Archive className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {bucketStats.closed_buckets}
            </div>
            <p className="text-xs text-muted-foreground">Completed shipments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Orders in Transit
            </CardTitle>
            <Package className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {bucketStats.orders_in_transit}
            </div>
            <p className="text-xs text-muted-foreground">In active buckets</p>
          </CardContent>
        </Card>
      </div>

      {/* Active Buckets Details */}
      {bucketStats.active_bucket_details.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Active Transport Buckets</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {bucketStats.active_bucket_details.map((bucket) => (
                <div
                  key={bucket.bucket_number}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <Truck className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-semibold">{bucket.bucket_number}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                        <MapPin className="h-4 w-4" />
                        <span>{bucket.origin_city}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-2 mb-1">
                      <Package className="h-4 w-4 text-muted-foreground" />
                      <span className="font-semibold">
                        {bucket.order_count} orders
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>
                        {new Date(bucket.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top Routes */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Most Popular Shipping Routes</CardTitle>
            <div className="flex gap-2">
              <Button
                variant={routeLimit === 10 ? "default" : "outline"}
                size="sm"
                onClick={() => setRouteLimit(10)}
              >
                Top 10
              </Button>
              <Button
                variant={routeLimit === 20 ? "default" : "outline"}
                size="sm"
                onClick={() => setRouteLimit(20)}
              >
                Top 20
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {topRoutes.routes.map((route, index) => (
              <div
                key={`${route.from_city}-${route.to_city}`}
                className="flex items-center justify-between py-3 border-b last:border-0"
              >
                <div className="flex items-center gap-4 flex-1">
                  <span className="text-sm font-semibold text-muted-foreground w-8">
                    #{index + 1}
                  </span>
                  <div className="flex items-center gap-3">
                    <div>
                      <MapPin className="h-4 w-4 text-blue-500" />
                    </div>
                    <div>
                      <p className="font-medium">{route.from_city}</p>
                      <p className="text-xs text-muted-foreground">Origin</p>
                    </div>
                  </div>
                  <div className="px-3">
                    <span className="text-muted-foreground">→</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div>
                      <MapPin className="h-4 w-4 text-green-500" />
                    </div>
                    <div>
                      <p className="font-medium">{route.to_city}</p>
                      <p className="text-xs text-muted-foreground">
                        Destination
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="font-semibold">{route.order_count}</p>
                    <p className="text-xs text-muted-foreground">orders</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-green-600">
                      NPR {route.total_revenue.toLocaleString()}
                    </p>
                    <p className="text-xs text-muted-foreground">revenue</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Empty State for Active Buckets */}
      {bucketStats.active_bucket_details.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <Truck className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              No Active Transport Buckets
            </h3>
            <p className="text-muted-foreground">
              Create a new transport bucket to start shipping orders
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
