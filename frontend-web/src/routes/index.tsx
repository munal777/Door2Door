import { createBrowserRouter } from "react-router-dom";
import Home from "@/pages/Home";
import NotFound from "@/pages/NotFound";
import AdminLayout from "@/layouts/AdminLayout";
import CourierLayout from "@/layouts/CourierLayout";

// System Admin Pages
import SystemAdminLogin from "@/pages/system-admin/Login";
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
import CourierLogin from "@/pages/courier/Login";
import CourierRegistration from "@/pages/courier/Registration";
import CourierDashboard from "@/pages/courier/CourierDashboard";
import OrdersPage from "@/pages/courier/OrdersPage";
import InvitationsPage from "@/pages/courier/InvitationsPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/register-courier",
    element: <CourierRegistration />,
  },
  {
    path: "/courier/login",
    element: <CourierLogin />,
  },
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
        path: "orders",
        element: <OrdersPage />,
      },
      {
        path: "invitations",
        element: <InvitationsPage />,
      },
    ],
  },
  {
    path: "/admin/login",
    element: <SystemAdminLogin />,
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
  {
    path: "*",
    element: <NotFound />,
  },
]);
