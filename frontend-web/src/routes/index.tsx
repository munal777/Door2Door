import { createBrowserRouter } from "react-router-dom";
import Home from "@/pages/Home";
import CourierRegistration from "@/pages/CourierRegistration";
import SystemAdminLogin from "@/pages/SystemAdminLogin";
import AdminLayout from "@/layouts/AdminLayout";
import AdminDashboard from "@/pages/AdminDashboard";
import AdminSettings from "@/pages/AdminSettings";
import CourierProviders from "@/pages/CourierProviders";
import CourierProviderDetail from "@/pages/CourierProviderDetail";
import PricingManagement from "@/pages/PricingManagement";
import WeightSlabForm from "@/pages/WeightSlabForm";
import ServiceTypeForm from "@/pages/ServiceTypeForm";
import LocationPricingForm from "@/pages/LocationPricingForm";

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
