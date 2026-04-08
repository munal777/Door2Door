import type { RouteObject } from "react-router-dom";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import AdminLayout from "@/layouts/AdminLayout";
import CourierLayout from "@/layouts/CourierLayout";

// System Admin Pages
import AdminDashboard from "@/pages/system-admin/Dashboard";
import AdminSettings from "@/pages/system-admin/Settings";
import CourierProviders from "@/pages/system-admin/CourierProviders";
import CourierProviderDetail from "@/pages/system-admin/CourierProviderDetail";
import CourierRiders from "@/pages/system-admin/CourierRiders";
import CourierRiderDetail from "@/pages/system-admin/CourierRiderDetail";
import PricingManagement from "@/pages/system-admin/PricingManagement";
import WeightSlabForm from "@/pages/system-admin/WeightSlabForm";
import ServiceTypeForm from "@/pages/system-admin/ServiceTypeForm";
import LocationPricingForm from "@/pages/system-admin/LocationPricingForm";

// Courier Pages
import CourierDashboard from "@/pages/courier/CourierDashboard";
import OrdersPage from "@/pages/courier/OrdersPage";
import OnlineOrderRequestsPage from "@/pages/courier/OnlineOrderRequestsPage";
import RiderManagementPage from "@/pages/courier/RiderManagementPage";
import CourierRiderDetailPage from "@/pages/courier/CourierRiderDetailPage";
import InvitationsPage from "@/pages/courier/InvitationsPage";
import { ShippingBatchesPage } from "@/pages/courier/ShippingBatchesPage";
import { ShippingBatchDetailPage } from "@/pages/courier/ShippingBatchDetailPage";
import { SelectOrdersPage } from "@/pages/courier/SelectOrdersPage";
import BillingPage from "@/pages/courier/BillingPage";

// Courier Analytics Pages
import OrderStatsPage from "@/pages/courier/OrderStatsPage";
import RevenueStatsPage from "@/pages/courier/RevenueStatsPage";
import ShipmentsStatsPage from "@/pages/courier/ShipmentsStatsPage";
import PerformanceStatsPage from "@/pages/courier/PerformanceStatsPage";

function ProtectedGuard() {
  const { isAuthenticated, isLoading } = useAuth();

  // Wait for auth to initialize before checking
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return isAuthenticated ? (
    <Outlet />
  ) : (
    <Navigate to="/courier/login" replace />
  );
}

export const protectedRoutes: RouteObject[] = [
  {
    element: <ProtectedGuard />,
    children: [
      {
        path: "/courier",
        element: <CourierLayout />,
        children: [
          {
            index: true,
            element: <CourierDashboard />,
          },
          {
            path: "dashboard",
            element: <CourierDashboard />,
          },
          {
            path: "analytics/orders",
            element: <OrderStatsPage />,
          },
          {
            path: "analytics/revenue",
            element: <RevenueStatsPage />,
          },
          {
            path: "analytics/shipments",
            element: <ShipmentsStatsPage />,
          },
          {
            path: "analytics/performance",
            element: <PerformanceStatsPage />,
          },
          {
            path: "orders",
            element: <OrdersPage />,
          },
          {
            path: "order-requests",
            element: <OnlineOrderRequestsPage />,
          },
          {
            path: "riders",
            element: <RiderManagementPage />,
          },
          {
            path: "riders/:riderId",
            element: <CourierRiderDetailPage />,
          },
          {
            path: "invitations",
            element: <InvitationsPage />,
          },
          {
            path: "batches",
            element: <ShippingBatchesPage />,
          },
          {
            path: "batches/:batchNumber",
            element: <ShippingBatchDetailPage />,
          },
          {
            path: "orders/select",
            element: <SelectOrdersPage />,
          },
          {
            path: "billing",
            element: <BillingPage />,
          },
        ],
      },
      {
        path: "/admin",
        element: <AdminLayout />,
        children: [
          {
            path: "dashboard",
            element: <AdminDashboard />,
          },
          {
            path: "settings",
            element: <AdminSettings />,
          },
          {
            path: "providers",
            element: <CourierProviders />,
          },
          {
            path: "providers/:providerId",
            element: <CourierProviderDetail />,
          },
          {
            path: "riders",
            element: <CourierRiders />,
          },
          {
            path: "riders/:riderId",
            element: <CourierRiderDetail />,
          },
          {
            path: "pricing",
            element: <PricingManagement />,
          },
          {
            path: "pricing/weight-slabs/new",
            element: <WeightSlabForm />,
          },
          {
            path: "pricing/weight-slabs/:id/edit",
            element: <WeightSlabForm />,
          },
          {
            path: "pricing/service-types/new",
            element: <ServiceTypeForm />,
          },
          {
            path: "pricing/service-types/:id/edit",
            element: <ServiceTypeForm />,
          },
          {
            path: "pricing/locations/new",
            element: <LocationPricingForm />,
          },
          {
            path: "pricing/locations/:id/edit",
            element: <LocationPricingForm />,
          },
        ],
      },
    ],
  },
];
