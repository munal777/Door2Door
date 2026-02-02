import { createBrowserRouter } from "react-router-dom";
import Home from "@/pages/Home";
import CourierRegistration from "@/pages/CourierRegistration";
import SystemAdminLogin from "@/pages/SystemAdminLogin";
import AdminLayout from "@/layouts/AdminLayout";
import AdminDashboard from "@/pages/AdminDashboard";
import CourierProviders from "@/pages/CourierProviders";
import CourierProviderDetail from "@/pages/CourierProviderDetail";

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
        path: "providers",
        element: <CourierProviders />,
      },
      {
        path: "providers/:providerId",
        element: <CourierProviderDetail />,
      },
    ],
  },
]);
