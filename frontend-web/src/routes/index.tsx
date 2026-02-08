import { createBrowserRouter } from "react-router-dom";
import Home from "@/pages/Home";
import AdminLayout from "@/layouts/AdminLayout";

// System Admin Pages
import SystemAdminLogin from "@/pages/system-admin/Login";
import AdminDashboard from "@/pages/system-admin/Dashboard";
import AdminSettings from "@/pages/system-admin/Settings";
import CourierProviders from "@/pages/system-admin/CourierProviders";
import CourierProviderDetail from "@/pages/system-admin/CourierProviderDetail";
import PricingManagement from "@/pages/system-admin/PricingManagement";
import WeightSlabForm from "@/pages/system-admin/WeightSlabForm";
import ServiceTypeForm from "@/pages/system-admin/ServiceTypeForm";
import LocationPricingForm from "@/pages/system-admin/LocationPricingForm";

// Courier Pages
import CourierLogin from "@/pages/courier/Login";
import CourierRegistration from "@/pages/courier/Registration";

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
]);
